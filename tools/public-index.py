"""Produce a reviewable snapshot from open data. No credentials or user searches."""
from pathlib import Path
import datetime
import hashlib
import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import pyarrow as pa
import pyarrow.parquet as pq

out = Path('public-index')
out.mkdir(exist_ok=True)
bucket = 'https://indian-high-court-judgments.s3.ap-south-1.amazonaws.com/'
lgd = 'https://raw.githubusercontent.com/vanga/india-local-government-directory/d43ab199f27e472f64f88d291a7cf9511aa899ed/data/lgd_villages.parquet'


def get(url):
    with urllib.request.urlopen(url, timeout=45) as res:
        return res.read()


def save(name, data):
    (out / (name + '.json')).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def villages():
    raw = get(lgd)
    if hashlib.sha256(raw).hexdigest() != '3e67b5528351a49b50a4c7e2d9e54005b4be4d679c60e2d5d4156dc20bc51e1b':
        raise ValueError('LGD snapshot did not match source checksum')
    table = pq.read_table(pa.BufferReader(raw), columns=['state_code','district_name','subdistrict_name','village_name','village_code','local_language_name','village_status'])
    by_district = {}
    for state, d, s, name, code, native, status in zip(*[col.to_pylist() for col in table.columns]):
        if str(state) != '10':
            continue
        rows = by_district.setdefault(d.title().strip(), {})
        rows.setdefault(s.strip(), []).append([name.strip(), str(code), native or '', str(status or '')])
    count = sum(len(rows) for d in by_district.values() for rows in d.values())
    print('LGD', count, list(by_district))
    if count != 48927 or len(by_district) != 38:
        raise ValueError('Incomplete Bihar LGD export')
    for i, d in enumerate(sorted(by_district)):
        save(f'lgd-{i}', [d, by_district[d]])


def judgments(year, withheld):
    # Only public metadata for Patna High Court. Do not publish party names or PDFs.
    prefix = f'metadata/parquet/year={year}/court=10_8/'
    root = ET.fromstring(get(bucket + '?' + urllib.parse.urlencode({'list-type':2, 'prefix':prefix})))
    keys = [x.text for x in root.findall('.//{*}Key') if x.text.startswith(prefix) and x.text.endswith('.parquet')]
    print(year, keys[:5])
    rows = set()
    for key in keys:
        table = pq.read_table(pa.BufferReader(get(bucket + urllib.parse.quote(key))))
        print('Schema', table.column_names)
        for row in table.to_pylist():
            if row.get('withheld') or row.get('withheld_reason'):
                continue
            cnr = str(row.get('cnr') or '').strip().upper()
            date = str(row.get('decision_date') or '')[:10]
            if cnr not in withheld and re.fullmatch('BRHC01[0-9]{10}', cnr) and date.startswith(str(year)+'-'):
                datetime.date.fromisoformat(date)
                rows.add((cnr, date))
    print('Case references', len(rows))
    if rows:
        save('hc-' + str(year), sorted(rows))


if __name__ == '__main__':
    villages()
    excluded = pq.read_table(pa.BufferReader(get(bucket+'metadata/withheld/withheld.parquet')), columns=['cnr'])
    withheld = {str(x).strip().upper() for x in excluded['cnr'].to_pylist()}
    print('Exclusions loaded', len(withheld))
    for year in [2024,2025,2026]:
        try:
            judgments(year, withheld)
        except Exception as exc:
            print('Unavailable year', year, str(exc)[:190])
