"""End-to-end checks for 1.4. All data lives in disposable offline profiles."""
from playwright.sync_api import expect
from workspace import suite


def new_window(s):
    s.do("menu:File")
    s.do("newWindow","#pop")


def store(s):
    q = s.q
    s.dock('store')
    s.shot('store')
    expect(q('.storeGrid .storeApp')).to_have_count(9)
    q('#storeSearch').fill('converter')
    expect(q('.storeGrid .storeApp')).to_have_count(1)
    s.do('install:convert')
    s.do('launch:convert','.storeApp')
    expect(q('.unitPad output')).to_have_text('0.6213711922')
    q('#measure').select_option('Temperature')
    q('.unitPad input').fill('100')
    expect(q('.unitPad output')).to_have_text('212')
    s.do('flipUnits')
    q('.unitPad input').fill('32')
    expect(q('.unitPad output')).to_have_text('0')
    s.dock('store')
    s.do('storePage:tools')
    s.do('install:focus')
    s.do('install:textkit')
    s.do('launch:textkit','.storeApp')
    q('.textPad textarea').fill(" steps\nlearn\nsteps")
    for i in (3,4,5,1):
        s.do('cleanText:'+str(i))
    expect(q('.textPad textarea')).to_have_value('LEARN\nSTEPS')
    s.do('textNote')
    s.save_as('Steps.txt')
    expect(q('#win-files .picked')).to_have_attribute('title','Steps.txt')
    s.launch('focus')
    s.do('duration:5')
    expect(q('#focusTime')).to_have_text('5:00')
    s.do('startFocus')
    expect(q('#focusTime')).not_to_have_text('5:00')
    s.do('startFocus')
    expect(q('[data-do=startFocus]')).to_have_text('Resume')
    s.page.reload()
    expect(q('.textPad textarea')).to_have_value('LEARN\nSTEPS')
    s.dock('launchpad')
    expect(q('.launchGrid button')).to_have_count(25)
    s.do('start:store')
    s.do('storePage:library')
    s.do('removeApp:convert')
    s.do('confirmRemove:convert')
    expect(q('#win-convert')).to_have_count(0)
    s.page.reload()
    s.dock('launchpad')
    expect(q('[data-do="start:convert"]')).to_have_count(0)
    expect(q('.launchGrid button')).to_have_count(24)
    assert not s.requests


def terminals(s):
    q = s.q
    s.dock('terminal')
    s.command('mkdir Demo')
    s.command('cd Demo')
    new_window(s)
    second = q('#terminal_2-shellInput')
    expect(q('#terminal_2-prompt')).to_contain_text('Demo')
    second.fill('cd ..')
    second.press('Enter')
    expect(q('#terminal_2-prompt')).to_contain_text('Documents')
    second.fill('python -c "print(9*7)"')
    second.press('Enter')
    expect(q('#terminal_2-termLog')).to_contain_text('63')
    expect(q('#prompt')).to_contain_text('Demo')
    q('.front [data-do=zoom]').click(button='right')
    s.do('pair:terminal')
    assert q('#win-terminal_2').bounding_box()['width']==718
    s.shot('terminals')
    s.page.reload()
    expect(second).to_be_visible()
    expect(q('#prompt')).to_contain_text('Demo')
    expect(q('#terminal_2-prompt')).to_contain_text('Documents')
    s.do('close','#win-terminal')
    expect(q('[data-dock=terminal].running')).to_be_visible()
    s.dock('terminal')
    expect(q('#win-terminal')).to_have_count(0)
    second.fill('pwd')
    second.press('Enter')
    expect(q('#terminal_2-termLog')).to_contain_text('/Users/guest/Documents')
    s.do('close','#win-terminal_2')
    s.dock('terminal')
    expect(q('#shellInput')).to_be_visible()


def documents(s):
    q = s.q
    s.dock('notes')
    q('#noteText').fill('Keep original')
    new_window(s)
    q('#win-notes_2 input').fill('Separate note')
    q('#win-notes_2 textarea').fill('Keep second')
    expect(q('#noteText')).to_have_value('Keep original')
    s.dock('writer')
    new_window(s)
    q('#win-writer_2 .officeName').fill('Essay')
    q('#win-writer_2 article').fill('One small step')
    expect(q('#win-writer_2 .officeFoot')).to_contain_text('3 words')
    expect(q('#paper')).to_contain_text('A weekend away')
    q('#win-writer_2 [data-do=zoom]').click(button='right')
    s.do('pair:writer')
    s.shot('writers')
    s.page.reload()
    expect(q('#win-writer_2 article')).to_contain_text('One small step')
    expect(q('#paper')).to_contain_text('A weekend away')
    expect(q('#noteText')).to_have_value('Keep original')
    expect(q('#win-notes_2 textarea')).to_have_value('Keep second')
    s.do('overview','#menubar')
    expect(q('.preview')).to_have_count(5)
    s.do('launch:notes_2','#overview')
    q('#win-notes_2 .tools .tool').last.click()
    expect(q('#win-notes_2')).to_have_count(0)
    expect(q('#noteText')).to_have_value('Keep original')


