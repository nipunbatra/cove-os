"""Move real tabs, reload workspaces and navigate using keyboard and AX roles."""
import re
from playwright.sync_api import expect
from workspace import suite
from recovery import disk


def menu(s,cmd):
    s.do('menu:Window')
    s.do(cmd,'#pop')


def visit(s,path,root='#win-browser'):
    bar=s.q(root+' .webAddress input')
    bar.fill('example.org/'+path)
    bar.press('Enter')
    expect(s.page.frame_locator(root+' .webPage:visible iframe').locator('h1')).to_have_text('Test tab')


def browser_windows(s):
    q=s.q
    s.dock('browser')
    visit(s,'one')
    s.do('webNew')
    visit(s,'two')
    visit(s,'three')
    menu(s,'detach:')
    expect(q('#win-browser_2 .webTab')).to_have_count(1)
    expect(q('#win-browser .webTab')).to_have_count(1)
    expect(q('#webURL')).to_have_value('https://example.org/one')
    expect(q('#webURL-browser_2')).to_have_value('https://example.org/three')
    s.do('webBack','#win-browser_2')
    expect(q('#webURL-browser_2')).to_have_value('https://example.org/two')
    s.page.reload()
    expect(q('#webURL-browser_2')).to_have_value('https://example.org/two')
    s.do('webForward','#win-browser_2')
    expect(q('#webURL-browser_2')).to_have_value('https://example.org/three')
    menu(s,'detach::browser')
    expect(q('#win-browser_2')).to_have_count(0)
    expect(q('#win-browser .webTab')).to_have_count(2)
    expect(q('#webURL')).to_have_value('https://example.org/three')


def browser_privacy(s):
    s.dock('browser')
    visit(s,'a')
    s.do('webLibrary','#win-browser')
    s.do('webLibrary:history','#win-browser')
    menu(s,'newWindow')
    visit(s,'b','#win-browser_2')
    expect(s.q('#win-browser .webEntry').first).to_contain_text('example.org/b')
    s.do('webMark','#win-browser_2')
    s.do('webLibrary','#win-browser_2')
    s.do('webLibrary:history','#win-browser_2')
    s.do('webClear','#win-browser_2')
    s.q('#restoreTabs-browser_2').uncheck()
    assert disk(s.page)['preferences']['visited']==[]
    s.page.reload()
    expect(s.q('#webURL')).to_have_value('')
    expect(s.q('#webURL-browser_2')).to_have_value('')
    expect(s.q('#win-browser .webMarks')).to_contain_text('example.org')


def native_link(s):
    s.page.add_init_script("""Object.defineProperty(window,'webkit',{value:{messageHandlers:{cove:{
        postMessage(message){if(message.browser==='open')window.latestSite=message.id}
    }}}})""")
    s.page.reload()
    s.dock('browser')
    menu(s,'newWindow')
    field=s.q('#webURL-browser_2')
    field.fill('example.org/source')
    field.press('Enter')
    s.page.evaluate("window.coveBrowserEvent({id:window.latestSite,newTab:'https://example.org/target'})")
    expect(s.q('#win-browser .webTab')).to_have_count(1)
    expect(s.q('#win-browser_2 .webTab')).to_have_count(2)
    expect(field).to_have_value('https://example.org/target')


def address_zoom(s):
    s.dock('browser')
    menu(s,'newWindow')
    second=s.q('#win-browser_2')
    width=second.evaluate('el=>el.offsetWidth')
    for expected in [1440,width]:
        s.q('#webURL-browser_2').dblclick()
        expect(second).to_have_css('width',str(expected)+'px')
        assert not s.page.evaluate('!!document.fullscreenElement')
    if s.q('#win-browser_2').count():
        menu(s,'launch:browser')
    s.do('close','#win-browser')
    expect(second).to_be_visible()


