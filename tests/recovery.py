"""Version history, storage pressure and portable settings in clean profiles."""
import hashlib
import json
from playwright.sync_api import expect
from workspace import suite, HOME

KEY = 'cove.os.v1.offline'


def disk(page):
    return page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))', KEY)


def versions(s):
    s.do('menu:File')
    s.q('#pop [data-do^="versions:"]').click()


def history(s):
    q=s.q
    s.dock('notes')
    original=q('#noteText').input_value()
    q('#noteText').fill('Revised itinerary')
    versions(s)
    s.do('checkpoint')
    s.do('quitDialog')
    q('#noteText').fill('Newer draft')
    s.page.reload()
    versions(s)
    q('[data-version="1"]').click()
    expect(q('.timeline pre')).to_have_text('Revised itinerary')
    s.shot('history')
    s.do('restoreRevision')
    expect(q('#noteText')).to_have_value('Revised itinerary')
    versions(s)
    q('[data-version="1"]').click()
    expect(q('.timeline pre')).to_have_text('Newer draft')
    q('[data-version]').last.click()
    assert q('.timeline pre').inner_text()==original
    s.do('copyRevision')
    assert any(d['name']=='Packing list 2' and d['text']==original for d in disk(s.page)['docs'])


def rich_text(s):
    s.dock('writer')
    s.q('#paper').fill('Completely different')
    versions(s)
    s.q('[data-version="1"]').click()
    expect(s.q('.timeline pre')).to_contain_text('A weekend away')
    s.do('restoreRevision')
    expect(s.q('#paper h1')).to_have_text('A weekend away')
    s.page.reload()
    expect(s.q('#paper b')).to_have_text('4:15 pm')


def limits(s):
    s.dock('notes')
    for i in range(15):
        s.q('#noteText').fill('Draft '+str(i))
        s.page.evaluate('window.coveCommand("versions")')
        s.do('checkpoint')
        s.do('quitDialog')
    assert len(disk(s.page)['versions'])==12
    s.do('trash:1','#win-notes')
    s.page.evaluate('window.coveCommand("emptyTrash")')
    s.do('confirmEmpty')
    assert disk(s.page)['versions']==[]


def storage(s):
    q=s.q
    s.dock('notes')
    q('#noteText').fill('Keep this')
    s.dock('settings')
    s.do('pref:storage')
    s.shot('storage')
    expect(q('[role=meter]')).to_have_attribute('aria-valuemin','0')
    expect(q('.storageRows').first).to_contain_text('1 document')
    s.do('clearVersions')
    s.do('quitDialog')
    assert disk(s.page)['versions']
    s.do('clearVersions')
    s.do('confirmClearVersions')
    assert disk(s.page)['versions']==[]
    s.page.reload()
    expect(q('#noteText')).to_have_value('Keep this')


def pressure(s):
    s.dock('notes')
    s.page.evaluate("localStorage.setItem('other','a'.repeat(2230000))")
    s.page.reload()
    expect(s.q('#saveWarning')).to_contain_text('nearly full')
    s.q('#saveWarning').click()
    expect(s.q('.meterKey')).to_contain_text('Other')
    s.page.evaluate("localStorage.removeItem('other')")
    s.dock('notes')
    s.q('#noteText').fill('Room again')
    expect(s.q('#saveWarning')).to_be_hidden()


def failed_save(s):
    s.dock('notes')
    s.page.evaluate("""()=>{window.write=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){if(this===localStorage)throw new DOMException('full','QuotaExceededError');write.call(this,k,v)}}""")
    s.q('#noteText').fill('Never lose this')
    expect(s.q('#saveWarning')).to_contain_text('unsaved')
    assert disk(s.page)['docs'][0]['text']!='Never lose this'
    s.q('#saveWarning').click()
    s.page.evaluate('()=>{Storage.prototype.setItem=write}')
    s.do('retrySave')
    expect(s.q('#saveWarning')).to_be_hidden()
    assert disk(s.page)['docs'][0]['text']=='Never lose this'


