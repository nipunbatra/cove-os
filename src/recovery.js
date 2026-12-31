// Commit document text, history and settings in one localStorage write.
// Cache the last persisted state. A stale page must never write it on pagehide.
const versionable=d=>live(d)&&['txt','html','py','csv','writer','sheets'].includes(d.type)
const currentFile=()=>fileSelection()||lookup(extra.get(active)?.doc)||(
 active==='notes'?lookup(noteID):active==='python'?lookup(scriptID):active==='stickies'?sticky:
 family(active)==='code'?tabHosts.get(active)?.current():lookup(writers[active]))
const baselines=new Map(),checkpoints=new Map()
function rememberDocs(){
 baselines.clear()
 for(const d of docs)baselines.set(d.id,{...d})
}
rememberDocs()
const versionCap=600000,storageBudget=5*1024*1024
let saveProblem='',leaving=false
function saveState(status){
 for(const host of tabHosts.values())host.showSaved?.()
 const el=$('#saveWarning')
 if(status===saveProblem)return
 saveProblem=status
 el.hidden=!status
 el.textContent=({conflict:'Another desktop saved changes · Review',failed:'Changes unsaved · Review storage',pressure:'Storage nearly full · Manage'})[status]||''
 if(status)toast(el.textContent)
}
function storageUse(){
 // Local storage is shared by pages on this origin. Count UTF-16 bytes
 // conservatively. Browser quotas vary, especially in private sessions.
 let total=0
 try{
   for(let i=0;i<localStorage.length;i++){
     const key=localStorage.key(i)
     total+=2*(key.length+(localStorage.getItem(key)?.length||0))
   }
 }catch{}
 return total
}
function stale(){
 if(localStorage.getItem(scope)===baseSave)return false
 saveState('conflict')
 return true
}
window.addEventListener('storage',e=>{
 if(e.key===scope||e.key===null)try{stale()}catch{saveState('failed')}
})
function persist(forceId=0,manual=false,outgoing=null,clearing=false){
 if(leaving)return false
 try{
   if(stale())return false
   const now=Date.now(),added=[],idsHere=new Set(docs.map(d=>d.id))
   for(const d of docs){
     const old=baselines.get(d.id)
     if(clearing||!versionable(d)||!old)continue
     const force=forceId===d.id
     if(!force&&(old.text===d.text||now-(checkpoints.get(d.id)||0)<30000))continue
     const source=force?(manual?d:outgoing||old):old
     if(source.text.length<=versionCap)added.push({id:d.id,time:now,text:source.text,manual:force&&manual})
   }
   const counts=new Map(),keep=[]
   let size=0
   for(const v of [...added,...versions]){
     if(!idsHere.has(v.id)||size+v.text.length>versionCap||counts.get(v.id)>=12)continue
     if(!v.manual&&keep.find(k=>k.id===v.id)?.text===v.text)continue
     counts.set(v.id,1+(counts.get(v.id)||0))
     keep.push(v);size+=v.text.length
     if(keep.length===60)break
   }
   const value=JSON.stringify({preferences,docs,versions:keep,serial})
   if(value!==baseSave){
     if(stale())return false
     localStorage.setItem(scope,value)
     baseSave=value;versions=keep
     for(const v of added)checkpoints.set(v.id,now)
     rememberDocs()
   }
   saveState(storageUse()>=storageBudget*.8?'pressure':'')
   return true
 }catch{saveState('failed');return false}
}
function editedCopies(){
 return docs.filter(d=>{
   const old=baselines.get(d.id)
   return live(d)&&d.type!=='folder'&&(!old||old.text!==d.text||old.name!==d.name)
 })
}
actions.reviewSave=()=>{
 if(saveProblem!=='conflict')return actions.pref('storage')
 const copies=editedCopies()
 dialogBox('<h2>Another desktop saved changes</h2><p>Saving here has paused. Keep the other desktop’s files and settings. Reload to use them here.</p>'+
   '<p>'+(copies.length?'Save '+copies.length+' changed file(s) in a new folder in Documents before reloading. ':'')+'Local settings, folder moves and deletions will be discarded. Export first to keep a separate archive.</p>'+
   '<div class="actions">'+cmd('quitDialog','Cancel','class="btn"')+cmd('backup','Export Files','class="btn"')+cmd('recoverCopies',copies.length?'Keep Copies & Reload':'Reload','class="btn primary"')+'</div>')
}
actions.recoverCopies=async()=>{
 try{
   const button=$('[data-do=recoverCopies]',dialog)
   if(!dialog.open||!button||button.disabled)return
   button.disabled=true
   const pending=JSON.stringify(docs)
   const cancelled=()=>!dialog.open||!button.isConnected||pending!==JSON.stringify(docs)
   const raw=localStorage.getItem(scope),disk=JSON.parse(raw),copies=editedCopies()
   const problem=message=>{
     const p=document.createElement('p')
     p.setAttribute('role','alert');p.textContent=message
     $('.actions',dialog).before(p);$('[data-do=recoverCopies]',dialog).disabled=true
   }
   if(docs.some(d=>live(d)&&binary(d)&&tempFiles.has(d.text)))return problem('Some media exists only in this tab. Export it before reloading.')
   if(!raw&&copies.length)return problem('Storage was cleared elsewhere. Export your files before reloading.')
   if(copies.length){
     if(!Array.isArray(disk?.docs))throw Error()
     for(const file of copies.filter(binary)){
       const durable=await storage('get',file.text)
       if(cancelled())return
       if(!durable)return problem('Media is missing. Export available files separately before reloading.')
     }
     let last=Math.max(serial,disk.serial||0,...disk.docs.map(d=>d.id))
     const names=new Set(disk.docs.map(d=>d.name))
     let name='Recovered files'
     for(let i=2;names.has(name);i++)name='Recovered files '+i
     const folder={id:++last,parent:'docs',name,type:'folder',text:'',time:Date.now()}
     const used=new Set()
     disk.docs.unshift(folder,...copies.map(d=>{
       let name=d.name
       for(let i=2;used.has(name);i++)name=i+' '+d.name
       used.add(name)
       return {...d,id:++last,name,parent:folderKey(folder)}
     }))
     disk.serial=last
     const value=JSON.stringify(disk)
     if(localStorage.getItem(scope)!==raw)throw Error()
     localStorage.setItem(scope,value)
   }
   leaving=true
   sessionStorage.removeItem(scope+'.session')
   location.reload()
 }catch{leaving=false;dialog.close();toast('Could not save copies. Export Files to keep your changes.')}
}
function versionText(d){
 if(d.type==='sheets')return csvText(d)
 if(d.type==='writer'){
   const box=document.createElement('div')
   box.innerHTML=cleanDocument(d.text).replace(/<\/(p|div|li|h[1-3])>|<br>/g,'$&\n')
   return box.textContent
 }
 return d.text
}
actions.versions=id=>{
 const d=id?lookup(id):currentFile()
 if(!versionable(d))return toast('Open a text document, script or spreadsheet first.')
 const past=versions.filter(v=>v.id===d.id)
 const items=[d,...past]
 dialogBox('<header>'+art(fileIcon(d))+'<div><strong class="ell">'+esc(d.name)+'</strong><small>Document Versions</small></div><span class="spacer"></span>'+cmd('checkpoint','Save Version','class="btn"')+'</header>'+
   '<div class="timeline"><aside>'+items.map((v,i)=>'<button data-version="'+i+'"><strong>'+(i?new Date(v.time).toLocaleTimeString():'Current version')+'</strong><small>'+(i?new Date(v.time).toLocaleDateString()+(v.manual?' · Saved':' · Auto'):'In Files')+'</small></button>').join('')+'</aside><pre tabindex="0" aria-label="Version preview"></pre></div>'+
   '<footer><small></small><span class="spacer"></span>'+cmd('quitDialog','Done','class="btn"')+cmd('copyRevision','Save a Copy','class="btn"')+cmd('restoreRevision','Restore','class="btn primary"')+'</footer>','versions')
 const restore=$('[data-do=restoreRevision]',dialog),copy=$('[data-do=copyRevision]',dialog),save=$('[data-do=checkpoint]',dialog)
 let selected
 function select(index){
   selected=items[index]
   for(const b of $$('[data-version]',dialog))b.setAttribute('aria-pressed',+b.dataset.version===index)
   $('pre',dialog).textContent=versionText({...d,text:selected.text})||'Empty document'
   $('pre',dialog).scrollTop=0
   $('footer small',dialog).textContent=past.length+' earlier version'+(past.length===1?'':'s')
   restore.disabled=!index||selected.text===d.text||d.text.length>versionCap
 }
 for(const b of $$('[data-version]',dialog))b.onclick=()=>select(+b.dataset.version)
 select(0)
 save.onclick=()=>{
   if(d.text.length>versionCap){dialog.close();return toast('Export a copy. This file is too large for local versions.')}
   if(persist(d.id,true))actions.versions(d.id);else dialog.close()
 }
 copy.onclick=()=>{
   const copy=addFile(d.name,selected.text,d.type,inFolder(d))
   dialog.close();revealFile(copy)
 }
 restore.onclick=()=>{
   const previous={...d}
   d.text=selected.text;d.time=Date.now()
   if(!persist(d.id,false,previous)){Object.assign(d,previous);dialog.close();return}
   dialog.close()
   if(writers[d.type]===d.id&&win(d.type))builders[d.type]()
   for(const [id,state] of extra)if(state.doc===d.id)buildExtra(id)
   if(noteID===d.id&&win('notes'))drawNotes()
   if(scriptID===d.id&&win('python'))builders.python()
   drawFiles();toast('Restored '+d.name)
 }
}
function storagePane(){
 const used=storageUse(),percent=Math.min(100,Math.round(100*used/storageBudget))
 const media=new Map(docs.filter(binary).map(d=>[d.text,d.size||0]))
 const stats=[['Files',docs],['Settings',preferences],['Versions',versions]].map(([name,obj])=>[name,2*JSON.stringify(obj).length])
 stats.push(['Other',Math.max(0,used-stats.reduce((n,v)=>n+v[1],0))])
 const part=(key,n)=>'<i class="usage'+key+'" style="width:'+Math.max(0,n*100/Math.max(storageBudget,used))+'%"></i>'
 const group=(name,key,action)=>'<div><span>'+name+'</span>'+cmd(key,action,'class="btn"')+'</div>'
 return '<h3>Storage</h3><section class="storageCard"><header>'+art('files')+'<strong>Local storage</strong><span class="spacer"></span>'+formatSize(used)+' used</header><div class="meter" role="meter" aria-label="Estimated storage usage" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'">'+stats.map(([key,n])=>part(key,n)).join('')+'</div><div class="meterKey">'+stats.map(([key,n])=>'<span>'+part(key,n)+key+' '+formatSize(n)+'</span>').join('')+'</div></section>'+
 '<p>Estimate against a 5 MB budget shared with other pages on this origin. Actual limits vary. Imported media uses another '+formatSize([...media.values()].reduce((n,v)=>n+v,0))+' in a separate database.</p>'+
 '<div class="storageRows">'+(saveProblem==='failed'?group('Changes unsaved','retrySave','Try Again'):saveProblem==='conflict'?group('Saving paused','reviewSave','Review…'):'')+
 group(versions.length+' document version'+(versions.length===1?'':'s'),'clearVersions','Clear History…')+group(docs.filter(d=>d.deleted).length+' items in Trash','dir:trash','Review…')+'</div>'+
 '<h3>Backups</h3><div class="storageRows">'+group('Documents and media','backup','Export Files…')+group('Desktop settings','exportSettings','Export Settings…')+group('Restore from a file','importSettings','Import Settings…')+
 (preferences.undoSettings?group('Last settings import','undoSettings','Undo Import'):'')+'</div><p>Settings include appearance, Dock, widgets, sound and notification preferences. Files, contacts, calendar, reminders and browser data stay separate.</p>'
}
actions.retrySave=()=>{
 const last=baseSave
 if(persist()){
   builders.settings()
   toast(last===baseSave?'No pending edits. Repeat the failed action.':'Saved current files. Repeat any failed action.')
 }
}
actions.clearVersions=()=>{
 dialogBox('<h2>Clear all earlier versions?</h2><p>Current documents will stay in Files. Removing their history cannot be undone.</p><div class="actions">'+cmd('quitDialog','Cancel','class="btn"')+cmd('confirmClearVersions','Clear History','class="btn primary"')+'</div>')
}
actions.confirmClearVersions=()=>{
 const saved=versions
 versions=[]
 if(!persist(0,false,null,true))versions=saved
 else checkpoints.clear()
 dialog.close();builders.settings()
}