def folders(s):
    q = s.q
    s.dock('files')
    s.do('dir:docs','#win-files aside')
    new_window(s)
    s.do('goFolder:downloads','#win-files_2 aside')
    s.do('folderAdd')
    s.save_as('Copies')
    q('#win-files_2 .item[title=Copies]').dblclick()
    expect(q('#win-files_2 .tools b')).to_have_text('Copies')
    expect(q('#win-files .tools b')).to_have_text('Documents')
    q('.front [data-do=zoom]').click(button='right')
    s.do('pair:files')
    note=q('#win-files .item[title="Packing list"]')
    note.click(button='right')
    q('#pop button[data-do^="batch:copy:"]').click()
    q('#win-files_2 .filePath button:has-text("Paste")').click()
    expect(q('#win-files_2 .item[title="Packing list"]')).to_be_visible()
    expect(note).to_be_visible()
    s.do('folderLayout')
    s.page.reload()
    expect(q('#win-files_2 .tools b')).to_have_text('Copies')
    expect(q('#win-files_2 .grid')).to_have_class('grid listing')
    s.do('folderShell')
    expect(q('#prompt')).to_contain_text('Copies')


def search(s):
    q=s.q
    s.do('spot','#menubar')
    inp=q('.spotlight input')
    for term,result in [('(8+3)*7','77'),('50 km to m','50000 m'),('8 GiB to MiB','8192 MiB'),('10 m/s to km/h','36 km/h'),('212 F to C','100 C'),('train tickets','Packing list'),('focus timer','App Store')]:
        inp.fill(term)
        expect(q('#hits .current')).to_contain_text(result)
    inp.fill('New Note')
    inp.press('Alt+Space')
    expect(inp).to_be_visible()
    expect(q('#win-notes')).to_have_count(0)
    inp.fill('trip budget')
    s.shot('search')
    inp.press('Alt+Space')
    expect(q('.quick .peekTable')).to_contain_text('5800')
    s.page.keyboard.press('Escape')
    s.do('spot','#menubar')
    inp.fill('sound settings')
    inp.press('Enter')
    expect(q('.prefPage')).to_contain_text('Alert volume')


def previews(s):
    q=s.q
    s.dock('terminal')
    for line in ['mkdir Previews','cd Previews','echo # Hello **Cove** > readme.md',
                 'echo console.log(21) > demo.js','echo a,b > data.csv','echo 3,4 >> data.csv',
                 'echo {"demo":123} > data.json','open .']:
        s.command(line)
    def show(name):
        b=q(f'#win-files .item[title="{name}"]')
        b.click()
        b.press('Space')
        expect(q('.quick')).to_be_visible()
    show('data.csv')
    expect(q('.peekTable td')).to_have_count(4)
    s.page.keyboard.press('ArrowRight')
    expect(q('.quick header b')).not_to_have_text('data.csv')
    s.page.keyboard.press('ArrowLeft')
    expect(q('.quick header b')).to_have_text('data.csv')
    s.page.keyboard.press('ArrowRight')
    expect(q('.quick header b')).not_to_have_text('data.csv')
    s.page.keyboard.press('Escape')
    show('readme.md')
    expect(q('.peekMarkdown h1')).to_contain_text('Hello')
    s.page.keyboard.press('Escape')
    show('data.json')
    expect(q('.peekSource')).to_contain_text('"demo": 123')
    s.page.keyboard.press('Escape')
    show('demo.js')
    expect(q('.peekSource span').first).to_be_visible()
    s.page.keyboard.press('Escape')
    a,b=[q('#win-files .item[title="'+name+'"]') for name in ('data.csv','demo.js')]
    a.click()
    b.click(modifiers=['ControlOrMeta'])
    b.press('Space')
    expect(q('.quick header small')).to_contain_text('/ 2')
    s.do('peekStep:1')
    expect(q('.peekTable')).to_be_visible()
    s.page.keyboard.press('Escape')
    s.do('dir:docs','#win-files aside')
    show('Previews')
    expect(q('.quick')).to_contain_text('4 items')


