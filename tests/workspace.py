"""Cove 1.3 UI regression suite. Each scenario gets a new storage profile."""
from pathlib import Path
import os
import re
import sys
from playwright.sync_api import sync_playwright, expect

HOME = Path(__file__).resolve().parents[1] / "Cove.html"


class Desktop:
    def __init__(self, browser, engine):
        context = browser.new_context(viewport={"width": 1440, "height": 920}, accept_downloads=True)
        self.page = context.new_page()
        self.page.context.route(re.compile("^https?://"), self.fixture)
        self.errors = []
        self.requests = []
        self.engine = engine
        self.page.set_default_timeout(5500)
        self.page.on("pageerror", lambda error: self.errors.append(str(error)[:300]))
        self.q = self.page.locator
        self.page.goto(HOME.as_uri())
        expect(self.q('body')).to_have_attribute('data-ready', 'yes')

    def fixture(self, route):
        self.requests.append(route.request.url)
        if route.request.url.startswith("https://example.org/"):
            route.fulfill(content_type="text/html", body="<h1>Test tab</h1><input>")
        else:
            route.abort()

    def do(self, key, scope=""):
        self.q(f'{scope} [data-do="{key}"]').click()

    def dock(self, key):
        self.q(f'[data-dock="{key}"]').click()
        self.page.wait_for_timeout(245)

    def launch(self, key):
        self.dock("launchpad")
        self.do("start:"+key)
        self.page.wait_for_timeout(230)

    def command(self, command, embedded=False):
        field = self.q('#code-shellInput' if embedded else '#shellInput')
        field.fill(command)
        field.press("Enter")

    def save_as(self, name):
        self.q('#dialog .entry').fill(name)
        self.q('#dialog .primary').click()

    def shot(self, name):
        if os.getenv('COVE_SHOTS'):
            self.page.mouse.move(15, 490)
            self.page.wait_for_timeout(290)
            self.page.screenshot(path=str(Path(os.environ['COVE_SHOTS']) / (self.engine+'-'+name+'.png')))

    def replace_source(self, text):
        editor = self.q('.cm-content').first
        editor.click()
        editor.press("ControlOrMeta+a")
        self.page.keyboard.insert_text(text)


def editor(s):
    q = s.q
    s.dock('code')
    expect(q('.cm-content')).to_contain_text('def greeting')
    expect(q('.cm-lineNumbers')).to_be_visible()
    expect(q('.cm-content .t1').first).to_be_visible()
    s.do('codeRun')
    log = q('#code-termLog')
    expect(log).to_contain_text('Hello, world!')
    s.do('codeSide:symbols')
    expect(q('.codeTree')).to_contain_text('greeting')
    s.do('codeSide:files')
    s.do('codeCreate', '.codeSideBar')
    s.save_as('summary.js')
    s.replace_source('const answer = 6 * 7\nconsole.log("result", answer)')
    s.do('codeRun')
    expect(log).to_contain_text('result 42')
    expect(q('.sourceTab')).to_have_count(2)
    s.do('codeCreate', '.codeSideBar')
    s.save_as('project.json')
    s.replace_source('{"count":2')
    s.do('codeRun')
    expect(q('.codeIssues button').first).to_be_visible()
    s.replace_source('{"count":2}')
    s.do('codeRun')
    expect(q('.cm-line').first).to_have_text('{')
    s.do('codePanel:terminal', '.codePanel')
    s.command('cat project.json', True)
    expect(log).to_contain_text('"count": 2')
    s.do('codeSide:search')
    q('#codeSearch').fill('answer')
    expect(q('.searchHit')).to_have_count(2)
    q('.searchHit').first.click()
    expect(q('.sourceTab.active')).to_contain_text('summary.js')
    s.do('codeSide:files')
    s.do('codeOptions')
    s.do('codeFind','#pop')
    expect(q('.cm-search')).to_be_visible()
    q('.cm-search button[name=close]').click()
    s.shot('editor')
    s.do('quickSource', '.top')
    q('#pickSource').fill('hello')
    q('#pickSource').press('Enter')
    expect(q('.sourceTab.active')).to_contain_text('hello.py')
    s.page.reload()
    expect(q('.sourceTab')).to_have_count(3)
    expect(q('.sourceTab.active')).to_contain_text('hello.py')
    q('.sourceTab:has-text("summary.js") .tool').click()
    expect(q('.sourceTab')).to_have_count(2)
    s.do('codeOptions')
    s.do('codeReveal','#pop')
    expect(q('.item.picked')).to_have_attribute('title','hello.py')