def code_windows(s):
    q=s.q
    s.dock('code')
    s.do('codeCreate','.codeSideBar')
    s.save_as('model.py')
    s.replace_source('print(13*13)')
    q('.sourceTab.active').click(button='right')
    q('#pop .row').first.click()
    expect(q('#win-code .sourceTab')).to_have_count(1)
    expect(q('#win-code_2 .sourceTab')).to_have_count(1)
    expect(q('#win-code_2 .cm-content')).to_contain_text('13*13')
    s.do('codeRun','#win-code_2')
    expect(q('#code_2-termLog')).to_contain_text('169')
    expect(q('#code-termLog')).not_to_contain_text('169')
    s.page.reload()
    expect(q('#win-code_2 .cm-content')).to_contain_text('13*13')
    expect(q('#win-code .cm-content')).to_contain_text('greeting')
    s.do('codeSide:search','#win-code_2')
    q('#code_2-codeSearch').fill('13*13')
    expect(q('#win-code_2 .codeTree')).to_contain_text('model.py')
    field=q('#code_2-shellInput')
    field.fill('code detached.js')
    field.press('Enter')
    expect(q('#win-code_2 .sourceTab.active')).to_contain_text('detached.js')
    s.do('closeSource:'+str(next(d['id'] for d in disk(s.page)['docs'] if d['name']=='detached.js')),'#win-code_2')
    menu(s,'detach::code')
    expect(q('#win-code .sourceTab')).to_have_count(2)
    expect(q('#win-code .cm-content')).to_contain_text('13*13')
    expect(q('#win-code_2 .sourceTab')).to_have_count(0)


def code_shared(s):
    q=s.q
    s.dock('code')
    menu(s,'newWindow')
    q('#win-code_2 .codeTree button').filter(has_text='hello.py').click()
    other=q('#win-code_2 .cm-content')
    other.click()
    other.press('ControlOrMeta+a')
    s.page.keyboard.insert_text('print(991)')
    expect(q('#win-code .cm-content')).to_contain_text('991')
    s.page.evaluate('window.coveCommand("sourcePicker")')
    expect(q('#win-code_2')).to_have_class(re.compile('front'))
    s.page.keyboard.press('Escape')
    s.page.evaluate("""()=>{window.write=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){if(this===localStorage)throw new Error('full');write.call(this,k,v)}}""")
    other.click()
    other.press('End')
    s.page.keyboard.insert_text(' # changed')
    expect(q('#sourceSaved')).to_contain_text('Unsaved')
    expect(q('#code_2-sourceSaved')).to_contain_text('Unsaved')
    s.page.evaluate('()=>{Storage.prototype.setItem=write;window.coveCommand("exportActive")}')
    expect(q('#sourceSaved')).to_have_text('Saved to Files')
    s.do('close','#win-code_2')
    expect(q('#win-code .cm-content')).to_contain_text('991')
    s.do('codeRun')
    expect(q('#code-termLog')).to_contain_text('991')


def drag_tab(s):
    s.dock('code')
    tab=s.q('.sourceTab button').first
    tab.drag_to(s.q('#desk'),target_position=dict(x=1300,y=570))
    expect(s.q('#win-code_2 .cm-content')).to_contain_text('greeting')
    expect(s.q('#win-code .sourceTab')).to_have_count(0)
    s.page.reload()
    expect(s.q('#win-code .sourceTab')).to_have_count(0)
    expect(s.q('#win-code_2 .cm-content')).to_contain_text('greeting')


def max_windows(s):
    s.dock('browser')
    for i in range(4):
        menu(s,'newWindow')
    expect(s.q('[data-family=browser]')).to_have_count(4)
    expect(s.q('#notice')).to_contain_text('four')
    s.page.reload()
    expect(s.q('[data-family=browser]')).to_have_count(4)
    assert s.page.evaluate("""()=>{const a=[...document.querySelectorAll('input[id]')].map(i=>i.id);
        return new Set(a).size===a.length}""")


def save(s,name):
    menu(s,'saveLayout')
    s.save_as(name)


def named_layouts(s):
    q=s.q
    s.dock('code')
    s.dock('browser')
    q('#win-browser [data-do=zoom]').click(button='right')
    s.do('pair:code','#pop')
    save(s,'Research')
    if s.q('#win-browser_2').count():
        menu(s,'launch:browser')
    s.do('close','#win-browser')
    s.do('close','#win-code')
    s.dock('notes')
    save(s,'Writing')
    s.dock('terminal')
    save(s,'Console')
    s.page.reload()
    menu(s,'layoutLibrary')
    expect(q('.layoutCards section')).to_have_count(3)
    s.shot('layouts')
    s.do('useLayout:2')
    expect(q('#win-browser')).to_have_css('width','718px')
    expect(q('#win-code')).to_have_css('left','722px')
    expect(q('#win-notes')).to_be_visible()
    s.shot('paired')
    s.page.keyboard.press('Control+Shift+l')
    s.do('renameLayout:2')
    s.save_as('Build')
    expect(q('.layoutCards')).to_contain_text('Build')
    s.do('forgetLayout:0')
    s.do('confirmForget:0')
    expect(q('.layoutCards section')).to_have_count(2)
    s.do('quitDialog')
    s.page.keyboard.press('Meta+Shift+l')
    expect(q('.layoutCards section')).to_have_count(2)