def widgets(s):
    q=s.q
    s.do('menu:View')
    s.do('editWidgets','#pop')
    for key in ('tasks','notes','files','player','photos'):
        s.do('widgetAdd:'+key)
    s.do('widgetRemove:calendar')
    s.do('widgetBack:tasks')
    q('#widgetSize').select_option('132px')
    s.do('quitDialog')
    expect(q('#widgets button')).to_have_count(6)
    expect(q('#widgets button').first).to_have_attribute('data-widget','tasks')
    s.do('show','#menubar')
    s.shot('widgets')
    q('[data-widget=clock]').drag_to(q('[data-widget=tasks]'))
    expect(q('#widgets button').first).to_have_attribute('data-widget','clock')
    s.do('overview','#menubar')
    s.do('moreSpace')
    expect(q('#widgets button')).to_have_count(2)
    s.page.keyboard.press('Control+Alt+ArrowLeft')
    s.page.reload()
    expect(q('#widgets button')).to_have_count(6)
    expect(q('[data-widget=clock]')).to_have_css('width','132px')
    s.do('openWidget:tasks')
    expect(q('#win-tasks')).to_be_visible()
    q('#taskName').fill('Bake a cake')
    q('#taskName').press('Enter')
    expect(q('[data-widget=tasks]')).to_contain_text('Bake a cake')


def sound(s):
    q=s.q
    s.dock('player')
    video=q('#win-player video')
    s.do('togglePlayback')
    s.page.wait_for_function("document.querySelector('video')?.currentTime>.1")
    s.do('audioMenu')
    expect(q('.soundPanel .nowTitle')).to_have_text('Tides.mp4')
    q('.soundPanel [data-p=volume]').fill('0.42')
    assert abs(video.evaluate('v=>v.volume')-.42)<.001
    s.do('muteCove')
    assert video.evaluate('v=>v.muted')
    s.do('nowToggle')
    assert video.evaluate('v=>v.paused')
    q('.nowSeek').fill('3.5')
    s.page.wait_for_function("Math.abs(document.querySelector('video').currentTime-3.5)<.01")
    s.shot('sound')
    s.do('muteCove')
    s.do('pref:sound','#pop')
    s.do('trySound')
    s.do('media:surf','.prefPage')
    expect(q('.album')).to_contain_text('Surf.wav')
    s.do('togglePlayback')
    s.page.wait_for_function("document.querySelector('video')?.currentTime>.2")
    s.do('togglePlayback')
    s.page.reload()
    expect(q('.album')).to_contain_text('Surf.wav')
    assert abs(video.evaluate('v=>v.volume')-.42)<.001
    assert video.evaluate('v=>v.paused')
    s.dock('settings')
    q('[data-toggle=sounds]').uncheck()
    s.page.reload()
    expect(q('[data-toggle=sounds]')).not_to_be_checked()


def compact14(s):
    q=s.q
    for w in (320,390,768):
        s.page.set_viewport_size({'width':w,'height':780})
        s.dock('store')
        s.shot('store-'+str(w))
        for sel in ['#win-store','#storePage','.storeHero','.storeGrid','.storeApp .storeGet']:
            box=q(sel).first.bounding_box()
            assert box['x']>=-1 and box['x']+box['width']<=w+1,(sel,box)
        s.do('close','#win-store')
        s.do('audioMenu')
        expect(q('.soundPanel')).to_be_visible()
        s.page.keyboard.press('Escape')


def playback_signal(s):
    # Inspect a real playback stream before a silent output sink. No microphone.
    s.dock('player')
    for key in ('tides','surf'):
        s.do('media:'+key, '#win-player')
        v=s.q('#win-player video')
        s.page.wait_for_function("document.querySelector('#win-player video')?.readyState >= 1")
        v.evaluate("""v=>{
          const c=window.audioProbe=new AudioContext()
          const a=window.analyser=c.createAnalyser()
          const sink=c.createGain()
          sink.gain.value=0
          c.createMediaElementSource(v).connect(a).connect(sink).connect(c.destination)
          c.resume()
        }""")
        s.do('togglePlayback')
        s.page.wait_for_function("document.querySelector('video').currentTime>.2")
        peak=v.evaluate("""async v=>{
           const data=new Float32Array(2048)
           let max=0
           for(let i=0;i<24;i++){
             window.analyser.getFloatTimeDomainData(data)
             max=Math.max(max,...data.map(Math.abs))
             await new Promise(r=>setTimeout(r,25))
           }
           v.pause()
           await window.audioProbe.close()
           return max
        }""")
        assert .002<peak<1,(key,peak)
        print(s.engine,key,'audio signal peak',round(peak,4),flush=True)