def integration(s):
    q = s.q
    s.dock('terminal')
    s.command('mkdir Project')
    s.command('cd Project')
    s.command('code .')
    expect(q('.workspaceRoot')).to_have_text('Project')
    expect(q('.sourceEmpty')).to_be_visible()
    s.command('echo print("hello") > tool.py',True)
    q('.codeTree button:has-text("tool.py")').click()
    s.replace_source('print("Δμ", 11*11)')
    s.command('python tool.py',True)
    expect(q('#code-termLog')).to_contain_text('Δμ 121')
    s.do('codePop')
    s.command('pwd')
    expect(q('#termLog')).to_contain_text('/Users/guest/Documents/Project')
    s.command('cat tool.py')
    expect(q('#termLog')).to_contain_text('print("Δμ", 11*11)')
    s.command('mv tool.py script.py')
    s.command('echo print(8*8) > script.py')
    s.command('code script.py')
    expect(q('.sourceTab')).to_have_count(1)
    expect(q('.cm-content')).to_contain_text('print(8*8)')
    s.do('codeOptions')
    s.do('codeLab','#pop')
    expect(q('#pythonCode')).to_have_value('print(8*8)\n')
    q('#pythonCode').fill('print(123)')
    s.dock('code')
    expect(q('.cm-content')).to_contain_text('print(123)')
    s.replace_source('print(456)')
    expect(q('#pythonCode')).to_have_value('print(456)')
    with s.page.expect_download() as copy:
        s.do('codeExport')
    assert copy.value.path().read_text() == 'print(456)'
    s.command('code demo.blood',True)
    s.replace_source('pub fn demo() {')
    s.do('codeRun')
    expect(q('.codeIssues')).to_contain_text('Unclosed')
    s.do('codePanel:terminal', '.codePanel')
    s.command('code demo.rs',True)
    s.replace_source('fn main() {}')
    s.do('codeRun')
    expect(q('.codeIssues')).to_contain_text('No structural issues')
    s.do('codePanel:terminal', '.codePanel')
    s.command('code view.html',True)
    s.replace_source('<h1>Hello Cove</h1>')
    s.do('codeRun')
    expect(q('#pages canvas').first).to_be_visible()
    s.dock('code')
    s.command('trash view.html',True)
    expect(q('.sourceTabs')).not_to_contain_text('view.html')


def worker(s):
    q = s.q
    s.dock('terminal')
    s.command('code test.js')
    s.replace_source('console.log(typeof document, typeof window, typeof localStorage)')
    expect(q('#code-termLog')).not_to_contain_text('undefined')
    s.do('codeRun')
    expect(q('#code-termLog')).to_contain_text('undefined undefined undefined')
    s.replace_source('throw Error("sample error")')
    s.do('codeRun')
    expect(q('#code-termLog')).to_contain_text('sample error')
    s.replace_source('while (true) {}')
    s.do('codeRun')
    s.do('codeStop')
    expect(q('#code-termLog')).to_contain_text('Stopped')
    s.replace_source('console.log(19*7)')
    s.do('codeRun')
    expect(q('#code-termLog')).to_contain_text('133')
    assert not s.requests


