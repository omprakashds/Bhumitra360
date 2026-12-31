"""Produce a reviewable snapshot from open data. No credentials or user searches."""
from pathlib import Path
import datetime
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
def get(url):
    with urllib.request.urlopen(url, timeout=45) as res:
        return res.read()


def save(name, data):
    (out / (name + '.json')).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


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
    excluded = pq.read_table(pa.BufferReader(get(bucket+'metadata/withheld/withheld.parquet')), columns=['cnr'])
    withheld = {str(x).strip().upper() for x in excluded['cnr'].to_pylist()}
    print('Exclusions loaded', len(withheld))
    for year in [2024,2025,2026]:
        try:
            judgments(year, withheld)
        except Exception as exc:
            print('Unavailable year', year, str(exc)[:190])