def window_limits(s):
    q=s.q
    s.dock('terminal')
    for _ in range(3):
        new_window(s)
    expect(q('[data-family=terminal]')).to_have_count(4)
    new_window(s)
    expect(q('#notice')).to_contain_text('four Terminal')
    s.do('overview','#menubar')
    s.do('launch:terminal','#overview')
    s.do('close','#win-terminal')
    expect(q('[data-family=terminal]')).to_have_count(3)
    new_window(s)
    expect(q('[data-family=terminal]')).to_have_count(4)
    s.page.reload()
    expect(q('[data-family=terminal]')).to_have_count(4)


def discovery(s):
    s.dock('store')
    s.do('storePage:library')
    s.do('spot','#menubar')
    s.q('.spotlight input').fill('Focus Timer')
    s.q('.spotlight input').press('Enter')
    expect(s.q('.storeGrid .storeApp')).to_contain_text('Focus Timer')
    s.do('install:focus','.storeGrid')
    s.dock('terminal')
    s.command('open focus')
    expect(s.q('#win-focus')).to_be_visible()


def two_folders(s):
    s.dock('files')
    s.do('dir:docs','#win-files aside')
    new_window(s)
    s.q('.front [data-do=zoom]').click(button='right')
    s.do('pair:files')


def drag_selection(s):
    q=s.q
    two_folders(s)
    a,b=[q('#win-files .item[title="'+name+'"]') for name in ('Packing list','Trip budget')]
    a.click()
    b.click(modifiers=['ControlOrMeta'])
    expect(q('#win-files .picked')).to_have_count(2)
    q('#win-files_2 .item[title="Packing list"]').drag_to(q('[data-dock=trash]'))
    expect(a).to_have_count(0)
    expect(b).to_be_visible()
    s.dock('trash')
    expect(q('#win-files .item')).to_have_count(1)
    expect(q('#win-files .item')).to_have_attribute('title','Packing list')


def active_selection(s):
    q=s.q
    two_folders(s)
    first=q('#win-files .item[title="Packing list"]')
    second=q('#win-files_2 .item[title="Trip budget"]')
    first.click()
    second.click()
    s.do('menu:File')
    with s.page.expect_download() as download:
        s.do('exportActive','#pop')
    assert download.value.suggested_filename=='Trip budget.csv'
    s.do('menu:Edit')
    q('#pop [data-do^="trash:"]').click()
    expect(first).to_be_visible()
    expect(second).to_have_count(0)
    q('#win-files_2 .item[title="Packing list"]').click()
    s.page.keyboard.press('ControlOrMeta+c')
    s.do('goFolder:downloads','#win-files_2 aside')
    s.page.keyboard.press('ControlOrMeta+v')
    expect(q('#win-files_2 .item[title="Packing list"]')).to_be_visible()
    s.do('menu:File')
    s.do('folder','#pop')
    s.save_as('Only here')
    expect(q('#win-files_2 .item[title="Only here"]')).to_be_visible()
    expect(q('#win-files .item[title="Only here"]')).to_have_count(0)


def reserve_notes(s):
    q=s.q
    s.dock('notes')
    new_window(s)
    q('#win-notes_2 textarea').fill('Reserved')
    s.do('overview','#menubar')
    s.do('launch:notes','#overview')
    q('#win-notes .tools .tool').last.click()
    expect(q('#noteText')).to_have_count(0)
    s.do('overview','#menubar')
    s.do('launch:notes_2','#overview')
    s.page.reload()
    expect(q('#win-notes .empty')).to_be_visible()
    expect(q('#win-notes_2 textarea')).to_have_value('Reserved')


def terminal_home(s):
    s.dock('terminal')
    s.command('cd ~')
    new_window(s)
    expect(s.q('#terminal_2-prompt')).to_contain_text('~')
    s.page.reload()
    expect(s.q('#terminal_2-prompt')).to_contain_text('~')
    expect(s.q('#prompt')).to_contain_text('~')


if __name__=='__main__':
    suite([store, terminals, documents, folders, search, previews, widgets, sound, compact14, playback_signal, window_limits, discovery, drag_selection, active_selection, reserve_notes, terminal_home])