def files(s):
    q = s.q
    s.dock('terminal')
    for line in ['mkdir Work','cd Work','mkdir Draft','cd Draft','touch page.js',
                 'cd ..','touch a.txt','touch b.txt','open .']:
        s.command(line)
    expect(q('#win-files .tools b')).to_have_text('Work')
    q('.item[title="a.txt"]').click()
    q('.item[title="b.txt"]').click(modifiers=['Meta'])
    expect(q('.item.picked')).to_have_count(2)
    s.do('batch:copy')
    q('.item[title="Draft"]').dblclick()
    s.do('pasteFiles','.filePath')
    expect(q('.item.picked')).to_have_count(2)
    s.do('sortMenu')
    s.do('sortFiles:name','#pop')
    expect(q('.item').first).to_have_attribute('title','a.txt')
    s.do('filterFiles')
    q('#filterFiles').fill('page')
    expect(q('.item')).to_have_count(1)
    q('#filterFiles').press('Escape')
    expect(q('.item')).to_have_count(3)
    q('.filePath button:has-text("Work")').click()
    q('.item[title="Draft"]').click(button='right')
    q('#pop button:has-text("Pin to Sidebar")').click()
    expect(q('#win-files aside')).to_contain_text('Draft')
    q('.item[title="Draft"]').click(button='right')
    q('#pop button:has-text("Copy")').click()
    s.do('pasteFiles','.filePath')
    q('.item[title="Draft 2"]').dblclick()
    expect(q('.item')).to_have_count(3)
    q('.item[title="page.js"]').click(button='right')
    q('#pop button:has-text("Get Info")').click()
    expect(q('#dialog')).to_contain_text('Draft 2')
    s.do('quitDialog')
    q('.item').first.click()
    q('.item').last.click(modifiers=['Shift'])
    expect(q('.item.picked')).to_have_count(3)
    s.do('batch:cut')
    s.do('dir:downloads','#win-files aside')
    s.do('pasteFiles','.filePath')
    expect(q('.item.picked')).to_have_count(3)
    s.do('batch:trash')
    s.dock('trash')
    q('.item').first.click()
    q('.item').last.click(modifiers=['Shift'])
    s.do('batch:restore')
    s.do('dir:downloads','#win-files aside')
    expect(q('.item')).to_have_count(3)
    s.shot('files')
    q('.item[title="page.js"]').click()
    q('#fileButtons button:has-text("Code")').click()
    expect(q('.sourceTab.active')).to_contain_text('page.js')
    expect(q('.workspaceRoot')).to_have_text('Downloads')
    s.dock('files')
    s.do('shellHere:downloads','.filePath')
    expect(q('#prompt')).to_contain_text('Downloads')
    s.page.reload()
    expect(q('#win-files aside')).to_contain_text('Draft')


def tabs(s):
    q = s.q
    s.dock('browser')
    def visit(path):
        q('#webURL').fill('example.org/'+path)
        q('#webURL').press('Enter')
        expect(s.page.frame_locator('#win-browser iframe:visible').locator('h1')).to_have_text('Test tab')
    visit('one')
    visit('two')
    s.do('webNew')
    visit('three')
    q('.webTab').first.locator('button').first.click()
    s.page.reload()
    expect(q('#webURL')).to_have_value('https://example.org/two')
    expect(q('.webTab')).to_have_count(2)
    expect(q('.webPage iframe')).to_have_count(1)
    s.do('webBack')
    expect(q('#webURL')).to_have_value('https://example.org/one')
    s.do('webForward')
    expect(q('#webURL')).to_have_value('https://example.org/two')
    s.do('close','#win-browser')
    s.dock('browser')
    expect(q('.webTab')).to_have_count(2)
    q('.webTab').last.locator('button').first.click()
    expect(q('#webURL')).to_have_value('https://example.org/three')
    q('.webTab.selected .tool').click()
    s.do('webLibrary','.top')
    s.do('webReopen','.webLibrary')
    expect(q('#webURL')).to_have_value('https://example.org/three')
    s.do('webLibrary','.top')
    q('#restoreTabs').uncheck()
    s.page.reload()
    expect(q('.webTab')).to_have_count(1)
    expect(q('#webURL')).to_have_value('')
    expect(q('#win-browser iframe')).to_have_count(0)