def conflict(s):
    s.dock('notes')
    second=s.page.context.new_page()
    second.goto(HOME.as_uri())
    second.locator('[data-dock=notes]').click()
    second.locator('#noteText').fill('From the other desktop')
    s.q('#noteText').fill('Local draft')
    expect(s.q('#saveWarning')).to_contain_text('Another desktop')
    assert disk(second)['docs'][0]['text']=='From the other desktop'
    s.q('#saveWarning').click()
    s.do('recoverCopies')
    expect(s.q('#win-files')).to_be_visible()
    docs=disk(s.page)['docs']
    assert {d['text'] for d in docs} >= {'From the other desktop','Local draft'}
    recovered=next(d for d in docs if d['name']=='Recovered files')
    assert next(d for d in docs if d['text']=='Local draft')['parent']=='f'+str(recovered['id'])
    second.close()
    s.page.reload()
    expect(s.q('#saveWarning')).to_be_hidden()
    assert disk(s.page)['docs']==docs


def export_settings(s):
    s.dock('settings')
    s.do('night:dark')
    s.do('accent:purple')
    s.do('pref:storage')
    with s.page.expect_download() as result:
        s.do('exportSettings')
    return json.loads(result.value.path().read_text())


def upload(s,obj):
    s.q('#settingsImport').set_input_files(dict(name='backup.covesettings', mimeType='application/json',
                                               buffer=json.dumps(obj).encode()))


def settings(s):
    original=disk(s.page)['docs']
    archive=export_settings(s)
    assert not {'tasks','events','contacts','bookmarks','visited','docs','editor'} & archive['settings'].keys()
    s.do('pref:appearance')
    s.do('night:light')
    s.do('accent:blue')
    s.do('pref:storage')
    upload(s,archive)
    expect(s.q('#dialog')).to_contain_text('Checksum verified')
    assert not disk(s.page)['preferences']['night']
    s.do('applyImport')
    s.page.reload()
    prefs=disk(s.page)['preferences']
    assert prefs['night'] and prefs['accent']=='purple'
    s.do('undoSettings')
    prefs=disk(s.page)['preferences']
    assert not prefs['night'] and prefs['accent']=='blue'
    assert disk(s.page)['docs']==original


def corrupt(s):
    archive=export_settings(s)
    archive['settings']['volume']=0.12
    upload(s,archive)
    expect(s.q('#notice')).to_contain_text('Invalid')
    assert disk(s.page)['preferences']['volume']!=0.12
    for key,value in [('pins',['unknown']),('size',0),('accent','constructor'),('wallpaper','user55'),('board',['bad']),('alerts',[])]:
        settings={**archive['settings'],key:value}
        payload=json.dumps(settings,separators=(',',':')).encode()
        s.page.evaluate('document.querySelector("#notice").textContent=""')
        upload(s,dict(version=1,settings=settings,checksum=hashlib.sha256(payload).hexdigest()))
        expect(s.q('#notice')).to_contain_text('Invalid')
        expect(s.q('#dialog')).to_be_hidden()


def pending_edits(s):
    q=s.q
    s.dock('notes')
    q('#noteText').fill('First saved change')
    s.page.evaluate("""()=>{window.write=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){if(this===localStorage)throw new Error('full');write.call(this,k,v)}}""")
    q('#noteText').fill('Draft in memory')
    versions(s)
    q('[data-version="1"]').click()
    s.page.evaluate('()=>{Storage.prototype.setItem=write}')
    s.do('restoreRevision')
    assert disk(s.page)['versions'][0]['text']=='Draft in memory'
    s.page.reload()
    s.page.evaluate("""()=>{window.write=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){if(this===localStorage)throw new Error('full');write.call(this,k,v)}}""")
    q('#noteText').fill('New unsaved draft')
    s.do('reviewSave')
    s.do('clearVersions')
    s.page.evaluate('()=>{Storage.prototype.setItem=write}')
    s.do('confirmClearVersions')
    assert disk(s.page)['versions']==[]
    assert disk(s.page)['docs'][0]['text']=='New unsaved draft'


def other_origin_data(s):
    s.page.evaluate("localStorage.setItem('anotherPage','a'.repeat(2000000))")
    s.q('#import').set_input_files(dict(name='long.txt',mimeType='text/plain',buffer=b'a'*180000))
    expect(s.q('#saveWarning')).to_contain_text('nearly full')


def cleared(s):
    second=s.page.context.new_page()
    second.goto(HOME.as_uri())
    second.evaluate('localStorage.clear()')
    expect(s.q('#saveWarning')).to_contain_text('Another desktop')
    s.do('reviewSave')
    s.do('recoverCopies')
    expect(s.q('#saveWarning')).to_be_hidden()
    expect(s.q('#win-files')).to_be_visible()


if __name__ == '__main__':
    suite([history,rich_text,limits,storage,pressure,failed_save,conflict,settings,corrupt,pending_edits,other_origin_data,cleared])