def layout_paths(s):
    s.dock('terminal')
    s.command('cd Desktop')
    s.dock('files')
    s.do('dir:downloads','#win-files aside')
    menu(s,'newWindow')
    s.do('goFolder:pictures','#win-files_2 aside')
    save(s,'Folders')
    for key in ['files_2','files','terminal']:
        s.do('close','#win-'+key)
    s.page.set_viewport_size({'width':900,'height':720})
    s.page.keyboard.press('Control+k')
    s.q('#dialog input').fill('Folders')
    s.q('#dialog input').press('Enter')
    expect(s.q('#win-files .tools b')).to_have_text('Downloads')
    expect(s.q('#win-files_2 .tools b')).to_have_text('Pictures')
    expect(s.q('#prompt')).to_contain_text('Desktop')
    for rect in s.q('.window').evaluate_all('els=>els.map(w=>w.getBoundingClientRect().toJSON())'):
        assert rect['right']<=900 and rect['bottom']<=720


def desktops(s):
    s.dock('writer')
    save(s,'Work')
    s.page.evaluate('window.coveCommand("moreSpace")')
    s.page.keyboard.press('Control+Shift+l')
    s.do('useLayout:0')
    expect(s.q('#win-writer')).to_be_hidden()
    expect(s.q('#notice')).to_contain_text('Skipped')
    s.page.evaluate('window.coveCommand("space:0")')
    expect(s.q('#win-writer')).to_be_visible()


def key_files(s):
    p=s.page
    key=p.keyboard.press
    key('F6')
    expect(s.q('.item').first).to_be_focused()
    key('ArrowRight')
    expect(s.q('.item').nth(1)).to_be_focused()
    key('Enter')
    group=p.get_by_role('group',name='Documents items')
    expect(group).to_be_visible()
    note=group.get_by_role('button',name='Packing list, Text')
    expect(note).to_be_focused()
    expect(note).to_have_attribute('aria-pressed','true')
    key('Shift+ArrowRight')
    expect(s.q('.item.picked')).to_have_count(2)
    key('ArrowLeft')
    key('Space')
    expect(p.get_by_role('dialog',name='Packing list')).to_be_visible()
    key('Escape')
    expect(note).to_be_focused()
    key('F2')
    field=p.get_by_role('textbox',name='Rename')
    expect(field).to_be_focused()
    p.keyboard.insert_text('Travel checklist')
    key('Enter')
    expect(group.get_by_role('button',name='Travel checklist, Text')).to_be_focused()
    key('Shift+F10')
    expect(s.q('#pop button').first).to_be_focused()
    key('Escape')
    key('Control+i')
    expect(s.q('.fileInfo')).to_contain_text('Travel checklist')
    key('Escape')
    key('Meta+i')
    expect(s.q('.fileInfo')).to_contain_text('Travel checklist')
    key('Escape')
    key('Enter')
    expect(s.q('#noteTitle')).to_have_value('Travel checklist')


def menus(s):
    key=s.page.keyboard.press
    key('F10')
    expect(s.page.get_by_role('button',name='Cove menu')).to_be_focused()
    key('ArrowRight')
    key('ArrowRight')
    key('ArrowDown')
    expect(s.q('#pop button').first).to_be_focused()
    key('ArrowRight')
    expect(s.q('#pop')).to_contain_text('Select All')
    key('End')
    expect(s.q('#pop button').last).to_be_focused()
    key('Escape')
    expect(s.q('[data-do="menu:Edit"]')).to_be_focused()
    key('Escape')
    expect(s.q('.item').first).to_be_focused()