def windows(s):
    q = s.q
    def box(key):
        return q('#win-'+key).bounding_box()
    def maxed(key):
        expect(q('#win-'+key)).to_have_css('width','1440px')
        assert box(key) == q('#desk').bounding_box()
        assert not s.page.evaluate('!!document.fullscreenElement')
        expect(q('#dock')).to_be_visible()
        expect(q('#menubar')).to_be_visible()
    def layouts():
        q('.front [data-do=zoom]').click(button='right')
    s.dock('notes')
    original = box('notes')
    q('#win-notes .top').dblclick()
    maxed('notes')
    q('#win-notes .top').dblclick()
    assert box('notes') == original
    s.dock('browser')
    original = box('browser')
    q('#webURL').dblclick()
    maxed('browser')
    q('#webURL').dblclick()
    assert box('browser') == original
    layouts()
    s.do('pair:notes')
    assert box('browser')['width'] == 718
    divider = q('#splitter')
    expect(divider).to_be_visible()
    pos = divider.bounding_box()
    s.page.mouse.move(pos['x']+4, pos['y']+190)
    s.page.mouse.down()
    s.page.mouse.move(880, 360, steps=12)
    s.page.mouse.up()
    assert abs(box('browser')['width']-878) < 3
    assert box('browser')['width']+4 == box('notes')['x']
    saved = box('browser')
    q('#webURL').dblclick()
    maxed('browser')
    q('#webURL').dblclick()
    assert box('browser') == saved
    s.page.reload()
    expect(q('#win-browser')).to_be_visible()
    q('#win-browser').evaluate('el=>Promise.all(el.getAnimations().map(a=>a.finished))')
    assert box('browser') == saved
    layouts()
    s.do('swapSides')
    assert box('browser')['x'] > 0 and box('notes')['x'] == 0
    divider.dblclick()
    assert box('notes')['width'] == 718
    divider.press('ArrowRight')
    assert 740 <= box('notes')['width'] <= 743
    divider.press('Enter')
    assert box('notes')['width'] == 718
    s.dock('code')
    layouts()
    s.do('groupTile:3')
    assert box('code')['height'] > box('browser')['height']
    layouts()
    s.do('groupTile:4')
    assert len({(box(k)['x'],box(k)['y']) for k in ['files','notes','code','browser']}) == 4
    s.shot('quad')
    layouts()
    s.do('keepAbove')
    expect(q('#win-code.onTop')).to_be_visible()
    s.dock('notes')
    assert int(q('#win-code').evaluate('w=>w.style.zIndex')) > int(q('#win-notes').evaluate('w=>w.style.zIndex'))
    s.do('menu:Window')
    s.do('switcher','#pop')
    expect(q('.switchApps button')).to_have_count(4)
    s.do('switchTo:files')
    expect(q('#appname')).to_have_text('Files')
    s.page.keyboard.press('Control+Backquote')
    expect(q('#appname')).to_have_text('Notes')
    s.do('overview','#menubar')
    s.do('moreSpace')
    expect(divider).to_be_hidden()
    s.page.keyboard.press('Control+Alt+ArrowLeft')
    expect(divider).to_be_visible()


def gestures(s):
    q = s.q
    s.launch('finch')
    address = q('#pageURL')
    original = q('#win-finch').bounding_box()
    before = address.input_value()
    address.dblclick()
    assert q('#win-finch').bounding_box() == q('#desk').bounding_box()
    address.dblclick()
    assert q('#win-finch').bounding_box() == original
    expect(address).to_have_value(before)
    s.dock('code')
    window = q('#win-code')
    original = window.bounding_box()
    bar = window.locator('.top')
    bar.dblclick(position={'x': 85, 'y': 6})
    assert window.bounding_box() == q('#desk').bounding_box()
    bar.dblclick(position={'x': 85, 'y': 6})
    assert window.bounding_box() == original
    q('.cm-content').dblclick()
    assert window.bounding_box() == original
    assert not s.page.evaluate('!!document.fullscreenElement')


def sources(s):
    q = s.q
    s.dock('files')
    s.do('dir:docs','#win-files aside')
    q('#import').set_input_files([
        {'name':'one.js','mimeType':'text/javascript','buffer': b'console.log(13)'},
        {'name':'two.js','mimeType':'text/javascript','buffer': b'console.log(27)'}])
    expect(q('.sourceTab')).to_have_count(2)
    s.replace_source('console.log(30)')
    q('.sourceTab:has-text("one.js") button').first.click()
    expect(q('.cm-content')).to_contain_text('console.log(13)')
    s.replace_source('console.log(15)')
    q('.sourceTab:has-text("two.js") button').first.click()
    expect(q('.cm-content')).to_contain_text('console.log(30)')
    q('.cm-content').press('ControlOrMeta+z')
    expect(q('.cm-content')).to_contain_text('console.log(27)')
    s.command('js two.js',True)
    expect(q('#code-termLog')).to_contain_text('27')
    s.command('cat one.js',True)
    expect(q('#code-termLog')).to_contain_text('console.log(15)')
    s.do('close','#win-code')
    s.dock('code')
    expect(q('.sourceTab')).to_have_count(2)
    expect(q('.cm-content')).to_contain_text('console.log(27)')


