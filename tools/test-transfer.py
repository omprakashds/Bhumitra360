"""Test the distributed MV3 zip against a synthetic cross-origin results page.
All requests are answered from the checkout or blocked. No official site requests.
"""
import mimetypes
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect

site = 'https://omprakashds.github.io/Bhumitra360/'
portal = 'https://emutation.bihar.gov.in/biharBhumireport/ViewJamabandi'
fixture = """<!doctype html><meta charset=utf-8>
<table><tr><td>सुरक्षा कोड</td><td><input value="mock-security"></td></tr></table>
<button id=search onclick="document.getElementById('results').hidden=false">Search</button>
<table hidden id=results>
<tr><th>क्रमांक</th><th>रैयत का नाम</th><th>भाग वर्तमान</th><th>पृष्ठ संख्या</th><th>खाता संख्या</th>
<th>जमाबंदी संख्या</th><th>कंप्यूटरीकृत जमाबंदी संख्या</th><th>देखें</th></tr>
<tr><td>1</td><td>Example A</td><td>5</td><td>23</td><td>73</td><td>0019</td><td>00312345</td><td><button>View</button></td></tr>
<tr hidden><td>2</td><td>Hidden</td><td>6</td><td>9</td><td>60</td><td>0021</td><td>00312346</td><td></td></tr>
<tr><td>3</td><td>Example B</td><td>7</td><td>21</td><td>45</td><td>0024</td><td>00312347</td><td></td></tr>
</table>"""
docs = Path('docs').resolve()

def offline(route):
    url = route.request.url
    if url in {portal, portal+'?page=2'}:
        route.fulfill(content_type='text/html; charset=utf-8', body=fixture)
    elif url.startswith(site):
        file = (docs / (urlparse(url).path.removeprefix('/Bhumitra360/') or 'index.html')).resolve()
        if file.is_relative_to(docs) and file.is_file():
            kind=mimetypes.guess_type(file)[0] or 'application/octet-stream'
            route.fulfill(content_type=kind,body=file.read_bytes())
        else:
            route.fulfill(status=404,body='')
    else:
        route.abort()

with TemporaryDirectory() as folder, sync_playwright() as api:
    addon=Path(folder)/'addon'
    with ZipFile(docs/'bhumitra-jamabandi.zip') as z:
        assert set(z.namelist())=={'manifest.json','jamabandi.js','bridge.js'}
        z.extractall(addon)
    context=api.chromium.launch_persistent_context(str(Path(folder)/'profile'),channel='chromium',
        args=[f'--disable-extensions-except={addon}',f'--load-extension={addon}'])
    context.route('**/*',offline)
    page=context.new_page()
    page.set_default_timeout(7000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('framenavigated',lambda f:print('Fixture navigation',f.url,flush=True))
    page.goto(site+'?service=bhumi')
    viewer=page.frame_locator('dialog.official iframe')
    gov=viewer.frame_locator('#bhumi')
    expect(viewer.locator('#jamState')).to_have_text('Auto transfer on')
    expect(viewer.locator('#jamReview')).to_be_hidden()
    gov.locator('#search').press('Enter')
    expect(viewer.locator('.addJam')).to_have_count(2)
    expect(viewer.locator('#jamRows')).not_to_contain_text('Hidden')
    expect(viewer.locator('#jamRows')).not_to_contain_text('mock-security')
    viewer.locator('#jamToggle').click()
    expect(viewer.locator('#jamReview')).to_be_hidden()
    viewer.locator('#jamToggle').click()
    expect(viewer.locator('.addJam')).to_have_count(2)
    # Navigate the embedded fixture itself. A changed query also tests the manifest match.
    result_frame=page.frame(url=portal)
    assert result_frame is not None
    result_frame.goto(portal+'?page=2')
    assert result_frame.url==portal+'?page=2'
    expect(gov.locator('#results')).to_be_hidden()
    expect(viewer.locator('#jamState')).to_have_text('Auto transfer on')
    expect(viewer.locator('#jamReview')).to_be_hidden()
    gov.locator('#search').press('Enter')
    expect(viewer.locator('.addJam')).to_have_count(2)
    viewer.locator('#jamRows article').filter(has_text='Example B').locator('.addJam').click()
    expect(page.locator('.jamReport')).to_contain_text('Example B')
    expect(page.locator('.jamReport')).to_contain_text('00312347')
    expect(page.locator('dialog .summary')).to_contain_text('0024')
    assert page.evaluate("localStorage.getItem('bm360')") is None
    page.locator('dialog .actions .primary').click()
    snapshot=page.evaluate("localStorage.getItem('bm360')")
    assert 'Example B' in snapshot
    assert all(s not in snapshot for s in ('mock-security','Example A','Hidden'))
    page.locator('dialog .close').click()
    page.locator('header button').nth(2).click()
    page.locator('dialog .outline').click()
    expect(page.locator('.jamReport')).to_contain_text('Automatic transfer')
    page.locator('dialog .services button').first.click()
    gov.locator('#search').press('Enter')
    expect(viewer.locator('.jamMismatch')).to_have_count(1)
    expect(viewer.locator('.addJam')).to_have_count(1)
    assert not errors,errors
    print('Packaged extension + cross-origin simulated Jamabandi table + saved report passed.')
    context.close()
