"""Black-box offline desktop checks. Run with Python Playwright from any cwd."""
from pathlib import Path
import os, sys, re
from playwright.sync_api import sync_playwright, expect

HOME = Path(__file__).resolve().parents[1] / 'Cove.html'

def test(p, engine):
    options = {}
    if engine == 'chromium' and os.getenv("CHROMIUM"):
        options["executable_path"] = os.environ["CHROMIUM"]
    browser = getattr(p, engine).launch(**options)
    page = browser.new_page(viewport=dict(width=1390, height=900), offline=(engine=='chromium'), accept_downloads=True)
    page.context.route(re.compile('^https?://'), lambda route:route.abort())
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:220]))
    q = page.locator

    def shot(name):
        if os.getenv("COVE_SHOTS"):
            page.wait_for_timeout(340)
            page.screenshot(path=str(Path(os.environ["COVE_SHOTS"]) / f'{engine}-{name}.png'))

    def action(key, scope=""):
        q(f'{scope} [data-do="{key}"]').click()

    def dock(key):
        q(f'[data-dock="{key}"]').click()
        expect(q('#win-' + ('files' if key == 'trash' else key))).to_be_visible()
        page.wait_for_timeout(220)

    def drag(selector, dx, dy):
        rect = q(selector).bounding_box()
        x = rect["x"] + rect["width"]/2
        y = rect["y"] + rect["height"]/2
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+dx,y+dy,steps=10)
        page.mouse.up()

    def command(s):
        q('#shellInput').fill(s)
        q('#shellInput').press('Enter')

    try:
        page.goto(HOME.as_uri())
        expect(q('body')).to_have_attribute("data-ready","yes")
        assert q('#dock button').count() == 18
        page.mouse.move(25,350)
        shot("ready")
        dock("notes")
        assert "weekend"  in q('#noteText').input_value()
        q('#noteText').fill("Test science Δμ 42")
        dock("terminal")
        command("cat Packing list")
        assert "Δμ 42" in q('#termLog').inner_text()
        command("touch Trial 2")
        command("open Trial 2")
        expect(q("#noteTitle")).to_have_value("Trial 2")
        q('#noteText').fill("Independent document")
        dock('files')
        q('[data-open="dir:docs"]').dblclick()
        expect(q('#win-files .tools b')).to_have_text('Documents')
        q('[data-open="document:4"]').click()
        action('trash:4','#fileButtons')
        dock('trash')
        q('[data-open="document:4"]').click()
        action('restore:4','#fileButtons')
        action('dir:docs','#win-files aside')
        q('[data-open="document:4"]').dblclick()
        expect(q('#noteText')).to_have_value("Independent document")
        with page.expect_download() as info:
            action('export:4','#win-notes')
        assert info.value.path().read_text() == "Independent document"
        print(engine, 'notes, shell, trash, restore and export passed',flush=True)

        dock('calc')
        for key in '7×6=':
            action('key:'+key,'#win-calc')
        expect(q('#result')).to_have_text("42")
        box = lambda: q('#win-calc').bounding_box()
        old = box()
        drag('#win-calc .top',-140,-80)
        assert abs(box()['x'] - old['x'] + 140) <= 1
        drag('#win-calc .resize',54,39)
        assert box()['width'] >= old['width'] + 53
        action('zoom','#win-calc')
        assert box()['width'] == 1390
        action('zoom','#win-calc')
        action('mini','#win-calc')
        expect(q('#win-calc')).to_be_hidden()
        action('overview','#menubar')
        assert q('#overview .preview').count() == 4
        page.mouse.move(25,350)
        shot('overview')
        action('launch:calc','#overview')
        expect(q('#appname')).to_have_text('Calculator')
        expect(q('#result')).to_have_text("42")
        action('close','#win-calc')
        assert q('#win-calc').count() == 0
        action('show','#menubar')
        assert q('.window:visible').count() == 0
        action('show','#menubar')
        assert q('.window:visible').count() == 3
        print(engine,'window actions and calculator passed',flush=True)

        dock('paint')
        drag('#paint',90,55)
        assert q('#paint').evaluate("c=>c.getContext('2d').getImageData(600,370,1,1).data[0]") < 250
        action('paintSave','#win-paint')
        dock('files')
        action('dir:pictures','#win-files aside')
        expect(q('[title="Sketch.png"]')).to_be_visible()
        q('#import').set_input_files(dict(name='color.html', mimeType='text/html', buffer=b'<h1>One</h1><script>throw Error("script ran")</script>'))
        expect(q('#pageURL')).to_have_value('color.html')
        action('finchHome','#win-finch')
        expect(q('#inspector')).to_contain_text("35 nodes")
        page.mouse.move(25,350)
        shot('finch')
        action('code','#win-finch')
        q('#markup').fill("<style>h1{background:#ff4820}</style><h1>Blood</h1>")
        expect(q('#inspector')).to_contain_text("1 CSS rules")
        assert q('#pages canvas').count() >= 1
        action('savePage','#win-finch')
        action('close','#win-finch')
        dock('files')
        q('[title="Page.html"]').dblclick()
        expect(q('#inspector')).to_contain_text("1 CSS rules")
        page.keyboard.press("Meta+k")
        q("#dialog input").fill("terminal")
        q("#dialog input").press("Enter")
        expect(q("#appname")).to_have_text("Terminal")
        dock('settings')
        action("night:dark","#win-settings")
        action("tint:170","#win-settings")
        page.mouse.move(25,350)
        shot('dark')
        page.reload()
        expect(q('html')).to_have_class(re.compile(r'\bdark\b'))
        expect(q('#noteText')).to_have_value('Independent document')
        print(engine, 'sketch, import, Finch editing, search and persistence passed',flush=True)
        action("night:light","#win-settings")
        action("tint:0","#win-settings")
        dock('writer')
        q('#paper').fill("Two useful words")
        expect(q('#words')).to_contain_text("3 words")
        q('#paper').press('Meta+a')
        q('#paragraph').select_option('p')
        q('#paper').press('Meta+a')
        q('[data-format="bold"]').click()
        with page.expect_download() as info:
            action('export:2','#win-writer')
        html=info.value.path().read_text()
        assert ('<b>' in html or 'font-weight:bold' in html or '<strong>' in html) and 'Two useful words' in html,html[-280:]
        dock('sheets')
        def cell(name,text):
            q('[data-cell='+name+']').click()
            q('#formula').fill(text)
            q('#formula').press('Enter')
        expect(q('[data-cell=D6]')).to_have_text("5800")
        cell('B2','3')
        expect(q('[data-cell=D6]')).to_have_text("6650")
        cell('E1','=AVERAGE(B2:B3)*5')
        expect(q('[data-cell=E1]')).to_have_text("10")
        cell('E2','=E2')
        expect(q('[data-cell=E2]')).to_have_text("#CYCLE!")
        q('[data-sheet=back]').click()
        expect(q('[data-cell=E2]')).to_have_text('')
        with page.expect_download() as info:
            action('export:3','#win-sheets')
        assert '6650' in info.value.path().read_text()
        dock('python')
        action('runPy','#win-python')
        expect(q('#pyPlot svg')).to_be_visible()
        action('pyFiles','#win-python')
        action('attach:3','#pop')
        q('#pythonCode').fill("print('start,end')\nprint('0,0')\nprint('1,'+data.splitlines()[5].split(',')[3])")
        action('runPy','#win-python')
        expect(q('#pyOutput')).to_contain_text('1,6650')
        action('pyExport','#win-python')
        expect(q('[data-cell=B3]')).to_have_text('6650')
        dock('terminal')
        command('python')
        command('x=6')
        expect(q('#shellInput')).to_have_attribute('placeholder','')
        command('7*x')
        expect(q('#termLog')).to_contain_text('\n42')
        command('exit()')
        command('echo print(6*7) > test.py')
        command('python test.py')
        page.wait_for_function("document.querySelector('#termLog').textContent.trim().endsWith('42')")
        command('mkdir Travel')
        command('mv test.py Travel')
        command('cd Travel')
        command('cat test.py')
        expect(q('#termLog')).to_contain_text('cat test.py\nprint(6*7)')
        print(engine,'Writer, Sheets, Python Lab, terminal and folders passed',flush=True)
        dock('calendar')
        action('event:new','#win-calendar .tools')
        q('#dialog input[name=label]').fill('Walk')
        q('#dialog button.primary').click()
        expect(q('.event')).to_contain_text('Walk')
        dock('tasks')
        q('#taskName').fill('Pack')
        q('#taskName').press('Enter')
        q('[data-task]').check()
        expect(q('.task.done')).to_have_count(1)
        dock('clock')
        action('clocktab:watch')
        action('watch:toggle')
        expect(q('#counter')).not_to_have_text('00:00:00')
        action('watch:toggle')
        q('[data-dock=launchpad]').click()
        expect(q('.launchGrid button')).to_have_count(21)
        action('start:files')
        action('dir:docs','#win-files aside')
        page.reload()
        expect(q('.event')).to_contain_text('Walk')
        expect(q('.task.done')).to_have_count(1)
        expect(q('#paper')).to_contain_text('Two useful words')
        dock('files')
        q('[data-open="document:2"]').click()
        page.keyboard.press('Space')
        expect(q('dialog.quick')).to_contain_text('Two useful words')
        page.keyboard.press('Space')
        expect(q('dialog.quick')).to_be_hidden()
        action('trash:2', '#fileButtons')
        dock('trash')
        action('emptyTrash','#fileButtons')
        action('quitDialog','#dialog')
        expect(q('[data-open="document:2"]')).to_be_visible()
        action('emptyTrash','#fileButtons')
        action('confirmEmpty','#dialog')
        expect(q('#win-files')).to_contain_text('Nothing here yet')
        action('menu:File','#menubar')
        with page.expect_download() as backup:
            action('backup','#pop')
        q('#import').set_input_files(dict(name='Files.cove',mimeType='application/json',buffer=backup.value.path().read_bytes()))
        expect(q('#win-files .tools b')).to_have_text('Imported files')
        q('#win-files .item[title="Documents"]').dblclick()
        q('#win-files .item[title="Trip budget"]').dblclick()
        expect(q('[data-cell=D6]')).to_have_text('6650')
        q('[data-cell=D6]').click()
        expect(q('#formula')).to_have_value('=SUM(D2:D5)')
        print(engine,'portable file archive passed',flush=True)
        for width in (390,320,800):
            page.set_viewport_size(dict(width=width,height=760))
            page.reload()
            expect(q('body')).to_have_attribute('data-ready','yes')
            dock('files')
            shot('width-'+str(width))
            for sel in ['[data-dock="files"]','[data-dock="trash"]','#win-files','#clock']:
                r=q(sel).bounding_box()
                assert r['x']>=0 and r['x']+r['width']<=width, (sel,r,width)
        assert not errors,errors
        print(engine,'passed',flush=True)
    except Exception:
        print(engine, errors,flush=True)
        shot("error")
        raise
    finally:
        browser.close()

with sync_playwright() as playwright:
    for name in sys.argv[1:] or ['chromium','webkit']:
        test(playwright,name)
