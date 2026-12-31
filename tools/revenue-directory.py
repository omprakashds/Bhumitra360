"""Read the public RoR geography selector. Never open a khata or search for a person."""
import json
import os
import time
import re
import pathlib
from urllib.request import urlopen
from urllib.robotparser import RobotFileParser
from urllib.error import HTTPError
from playwright.sync_api import sync_playwright, TimeoutError as PageTimeout

source = 'https://land.bihar.gov.in/Ror2025/ViewRor.aspx'
rules = RobotFileParser()
try:
    with urlopen('https://land.bihar.gov.in/robots.txt',timeout=25) as res:
        rules.parse(res.read().decode('utf-8','replace').splitlines())
    if not rules.can_fetch('*',source):
        raise SystemExit('Directory not permitted for automated refresh')
except HTTPError as error:
    if error.code != 404:
        raise

delay = max(1, rules.crawl_delay('*') or 0)
names = ['district','SubDiv','Circle']
prefix = '#ContentPlaceHolder1_DDL'
grid = '#ContentPlaceHolder1_GridView2'
result = []

def check():
    if page.url.split('?')[0].lower() != source.lower():
        raise RuntimeError('Unexpected navigation. Review before continuing.')
    if page.get_by_text(re.compile(r'captcha|security code|सुरक्षा कोड|access denied',re.I)).count():
        raise RuntimeError('Verification required. No automated access.')
    page.locator(prefix+'district').wait_for(state='visible',timeout=12000)

def options(level):
    return [v.strip() for v in page.locator(prefix+names[level]+' option').all_text_contents()
            if v.strip() and not re.search(r'Select|चुन|चयन|^[-]+|^\s*(?:admin|\[\d+\])\s*$',v,re.I)]

def current(level):
    return page.locator(prefix+names[level]+' option:checked').inner_text().strip()

def choose(level, text, occurrence=0):
    dropdown = page.locator(prefix+names[level])
    choices = [v.strip() for v in dropdown.locator('option').all_text_contents()]
    indices=[i for i, value in enumerate(choices) if value==text]
    if (level!=1 and len(indices)!=1) or occurrence>=len(indices):
        print('Skipped ambiguous selection', text, flush=True)
        return False
    target=indices[occurrence]
    if current(level)==text and dropdown.evaluate('(el)=>el.selectedIndex')==target:
        return True
    time.sleep(delay)
    # Use the normal visible dropdown and wait for the public form to refresh.
    previous = page.locator(grid).inner_text() if page.locator(grid).count() else ''
    dropdown.select_option(index=target)
    # ASP.NET may refresh the contents of a table without replacing its node.
    try:
        page.wait_for_function("""([sel, previous]) => {
            const t=document.querySelector(sel);
            return t && t.rows.length>1 && t.innerText.trim() && t.innerText!==previous;
        }""", arg=[grid, previous],timeout=5500)
    except PageTimeout:
        page.wait_for_load_state('networkidle',timeout=12000)
        check()
        print('No new table for',text,flush=True)
        if page.locator(grid).count() and page.locator(grid).inner_text()==previous:
            return False
    check()
    if current(level)!=text or dropdown.evaluate('(el)=>el.selectedIndex')!=target:
        return False
    return True

def collect():
    names=options(0)
    only=os.environ.get('DISTRICT_FILTER','')
    only_division=os.environ.get('DIVISION_FILTER','')
    for district in names:
        if only and district!=only:
            continue
        print('District:',district,flush=True)
        if choose(0,district) is False:
            continue
        divisions=options(1)
        for index,division in enumerate(divisions):
            if only_division and division!=only_division:
                continue
            occurrence=divisions[:index].count(division)
            print('Subdivision:',division,occurrence+1,flush=True)
            if choose(1,division,occurrence) is False:
                continue
            for circle in options(2):
                if choose(2,circle) is False:
                    continue
                selected=page.locator(prefix+'SubDiv').evaluate('(el)=>Array.from(el.options).slice(0,el.selectedIndex).filter(o=>o.text.trim()===el.selectedOptions[0].text.trim()).length')
                if selected!=occurrence or [current(i) for i in range(3)] != [district,division,circle]:
                    raise RuntimeError('Location changed during navigation')
                table = page.locator(grid)
                if not table.count() or not table.is_visible():
                    continue
                rows = table.evaluate("""table => Array.from(table.rows, row => Array.from(row.cells, c => c.innerText.trim()))""")
                if len(rows)<2:
                    continue
                if not rows or len(rows[0])!=4 or 'मौजा' not in rows[0][0] or 'थाना' not in rows[0][2]:
                    raise RuntimeError('Unexpected public table labels')
                entries = [[r[0],r[2]] for r in rows[1:] if len(r)==4 and r[0] and re.fullmatch(r'[0-9०-९]+(?:[/.-][0-9०-९]+)?',r[2])]
                if entries:
                    result.append([district,division,circle,entries])
                    print('Circles:',len(result),'Rows:',len(entries),flush=True)
                    pathlib.Path('mauja.json').write_text(json.dumps(result, ensure_ascii=False, separators=(',',':')),encoding='utf8')

with sync_playwright() as engine:
    browser=engine.chromium.launch(channel='chrome')
    page=browser.new_page()
    page.set_default_timeout(30000)
    response=page.goto(source,wait_until='domcontentloaded', timeout=45000)
    if not response or response.status!=200:
        raise RuntimeError('Public directory unavailable')
    check()
    collect()
    browser.close()