def accessibility(s):
    s.page.emulate_media(reduced_motion='reduce')
    s.page.keyboard.press('Control+k')
    box=s.page.get_by_role('combobox',name='Search')
    box.fill('notes')
    result=s.page.get_by_role('option',selected=True)
    expect(result).to_contain_text('Notes')
    assert box.get_attribute('aria-activedescendant')==result.get_attribute('id')
    box.press('Enter')
    expect(s.page.get_by_role('region',name='Notes',exact=True)).to_be_visible()
    s.page.keyboard.press('Meta+k')
    s.q('#dialog input').fill('Keyboard shortcuts')
    s.q('#dialog input').press('Enter')
    expect(s.q('#dialog h2')).to_contain_text('Keyboard Shortcuts')


def compact(s):
    s.page.set_viewport_size(dict(width=395,height=690))
    for mode in ['Control','Meta']:
        s.page.keyboard.press(mode+'+Shift+l')
        expect(s.q('#dialog')).to_have_class('layoutLibrary')
        s.do('quitDialog')
    s.page.evaluate('window.coveCommand("pref:storage")')
    expect(s.q('.meterKey')).to_be_visible()
    assert s.q('.prefPage').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    s.shot('narrow')


def columns(s):
    s.do('dir:apps','#win-files aside')
    s.do('layout')
    expect(s.q('.listing .item').first).to_have_attribute('title','Activity Monitor')
    s.do('orderBy:name')
    expect(s.q('.listing .item').last).to_have_attribute('title','Activity Monitor')
    s.do('orderBy:name')
    s.do('dir:docs','#win-files aside')
    q=s.q
    expect(q('.columns button')).to_have_count(4)
    expect(q('.listing .item').first).to_have_attribute('title','Packing list')
    s.do('orderBy:name')
    expect(q('.listing .item').first).to_have_attribute('title','Weekend plans')
    s.shot('list')
    s.page.reload()
    expect(q('.listing .item').first).to_have_attribute('title','Weekend plans')
    s.do('orderBy:size')
    expect(q('.listing .item').last).to_have_attribute('title','Packing list')
    menu(s,'newWindow')
    s.do('folderLayout')
    s.do('orderBy:name','#win-files_2')
    expect(q('#win-files_2 .listing .item').first).to_have_attribute('title','Packing list')
    s.page.set_viewport_size(dict(width=366,height=676))
    expect(q('#win-files_2 .columns [data-do="orderBy:type"]')).to_be_hidden()


def unique_layout_files(s):
    s.dock('notes')
    s.do('newnote','#win-notes')
    s.q('#noteTitle').fill('Temporary')
    saved=disk(s.page)['docs'][0]['id']
    save(s,'Temporary note')
    s.do('trash:'+str(saved),'#win-notes')
    s.page.evaluate('window.coveCommand("emptyTrash")')
    s.do('confirmEmpty')
    s.page.reload()
    s.do('newnote','#win-notes')
    s.q('#noteTitle').fill('Different file')
    assert disk(s.page)['docs'][0]['id']>saved
    s.page.evaluate('window.coveCommand("useLayout:0")')
    expect(s.q('#notice')).to_contain_text('Skipped')


def empty_folders(s):
    s.do('dir:docs','#win-files aside')
    s.page.evaluate('window.coveCommand("folder")')
    s.save_as('Empty')
    s.q('.item[title=Empty]').dblclick()
    key=s.page.keyboard.press
    key('F6')
    expect(s.q('#win-files .grid')).to_be_focused()
    key('F6')
    expect(s.q('#dock button').first).to_be_focused()
    key('F6')
    key('F6')
    key('Alt+ArrowUp')
    expect(s.q('#win-files .tools b')).to_have_text('Documents')
    menu(s,'newWindow')
    s.page.evaluate("""()=>{const original=window.matchMedia
        window.matchMedia=q=>q==='(pointer:coarse)'?{matches:true}:original(q)}""")
    key('F6')
    key('ArrowRight')
    expect(s.q('#win-files_2 .item').nth(1)).to_be_focused()
    expect(s.q('#win-files_2 .item').nth(1)).to_have_attribute('aria-pressed','true')
    expect(s.q('#win-notes')).to_have_count(0)


if __name__ == '__main__':
    suite([browser_windows,browser_privacy,native_link,address_zoom,code_windows,code_shared,drag_tab,max_windows,
           named_layouts,layout_paths,desktops,key_files,menus,accessibility,compact,columns,unique_layout_files,empty_folders])
