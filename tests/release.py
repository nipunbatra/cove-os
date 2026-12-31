"""Cove 1.2 integration tests in disposable profiles with no external network."""
import io
import json
import os
from pathlib import Path
import re
import sys
import wave

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def test(p, engine):
    options = {}
    if engine == "chromium" and os.getenv("CHROMIUM"):
        options["executable_path"] = os.environ["CHROMIUM"]
    browser = getattr(p, engine).launch(**options)
    page = browser.new_page(viewport=dict(width=1440, height=900), accept_downloads=True)
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)[:250]))

    def mock(route):
        if route.request.url.startswith('https://en.wikipedia.org/w/api.php?'):
            return route.fulfill(json=['Bay', ['Bay Area'], [''], ['https://example.org/bay']],
                                 headers={'Access-Control-Allow-Origin': '*'})
        if route.request.url.startswith('https://example.org/'):
            return route.fulfill(content_type='text/html', body='<h1>Test site</h1><input>')
        return route.abort()

    page.context.route(re.compile('^https?://'), mock)
    q = page.locator

    def dock(key):
        q(f'[data-dock="{key}"]').click()
        page.wait_for_timeout(240)

    def act(key, scope=''):
        q(f'{scope} [data-do="{key}"]').click()

    def enter(value):
        q('#webURL').fill(value)
        q('#webURL').press('Enter')

    def tile_menu():
        q('.front [data-do=zoom]').click(button='right')
        expect(q('.layoutPick')).to_have_count(8)

    try:
        page.goto((ROOT / 'Cove.html').as_uri())
        expect(q('body')).to_have_attribute('data-ready', 'yes')
        dock('browser')
        expect(q('.webFav a')).to_have_attribute('href','https://blood-lang.org/')
        enter('blood-lang.org')
        expect(q('.webWarning a')).to_have_attribute('href','https://blood-lang.org/')
        enter('example.org')
        site = page.frame_locator('.webPage:visible iframe')
        expect(site.locator('h1')).to_have_text('Test site')
        site.locator('input').fill('keep form value')
        act('webMark')
        act('webNew')
        expect(q('.webTab')).to_have_count(2)
        enter('Bay')
        act('webResult:0')
        expect(q('#webURL')).to_have_value('https://example.org/bay')
        act('webBack')
        expect(q('.webResults')).to_contain_text('Bay Area')
        act('webForward')
        expect(q('#webURL')).to_have_value('https://example.org/bay')
        act('webReload')
        expect(site.locator('h1')).to_have_text('Test site')
        enter('github.com')
        expect(q('.webWarning a')).to_have_attribute('href','https://github.com/')
        enter('javascript:alert(1)')
        expect(q('#notice')).to_contain_text('HTTPS')
        q('.webTab.selected .tool').click()
        expect(site.locator('input')).to_have_value('keep form value')
        act('webLibrary', '.top')
        expect(q('.webLibrary')).to_contain_text('example.org')
        act('webLibrary:history')
        expect(q('.webLibrary')).to_contain_text('github.com')
        act('webClear')
        expect(q('.webLibrary')).to_contain_text('No recent sites')
        act('webLibrary', '.top')
        act('webHome')
        act('launch:finch', '.webFav')
        q('#pageURL').fill('https://example.org/from-finch')
        q('#pageURL').press('Enter')
        expect(q('#webURL')).to_have_value('https://example.org/from-finch')
        expect(site.locator('h1')).to_have_text('Test site')
        print(engine, 'tabs, search, navigation, bookmarks, isolation of Finch and link handoff passed', flush=True)

        dock('notes')
        original = q('#win-notes').bounding_box()
        tile_menu()
        act('pair:browser')
        assert q('#win-notes').bounding_box()['width'] == 718
        assert q('#win-browser').bounding_box()['x'] == 722
        tile_menu()
        act('tile:6')
        page.set_viewport_size(dict(width=1380, height=820))
        expect(q('#win-notes')).to_have_css('width', '688px')
        page.reload()
        expect(q('#win-notes.tiled')).to_be_visible()
        assert q('#win-notes').bounding_box()['y'] > 300
        act('zoom', '#win-notes')
        assert q('#win-notes').bounding_box()['width'] == original['width']
        title = q('#win-notes .top').bounding_box()
        page.mouse.move(title['x'] + 92, title['y'] + 18)
        page.mouse.down()
        page.mouse.move(5, 39, steps=8)
        expect(q('#snap')).to_be_visible()
        page.mouse.up()
        expect(q('#win-notes.tiled')).to_be_visible()
        assert q('#win-notes').bounding_box()['height'] < 400
        act('overview', '#menubar')
        act('moreSpace')
        expect(q('#win-notes')).to_be_hidden()
        dock('settings')
        act('wallpaper:summit')
        page.keyboard.press('Control+Alt+ArrowLeft')
        expect(q('#win-notes')).to_be_visible()
        expect(q('#win-settings')).to_be_hidden()
        act('overview','#menubar')
        page.wait_for_timeout(350)
        q('#overview [data-do="launch:notes"]').drag_to(q('#overview [data-do="space:1"]'))
        expect(q('#win-notes')).to_be_visible()
        expect(q('#win-settings')).to_be_visible()
        act('overview','#menubar')
        q('.spaceTile.chosen').hover()
        act('lessSpace:1')
        expect(q('#win-browser')).to_be_visible()
        expect(q('#win-notes')).to_be_visible()
        print(engine, 'paired, snapped, resized, restored, moved and merged windows', flush=True)

        dock('settings')
        act('pref:dock')
        q('[data-toggle=magnify]').uncheck()
        q('[data-dock=calc]').click(button='right')
        act('pin:calc')
        expect(q('[data-dock=calc]')).to_have_count(0)
        q('[data-dock=clock]').drag_to(q('[data-dock=browser]'))
        assert q('#dock button').nth(2).get_attribute('data-dock') == 'clock'
        q('[data-toggle=autoHide]').check()
        expect(q('html.autoHide')).to_have_count(1)
        q('[data-toggle=autoHide]').uncheck()
        act('resetDock')
        expect(q('[data-dock=calc]')).to_be_visible()
        act('pref:notifications')
        act('testAlert')
        expect(q('#banner')).to_be_visible()
        q('#clock').click()
        expect(q('.alerts')).to_contain_text('Your notifications')
        act('clearAlerts','#pop')
        q('#clock').click()
        q('[data-toggle=quiet]').check()
        act('testAlert')
        expect(q('#banner')).to_be_hidden()
        q('#clock').click()
        expect(q('.alerts')).to_contain_text('Your notifications')
        q('#clock').click()
        print(engine, 'Dock, notifications and quiet mode passed', flush=True)

        dock('files')
        q('#win-files [data-open="media:guide"]').click()
        page.keyboard.press('Space')
        expect(q('#peekFile canvas')).to_be_visible()
        page.keyboard.press('Space')
        expect(q('#dialog')).to_be_hidden()
        dock('viewer')
        expect(q('.stage img')).to_be_visible()
        act('rotate')
        act('zoomMedia:in')
        act('setPhoto')
        act('media:guide','#win-viewer')
        expect(q('canvas[aria-label="Page 1 of 3"]')).to_be_visible()
        act('page:1')
        expect(q('canvas[aria-label="Page 2 of 3"]')).to_be_visible()
        pdf = (ROOT / 'examples/Welcome.pdf').read_bytes()
        q('#import').set_input_files(dict(name='Manual.pdf', mimeType='application/pdf', buffer=pdf))
        expect(q('#win-viewer .mediaName')).to_have_text('Manual.pdf')
        expect(q('canvas[aria-label="Page 1 of 3"]')).to_be_visible()
        page.reload()
        expect(q('#win-viewer .mediaName')).to_have_text('Manual.pdf')
        expect(q('canvas[aria-label="Page 1 of 3"]')).to_be_visible()
        with page.expect_download() as download:
            act('saveMedia:viewer')
        assert download.value.path().read_bytes() == pdf
        with page.expect_download() as backup:
            act('menu:File')
            act('backup','#pop')
        data = json.loads(backup.value.path().read_bytes())
        assert any(d['text'].startswith('data:application/pdf;base64,') for d in data['items'])
        q('#import').set_input_files(dict(name='Files.cove',mimeType='application/json',
                                        buffer=backup.value.path().read_bytes()))
        expect(q('#win-files .tools b')).to_have_text('Imported files')
        q('#win-files [title="Documents"]').dblclick()
        q('#win-files [title="Manual.pdf"]').dblclick()
        expect(q('canvas[aria-label="Page 1 of 3"]')).to_be_visible()
        dock('player')
        act('togglePlayback')
        page.wait_for_function("document.querySelector('video')?.currentTime > .12")
        act('togglePlayback')
        audio = io.BytesIO()
        with wave.open(audio, 'wb') as output:
            output.setparams((1, 2, 16000, 0, 'NONE', 'not compressed'))
            output.writeframes(bytes(64000))
        q('#import').set_input_files(dict(name='Silence.wav', mimeType='audio/wav', buffer=audio.getvalue()))
        expect(q('.album')).to_contain_text('Silence.wav')
        act('togglePlayback')
        page.wait_for_function("document.querySelector('video')?.currentTime > .12")
        assert not errors,errors
        print(engine, 'photo, PDF persistence, binary download, backup restore, MP4 and WAV passed', flush=True)
    except Exception:
        print(errors, q('#notice').inner_text(), flush=True)
        if os.getenv('COVE_SHOTS'):
            page.screenshot(path=str(Path(os.environ['COVE_SHOTS']) / (engine+'-release-error.png')))
        raise
    finally:
        browser.close()


with sync_playwright() as pw:
    for mode in sys.argv[1:] or ['chromium', 'webkit']:
        test(pw, mode)