def apps(s):
    q = s.q
    s.launch('photos')
    expect(q('.gallery button')).to_have_count(3)
    q('.gallery button').first.click()
    s.do('photoLike')
    s.do('photoStep:1')
    s.do('photoShow')
    expect(q('[title="Pause slideshow"]')).to_be_visible()
    s.do('photoShow')
    s.do('photoBack')
    s.do('photoFilter:liked')
    expect(q('.photoTile')).to_have_count(1)
    with s.page.expect_file_chooser() as chooser:
        s.do('chooseMedia:photos')
    chooser.value.set_files(str(HOME.parent/'images/summit.webp'))
    expect(q('.photoFrame img')).to_have_attribute('alt','summit.webp')
    s.do('photoWall')
    s.shot('photos')
    s.launch('stickies')
    s.do('stickyNew','.top')
    q('#stickyName').fill('')
    q('#stickyName').press_sequentially('Travel list')
    q('#stickyText').fill('Tickets and maps')
    s.do('paper:mint')
    s.do('stickyPin')
    expect(q('#win-stickies.onTop')).to_be_visible()
    s.do('stickyPin')
    s.do('stickyReveal')
    expect(q('.picked')).to_have_attribute('title','Travel list')
    q('#fileButtons button:has-text("Open")').click()
    expect(q('#noteText')).to_have_value('Tickets and maps')
    q('#noteText').fill('Train tickets')
    expect(q('#stickyText')).to_have_value('Train tickets')
    s.launch('contacts')
    s.do('addContact','.top')
    q('[name=name]').fill('Cove Test')
    q('[name=email]').fill('test@example.org')
    q('[name=company]').fill('Test Only')
    q('#contactForm .primary').click()
    expect(q('.person')).to_contain_text('Cove Test')
    s.do('editContact','.person')
    q('[name=company]').fill('Example')
    q('#contactForm .primary').click()
    with s.page.expect_download() as vcard:
        s.do('vcard')
    assert 'EMAIL:test@example.org' in vcard.value.path().read_text()
    q('#contactQuery').fill('absent')
    expect(q('.person')).to_contain_text('No matching')
    q('#contactQuery').fill('')
    s.page.reload()
    expect(q('.person')).to_contain_text('Example')
    expect(q('#stickyText')).to_have_value('Train tickets')
    expect(q('[data-do="paper:mint"]')).to_have_attribute('aria-pressed','true')
    s.do('deleteContact')
    s.do('confirmDeleteContact')
    expect(q('.contactList button')).to_have_count(0)
    s.launch('monitor')
    expect(q('.processes tbody tr')).to_have_count(6)
    s.shot('utilities')
    q('#monitorFilter').fill('stick')
    expect(q('.processes tbody tr')).to_have_count(1)
    s.do('quit:stickies','.processes')
    expect(q('#win-stickies')).to_have_count(0)
    expect(q('.processes')).to_contain_text('No matching apps')


def compact(s):
    q = s.q
    for width in [390,320,768]:
        s.page.set_viewport_size(dict(width=width,height=760))
        s.dock('code')
        expect(q('.cm-content').first).to_be_visible()
        s.do('codeRun')
        expect(q('#code-termLog')).to_contain_text('Hello, Cove!')
        s.shot('small-'+str(width))
        for selector in ['#dock button:first-child','#dock button:last-child','#win-code','.codeRun','#clock']:
            box = q(selector).bounding_box()
            assert box['x']>=-1 and box['x']+box['width']<=width+1,(selector,width,box)
        s.do('close','#win-code')
        s.dock('files')
        s.do('dir:docs','#win-files aside')
        s.do('filterFiles')
        q('#filterFiles').fill('hello')
        expect(q('.item')).to_have_count(1)
        s.do('filterFiles')


def run(engine, browser, cases):
    failures = []
    for case in cases:
        if os.getenv('COVE_CASES') and case.__name__ not in os.getenv('COVE_CASES').split(','):
            continue
        s = Desktop(browser,engine)
        try:
            case(s)
            assert not s.errors, s.errors
            print(engine, case.__name__, 'passed', flush=True)
        except Exception:
            import traceback
            failures.append(case.__name__)
            print(engine, case.__name__, 'failed', s.errors, flush=True)
            print(traceback.format_exc()[-1050:], flush=True)
            s.shot(case.__name__+'-failed')
        finally:
            s.page.context.close()
    assert not failures, failures


def suite(cases):
    with sync_playwright() as p:
        for engine in sys.argv[1:] or ['chromium','webkit']:
            options = {}
            if engine == 'chromium' and os.getenv('CHROMIUM'):
                options['executable_path'] = os.environ['CHROMIUM']
            browser = getattr(p, engine).launch(**options)
            try:
                run(engine,browser,cases)
            finally:
                browser.close()


if __name__ == '__main__':
    suite([editor, integration, worker, files, tabs, windows, gestures, sources, apps, compact])
