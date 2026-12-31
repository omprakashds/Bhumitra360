from playwright.sync_api import sync_playwright
# Run against the local Pages files with all external requests blocked.
import functools
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SimpleHTTPRequestHandler, directory='docs'))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as e:
    browser=e.chromium.launch(channel='chrome')
    for width in (1280,390,320):
        p=browser.new_page(viewport={'width':width,'height':900})
        p.set_default_timeout(10000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('**/*',lambda route:route.continue_() if route.request.url.startswith(f'http://127.0.0.1:{server.server_port}/') else route.abort())
        p.goto(f"http://127.0.0.1:{server.server_port}/")
        def check_overflow():
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        check_overflow()
        if width==390:p.locator('button.lang').click()
        p.locator('.pickRow button').click()
        p.locator('#p0').select_option('Bhagalpur')
        p.locator('#p13').select_option(label='भागलपुर')
        p.locator('#p1').select_option(label='नाथनगर [011]')
        p.locator('#p2').fill('इंगलिश')
        p.locator('#choices button').filter(has_text='0362').click()
        assert p.locator('[name=f12]').input_value()=='0362'
        assert p.locator('[name=f1]').input_value()=='नाथनगर [011]'
        p.locator('[name=f3]').fill('602')
        p.evaluate('document.fonts.ready')
        p.screenshot(path=f'home-{width}.png')
        check_overflow()
        p.locator('form button.primary').click()
        p.locator('#locality').get_by_text('थाना 0362',exact=False).wait_for()
        p.locator('dialog .services button').last.click()
        v=p.frame_locator('dialog.official iframe')
        v.locator('#details button').first.wait_for()
        assert v.locator('#plot').input_value()=='602'
        assert '0362' in v.locator('#mapChecklist').inner_text()
        before=v.locator('#details button').first.inner_text()
        v.locator('#language').click()
        assert before!=v.locator('#details button').first.inner_text()
        v.locator('#survey').select_option('RS')
        v.locator('#sheet').fill('03')
        v.locator('nav button').first.click()
        assert v.locator('#bhumi').get_attribute('src').startswith('https://emutation.')
        v.locator('nav button').last.click()
        assert v.locator('#ror').get_attribute('src').startswith('https://land.')
        v.locator('nav button').nth(1).click()
        assert v.locator('#sheet').input_value()=='03'
        v.locator('#return').click()
        p.locator('dialog .actions .primary').click()
        p.locator('.close').click()
        p.locator('header button').nth(2).click()
        p.locator('dialog article button.outline').click()
        assert '0362' in p.locator('dialog .summary').inner_text()
        p.locator('.close').click()
        p.locator('.lang').click()
        assert p.locator('[name=f12]').input_value()=='0362'
        assert p.locator('[name=f1]').input_value()=='नाथनगर [011]'
        p.locator('[name=f0]').select_option('Gaya')
        assert not p.locator('[name=f12]').input_value()
        assert not p.locator('[name=f2]').input_value()
        p.locator('[name=f0]').select_option('Rohtas')
        p.locator('[name=f2]').fill('Narayanpur')
        p.locator('[name=f12]').fill('427')
        p.locator('#hints button').filter(has_text='सूर्यपुरा [015]').first.click()
        assert p.locator('[name=f2]').input_value()=='नारायणपुर'
        assert p.locator('[name=f12]').input_value()=='0427'
        p.locator('.portal').first.click()
        v.locator('#jamSetup').click()
        assert 'bhumitra-jamabandi.zip' in v.locator('#jamZip').get_attribute('href')
        v.locator('#jamSetup').click()
        v.locator('#jamPaste').click()
        v.locator('#jamInput').fill('Jamabandi No.\tKhata No.\tRaiyat Name\tPlot No.\n0009\t8\tExample\t602')
        v.locator('#jamProcess').click()
        v.locator('.addJam').click()
        p.locator('.jamReport').wait_for()
        assert '0009' in p.locator('.jamReport').inner_text()
        assert '0427' in p.locator('dialog .summary').inner_text()
        p.locator('dialog .close').click()
        assert not errors,errors
        print('OK',width,flush=True)
        p.close()
    browser.close()