// Portable preferences intentionally exclude local document IDs, personal
// records, URLs and app state. A checksum detects accidental changes only.
const boolSettings=['night','auto','magnify','autoHide','widgets','hideIcons','sounds','muted','quiet','noBanners']
function portable(){
 const flags=Object.fromEntries(boolSettings.map(k=>[k,!!preferences[k]]))
 const {size,brightness,volume,alertVolume,accent,tint}=preferences
 return {...flags,size,brightness,volume,alertVolume,accent,tint,pins:[...favorites()],
   wallpaper:wallNames.includes(wallKey(current))?wallKey(current):'coast',
   board:[...board()],tileSize:preferences.tileSize||'154px'}
}
function validSettings(s){
 if(!s||typeof s!=='object'||Array.isArray(s))return false
 const keys=Object.keys(portable())
 const members=(items,choices)=>Array.isArray(items)&&items.length<=choices.length&&new Set(items).size===items.length&&items.every(v=>choices.includes(v))
 const range=(k,min,max)=>Number.isFinite(s[k])&&s[k]>=min&&s[k]<=max
 return Object.keys(s).length===keys.length&&keys.every(k=>Object.hasOwn(s,k))&&boolSettings.every(k=>typeof s[k]==='boolean')&&
   range('tint',0,360)&&range('brightness',.5,1.2)&&range('size',32,76)&&range('volume',0,1)&&range('alertVolume',0,1)&&
   typeof s.accent==='string'&&Object.hasOwn(accentColors,s.accent)&&wallNames.includes(s.wallpaper)&&
   members(s.board,Object.keys(widgetNames))&&members(s.pins,appIds.filter(id=>!fixed.includes(id)))&&
   ['132px','154px','178px'].includes(s.tileSize)
}
async function checksum(settings){
 const data=new TextEncoder().encode(JSON.stringify(settings))
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('')
}
actions.exportSettings=async()=>{
 try{
   const settings=portable()
   if(!validSettings(settings))throw Error()
   download('Cove Settings.covesettings',JSON.stringify({version:1,settings,checksum:await checksum(settings)},null,2))
 }catch{toast('Settings could not be verified for export.')}
}
actions.importSettings=()=>$('#settingsImport').click()
$('#settingsImport').onchange=e=>{
 const [file]=e.target.files;e.target.value=''
 if(file)readSettings(file)
}
async function readSettings(file){
 try{
   if(file.size>32768)throw Error()
   const {version,settings,checksum:expected}=JSON.parse(await file.text())
   if(version!==1||!validSettings(settings)||await checksum(settings)!==expected)throw Error()
   dialogBox('<h2>Import desktop settings?</h2><p>Checksum verified. Apply '+(settings.auto?'automatic':settings.night?'dark':'light')+' appearance, '+wallTitles[settings.wallpaper]+', '+settings.board.length+' widgets, Dock, sound and notification preferences. Unavailable apps are skipped.</p><p>Wallpaper and widgets apply to this desktop. You can undo this import in Storage.</p><div class="actions">'+cmd('quitDialog','Cancel','class="btn"')+cmd('applyImport','Apply Settings','class="btn primary"')+'</div>')
   $('[data-do=applyImport]',dialog).onclick=()=>applySettings(settings,false)
 }catch{toast('Invalid or damaged settings backup. No changes made.')}
}
function applySettings(s,undo){
 const before=preferences
 const {wallpaper,board:items,pins,...other}=s
 preferences={...before,...other,pins:pins.filter(draggableApp),walls:[...before.walls],boards:[...before.boards],undoSettings:undo?null:{settings:portable(),desktop:current,wall:wallKey(current)}}
 preferences.walls[current]=undo?before.undoSettings.wall:wallpaper
 preferences.boards[current]=items
 if(!persist()){preferences=before;dialog.close();return}
 dialog.close();drawDock();syncSound();theme();widgets();drawFiles()
 toast(undo?'Previous settings restored':'Settings imported')
}
actions.undoSettings=()=>{
 const previous=preferences.undoSettings
 if(!previous)return
 if(previous.desktop!==current)return toast('Switch to Desktop '+(previous.desktop+1)+' to undo this import.')
 applySettings(previous.settings,true)
}
