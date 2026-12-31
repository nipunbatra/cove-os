let locationKey='home',selected=null,listMode=!!preferences.listView,trail=[],future=[]
const folderNames={home:'Home',recent:'Recents',apps:'Applications',desktop:'Desktop',docs:'Documents',downloads:'Downloads',pictures:'Pictures',trash:'Trash'}
const folderKey=d=>'f'+d.id
const lookup=id=>docs.find(d=>d.id===Number(id))
const inFolder=d=>d.parent||'docs'
const directory=k=>folderNames[k]||lookup(k.slice(1))?.name||'Documents'
const fileIcon=d=>d.type==='txt'&&codeMode(d)!=null?'code':({image:'viewer',pdf:'viewer',video:'player',audio:'player',csv:'sheets',png:'paint',html:'finch',writer:'writer',sheets:'sheets',py:'python',folder:'folder'})[d.type]||'doc'
const labelFor=d=>d.type==='txt'&&codeMode(d)!=null?codeLabel(d):({image:'Image',pdf:'PDF document',video:'Movie',audio:'Audio',csv:'CSV table',png:'Drawing',html:'Web page',writer:'Document',sheets:'Spreadsheet',py:'Python script',folder:'Folder'})[d.type]||'Text'
const live=d=>d&&!d.deleted
const validFolder=k=>['docs','pictures','desktop','downloads'].includes(k)||(k.startsWith('f')&&live(lookup(k.slice(1)))&&lookup(k.slice(1)).type==='folder')
function destination(){
 const folder=family(active)==='files'?extra.get(active)?.folder||locationKey:locationKey
 return validFolder(folder)?folder:'docs'
}
function changeFolder(key,record=true){
 if(!Object.hasOwn(folderNames,key)&&!validFolder(key))key='home'
 if(record&&locationKey!==key){trail.push(locationKey);future=[]}
 locationKey=key;selected=null;picked.clear();anchorFile=null;finding=false;fileQuery=''
 launch('files');drawFiles()
}
actions.dir=k=>changeFolder(k)
actions.goBack=()=>{if(trail.length){future.push(locationKey);changeFolder(trail.pop(),false)}}
actions.goNext=()=>{if(future.length){trail.push(locationKey);changeFolder(future.pop(),false)}}
actions.layout=()=>{listMode=!listMode;preferences.listView=listMode;persist();drawFiles()}
builders.files=()=>{}
const folders=()=>docs.filter(d=>!d.deleted&&d.type==='folder')
function unique(name,parent,except=0){
 let label=name,i=2
 while(docs.some(d=>!d.deleted&&d.id!==except&&d.name===label&&inFolder(d)===parent))label=name.replace(/(\.[a-z0-9]{1,6})?$/i,(_,ext)=>' '+i+++(ext||''))
 return label
}
function addFile(name,text='',type='txt',parent){
 parent=parent||(type==='png'?'pictures':destination())
 const d={id:++serial,name:unique(name,parent),text,type,time:Date.now(),parent}
 docs.unshift(d);persist();drawFiles();return d
}
function containsFolder(d,key){
 for(let i=0;i<=docs.length&&/^f\d+$/.test(key);i++){
   const p=lookup(key.slice(1));if(!p)return false
   if(p===d)return true
   key=inFolder(p)
 }
 return false
}
function relocate(d,key){
 if(!d||!validFolder(key)||containsFolder(d,key))return toast('Choose a different folder.')
 d.name=unique(d.name,key,d.id);d.parent=key;d.time=Date.now();d.deleted=false
 selected=null;persist();drawFiles()
}
function bindDrop(el,k){
 el.ondragover=e=>{e.preventDefault();el.classList.add('dragTarget')}
 el.ondragleave=()=>el.classList.remove('dragTarget')
 el.ondrop=e=>{
   el.classList.remove('dragTarget')
   e.preventDefault();e.stopPropagation()
   if(e.dataTransfer.files.length){if(validFolder(k))importFiles(e.dataTransfer.files,k);return}
   const d=lookup(e.dataTransfer.getData('text/x-cove'))
   if(d&&e.dataTransfer.getData('text/x-cove-owner')==='files'&&picked.has(d.id)&&picked.size>1)return k==='trash'?actions.batch('trash'):transfer(selectedDocs(),k,true)
   if(d)k==='trash'?actions.trash(d.id):relocate(d,k)
 }
}
function refreshDesktop(){
 const box=$('#shortcuts')
 if(!box)return
 box.innerHTML=['docs','downloads'].map(k=>cmd('dir:'+k,art('folder')+'<span>'+folderNames[k]+'</span>','class="shortcut" data-dir="'+k+'"')).join('')+
 docs.filter(d=>live(d)&&inFolder(d)==='desktop').map(d=>cmd('document:'+d.id,art(fileIcon(d))+'<span>'+esc(d.name)+'</span>','class="shortcut" draggable="true" data-doc="'+d.id+'"')).join('')
 for(const b of $$('[data-dir]',box))bindDrop(b,b.dataset.dir)
 for(const b of $$('[data-doc]',box)){
   b.ondragstart=e=>e.dataTransfer.setData('text/x-cove',b.dataset.doc)
   b.oncontextmenu=e=>{e.preventDefault();menuFor(lookup(b.dataset.doc),e.clientX,e.clientY)}
   if(lookup(b.dataset.doc).type==='folder')bindDrop(b,'f'+b.dataset.doc)
 }
 bindDrop($('[data-dock=trash]'),'trash')
}
function drawFiles(){
 queueMicrotask(syncExtras)
 queueMicrotask(refreshViews)
 refreshDesktop()
 for(const app of ['viewer','player'])mediaList(app)
 if(!win('files'))return
 if(!Object.hasOwn(folderNames,locationKey)&&!validFolder(locationKey))locationKey='home'
 const k=locationKey,rows=[]
 if(k==='home'&&!fileQuery)for(const key of ['desktop','docs','downloads','pictures'])rows.push(['dir:'+key,'folder',directory(key),'Folder'])
 if(k==='apps')for(const id of applications().sort((a,b)=>listMode?(preferences.reverseSort?-1:1)*apps[a][0].localeCompare(apps[b][0]):0))rows.push(['launch:'+id,id,apps[id][0],'Application'])
 const found=docs.filter(d=>d.name.toLowerCase().includes(fileQuery.toLowerCase())).filter(d=>k==='trash'?d.deleted:live(d)&&((k==='home'||k==='recent')?d.type!=='folder':inFolder(d)===k)).sort(compareFiles)
 for(const d of (k==='home'&&!fileQuery?found.slice(0,6):found))rows.push(['document:'+d.id,fileIcon(d),d.name,labelFor(d),d.id])
 const where=directory(k)
 if(k==='home'&&!fileQuery)rows.push(['media:guide','viewer','Welcome.pdf','PDF document'],['media:tides','player','Tides.mp4','Movie'])
 title('files',where)
 toolbar('files',tool('goBack','left','Previous folder')+tool('goNext','right','Next folder')+'<b class="ell">'+esc(where)+'</b><span class="spacer"></span>'+tool('addMenu','plus','Create')+tool('import','download','Import file')+tool('layout',listMode?'grid':'list','Switch view')+tool('sortMenu','sort','Sort and actions')+tool('filterFiles','search','Filter by name'))
 const side=Object.keys(folderNames).map((key,i)=>cmd('dir:'+key,sym(['home','clock','grid','desk','file','download','image','trash'][i])+folderNames[key],'data-dir="'+key+'" class="'+(key===k?'chosen':'')+'"')).join('')
 const item=([action,id,name,type,n])=>'<button data-open="'+action+'" data-doc="'+(n||'')+'" class="item '+(n&&selected?.id===n?'picked':'')+'" '+(n?'draggable="true"':'')+' title="'+esc(name)+'">'+art(id)+'<span>'+esc(name)+'</span><small>'+type+(n?' · '+esc(new Date(lookup(n).time).toLocaleDateString()):'')+'</small></button>'
 const head=k==='home'&&!listMode&&!fileQuery
 content('files').innerHTML='<aside><small>Favorites</small>'+side+favoriteFolders()+'</aside><div class="filesBody">'+filePath(k)+'<div class="grid '+(listMode?'listing':'')+'">'+(head?'<strong>Folders</strong>':'')+(rows.map((v,i)=>(head&&i===4?'<strong>Recent documents</strong>':'')+item(v)).join('')||'<p>Nothing here yet</p>')+'</div><div class="fileStatus">'+rows.length+' items<span class="spacer"></span><span id="fileButtons">'+(k==='trash'&&rows.length?cmd('emptyTrash','Empty Trash…'):'<span class="hint">Double-click to open</span>')+'</span></div></div>'
 wirePath()
 const rendered=new Set(fileTiles().map(el=>+el.dataset.doc))
 for(const id of picked)if(!rendered.has(id))picked.delete(id)
 if(picked.size)markFiles()
 wireFileKeys('files',k)
 const tools=$('.tools',win('files'))
 $('[data-do=goBack]',tools).disabled=!trail.length;$('[data-do=goNext]',tools).disabled=!future.length
 for(const b of $$('aside [data-dir]',win('files')))if(validFolder(b.dataset.dir)||b.dataset.dir==='trash')bindDrop(b,b.dataset.dir)
 const body=$('.filesBody',win('files'))
 bindDrop(body,validFolder(k)?k:'docs')
 body.oncontextmenu=e=>{if(!e.target.closest('.item')){e.preventDefault();popupAt(e.clientX,e.clientY,newActions())}}
 for(const el of $$('.item',body)){
   const d=lookup(el.dataset.doc)
   if(d?.type==='folder')bindDrop(el,folderKey(d))
   if(el.dataset.open.startsWith('dir:'))bindDrop(el,el.dataset.open.slice(4))
   el.ondragstart=e=>{
     if(!d)return
     e.dataTransfer.setData('text/x-cove',d.id)
     e.dataTransfer.setData('text/x-cove-owner','files')
   }
   const choose=e=>chooseFiles(el,d,e)
   el.onclick=e=>{el.focus({preventScroll:true});choose(e);if(matchMedia('(pointer:coarse)').matches&&!e.metaKey&&!e.ctrlKey)dispatch(el.dataset.open)}
   el.ondblclick=()=>dispatch(el.dataset.open)
   el.onkeydown=e=>{
     if(e.key==='Enter'){e.preventDefault();dispatch(el.dataset.open)}
     if(e.key===' '&&el.dataset.open.startsWith('media:')){e.preventDefault();previewFile(mediaById(el.dataset.open.slice(6)),samples)}
     if(e.key===' '&&live(d)){
       e.preventDefault()
       const group=picked.has(d.id)&&picked.size>1?selectedDocs():fileTiles().map(b=>lookup(b.dataset.doc))
       if(!picked.has(d.id))choose()
       previewFile(d,group)
     }
     if(e.key==='Backspace'&&e.metaKey&&live(d)){e.preventDefault();actions.trash(d.id)}
   }
   el.oncontextmenu=e=>{e.preventDefault();if(d&&picked.has(d.id)&&picked.size>1)return popupAt(e.clientX,e.clientY,multiMenu());choose();if(d)menuFor(d,e.clientX,e.clientY);else popupAt(e.clientX,e.clientY,row(el.dataset.open,'Open'))}
 }
}
const newActions=()=>(fileClipboard&&validFolder(locationKey)?row('pasteFiles','Paste','⌘V')+sep:'')+row('codeHere:'+destination(),'Open Folder in Code')+row('shellHere:'+destination(),'Open in Terminal')+sep+row('folder','New Folder…')+sep+row('newOffice:writer','New Document')+row('newOffice:sheets','New Spreadsheet')+row('newnote','New Note')+row('newScript','New Python Script')+sep+row('import','Import File…')
actions.addMenu=(_,b)=>popup(b,newActions())
function menuFor(d,x,y){
 const k=d.id,isDir=d.type==='folder'
 popupAt(x,y,d.deleted?row('restore:'+k,'Restore'):row('document:'+k,'Open')+row('preview:'+k,'Quick Look','Space')+(d.type==='csv'?row('toSheet:'+k,'Open in Sheets'):d.type==='txt'?row('writeCopy:'+k,'Copy to Writer'):'')+sep+fileTools(d)+sep+row('rename:'+k,'Rename…')+row('move:'+k,'Move to…')+(isDir?'':row('duplicate:'+k,'Duplicate')+row('export:'+k,'Export…'))+sep+row('trash:'+k,'Move to Trash'))
}
actions.options=(id,b)=>{const r=b.getBoundingClientRect();menuFor(lookup(id),r.x,r.bottom)}
actions.folder=key=>ask('New folder','Untitled folder',name=>{
 const d=addFile(name,'','folder',key==='desktop'?'desktop':destination())
 if(key!=='desktop'&&family(active)!=='files')changeFolder(inFolder(d))
 else if(key!=='desktop'&&active==='files'&&!validFolder(locationKey))changeFolder(inFolder(d))
})
desk.addEventListener('dragover',e=>{if(e.target===desk)e.preventDefault()})
desk.addEventListener('drop',e=>{
 if(e.target!==desk)return
 e.preventDefault()
 const d=lookup(e.dataTransfer.getData('text/x-cove'))
 if(d&&e.dataTransfer.getData('text/x-cove-owner')==='files'&&picked.has(d.id)&&picked.size>1)transfer(selectedDocs(),'desktop',true)
 else if(d)relocate(d,'desktop')
 else if(e.dataTransfer.files.length)importFiles(e.dataTransfer.files,'desktop')
})
actions.move=id=>{
 const d=lookup(id)
 const targets=['docs','desktop','downloads','pictures',...folders().map(folderKey)].filter(k=>!containsFolder(d,k))
 dialogBox('<h2>Move '+esc(d.name)+'</h2>'+targets.map(k=>row('place:'+id+':'+k,art('folder')+esc(directory(k)))).join('')+cmd('quitDialog','Cancel','class="btn"'))
}
actions.place=(id,b,key)=>{dialog.close();relocate(lookup(id),key)}
actions.duplicate=id=>{const d=lookup(id);addFile(d.name,d.text,d.type,inFolder(d))}
actions.writeCopy=id=>{const d=lookup(id);openOffice(addFile(d.name,esc(d.text).replaceAll('\n','<br>'),'writer').id)}
actions.preview=id=>previewFile(lookup(id))
actions.openPreview=id=>{dialog.close();if(samples.some(d=>d.id===id))actions.media(id);else actions.document(id)}
dialog.addEventListener('keydown',e=>{if(e.key===' '&&dialog.classList.contains('quick')){e.preventDefault();dialog.close()}})
actions.document=id=>{
 const d=lookup(id)
 const other=[...extra].find(([key,v])=>v.doc===d?.id&&v.doc)
 if(other)return launch(other[0])
 if(!live(d))return toast('Restore the document from Trash first.')
 if(binary(d))return showMedia(d)
 if(d.type==='folder')return changeFolder(folderKey(d))
 if(d.type==='writer'||d.type==='sheets')return openOffice(id)
 if(d.type==='txt'&&codeMode(d)!=null)return openCode(d)
 if(d.type==='py')return actions.script(id)
 if(d.type==='csv')return actions.toSheet(id)
 if(d.type==='html')return showFinch(d.text,d.name)
 if(d.type==='png'){launch('paint');return loadImage(d)}
 noteID=d.id;launch('notes');drawNotes()
}
actions.newnote=()=>{
 const d=addFile('Untitled')
 noteID=d.id;launch('notes');drawNotes();$('#noteTitle').select()
}
actions.trash=id=>{
 const d=lookup(id);if(!live(d))return
 if(d.type==='folder'&&docs.some(f=>live(f)&&inFolder(f)===folderKey(d)))return toast('Move the folder’s contents out first.')
 if(preferences.walls.includes('user'+d.id)){preferences.walls=preferences.walls.map(k=>k==='user'+d.id?'coast':k);applyWallpaper()}
 for(const app of ['viewer','player'])if(mediaState[app].doc===d)closeApp(app)
 if(writers[d.type]===d.id)closeApp(d.type)
 if(d.type==='py'&&scriptID===d.id)closeApp('python')
 for(const [key,state] of extra)if(state.doc===d.id)closeApp(key)
 d.deleted=true;selected=null;persist();drawFiles()
 if(d.type==='txt'&&win('notes'))drawNotes()
 toast('Moved to Trash')
}
actions.emptyTrash=()=>{
 const n=docs.filter(d=>d.deleted).length
 if(!n)return toast('Trash is empty.')
 dialogBox('<h2>Empty Trash?</h2><p>Permanently remove '+n+(n===1?' item':' items')+' from Cove? This cannot be undone.</p><div class="actions">'+cmd('quitDialog','Cancel','type="button" class="btn"')+cmd('confirmEmpty','Empty Trash','class="btn primary"')+'</div>')
}
actions.confirmEmpty=()=>{dialog.close();const old=docs;docs=docs.filter(d=>!d.deleted);selected=null
 if(!persist()){docs=old;return}
 for(const item of old)if(item.deleted&&binary(item))forgetBlob(item.text)
 drawFiles()}
actions.restore=id=>{
 const d=lookup(id)
 relocate(d,validFolder(inFolder(d))?inFolder(d):'docs')
 if(win('notes')&&d.type==='txt')drawNotes()
 toast('Restored to '+directory(d.parent))
}
actions.rename=id=>{
 const d=lookup(id)
 ask('Rename',d.name,name=>{
   d.name=unique(name,inFolder(d),d.id);persist();drawFiles()
   if(noteID===d.id&&win('notes'))$('#noteTitle').value=d.name
   if(writers[d.type]===d.id&&win(d.type))$('.officeName',win(d.type)).value=d.name
   if(scriptID===d.id&&win('python'))$('.officeName',win('python')).value=d.name
 })
}
actions.import=()=>$('#import').click()
$('#import').onchange=async e=>{
 const files=[...e.target.files],folder=destination()
 e.target.value=''
 return importFiles(files,folder)
}
async function importFiles(files,folder,edit=false){
 // Copy the drag data before awaiting IO. It expires on return from drop.
 for(const f of [...files]){
   try{await importOne(f,folder,edit)}
   catch{toast('Could not import '+f.name)}
 }
}
async function importOne(f,folder,edit=false){
 if(kind(f)){
   const d=await importMedia(f,folder)
   if(d)showMedia(d)
   return
 }
 if(/\.covesettings$/i.test(f.name))return readSettings(f)
 if(/\.cove$/i.test(f.name)){
   if(f.size>112000000)return toast('This backup is too large.')
   return importArchive(await f.text())
 }
 if(f.size>400000)return toast('Choose a file smaller than 400 KB.')
 const text=await f.text()
 if(text.includes('\0'))return toast('Choose a UTF-8 text file.')
 const d=addFile(f.name,text,sourceType(f.name),folder)
 if(edit)openCode(d,null,edit)
 else actions.document(d.id)
}
function download(name,data,png=false){
 name=name.replace(/[\/\\:\0]/g,'-')
 if(native)return native.postMessage({name,data,png})
 const a=document.createElement('a');a.download=name
 a.href=png?data:URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}))
 a.click();if(!png)setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
actions.export=id=>{
 const d=lookup(id);if(!d||d.type==='folder')return toast('Choose a document in Files.')
 if(binary(d))return exportBinary(d)
 if(d.type==='writer')return download(d.name+'.html',writerHTML(d))
 if(d.type==='sheets')return download(d.name+'.csv',csvText(d))
 download(d.name+(/\.\w{1,6}$/.test(d.name)?'':'.'+d.type),d.text,d.type==='png')
}
actions.exportActive=()=>{
 if(['viewer','player'].includes(active))return actions.saveMedia(active)
 if(active==='paint')return actions.paintSave()
 if(active==='finch')return actions.savePage()
 if(extra.get(active)?.doc)return actions.export(extra.get(active).doc)
 if(active==='notes')return actions.export(noteID)
 if(active==='python')return actions.export(scriptID)
 if(writers[active])return actions.export(writers[active])
 if(active==='stickies'&&sticky)return actions.export(sticky.id)
 if(active==='contacts'&&person())return actions.vcard()
 if(family(active)==='code')return tabHosts.get(active).save()
 if(family(active)==='files')return actions.export(fileSelection()?.id)
 toast('To export a document, select it in Files.')
}

// A portable document archive preserves rich text, editable formulas and folders.
// Imports are additive, always inside one new folder. Scripts are never run here.
actions.backup=async()=>{
 const items=docs.filter(live).map(d=>({...d}))
 try{
   let size=0
   for(const d of items.filter(binary)){
     const file=await mediaBlob(d);size+=file.size
     if(size>64*1024*1024)return toast('The archive exceeds 64 MiB of media. Export large files individually first.')
     d.text=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(file)})
   }
   download('Cove Files.cove',JSON.stringify({version:2,items}))
 }catch{toast('Could not read an original. No backup was made.')}
}
async function importArchive(text){
 const inserted=[]
 try{
   const archive=JSON.parse(text)
   if(![1,2].includes(archive.version)||!Array.isArray(archive.items)||archive.items.length>3000)throw Error()
   const root={type:'folder',name:unique('Imported files','docs'),parent:'docs',id:++serial,time:Date.now(),text:''}
   const items=[root],map=new Map(),parents=new Map()
   for(const d of archive.items){
     if(!Number.isSafeInteger(d.id)||map.has(d.id)||typeof d.name!=='string'||typeof d.text!=='string'||!['txt','py','html','writer','folder','png','sheets','csv',...mediaTypes].includes(d.type))throw Error()
     const entry={id:++serial,type:d.type,name:d.name.slice(0,180),text:d.text,time:Date.now(),parent:folderKey(root)}
     if(d.type==='txt'&&Object.hasOwn(papers,d.sticky))entry.sticky=d.sticky
     if(d.type==='png'&&!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d.text))throw Error()
     if(d.type==='writer')entry.text=cleanDocument(d.text)
     if(d.type==='sheets'){
       const s=sheetData(d)
       if(!s.cells||typeof s.cells!=='object'||!Object.entries(s.cells).every(([k,v])=>reference(k)&&typeof v==='string')||![s.fill,s.bold].every(a=>Array.isArray(a)&&a.every(k=>typeof k==='string'&&reference(k))))throw Error()
       entry.text=JSON.stringify({cells:s.cells,bold:s.bold,fill:s.fill})
     }
     map.set(d.id,entry);items.push(entry)
   }
   for(const d of archive.items){
     const entry=map.get(d.id),parent=String(inFolder(d))
     if(validFolder(parent)&&!parent.startsWith('f')&&!parents.has(parent)){
       const dir={id:++serial,name:directory(parent),type:'folder',time:Date.now(),text:'',parent:folderKey(root)}
       parents.set(parent,dir);items.push(dir)
     }
     const dir=parents.get(parent)||(/^f\d+$/.test(parent)?map.get(Number(parent.slice(1))):null)
     if(dir?.type==='folder')entry.parent=folderKey(dir)
   }
   const links=new Map(items.map(d=>[folderKey(d),d.parent]))
   for(const d of items){
     let p=d.parent,count=0
     while(links.has(p)){if(count++>128)throw Error();p=links.get(p)}
   }
   for(const d of items.filter(binary)){
     const m=/^data:([\w+./-]*);base64,/.exec(d.text)
     if(!m||!(/^(application\/pdf|image\/|audio\/|video\/)/.test(m[1])||!m[1]))throw Error()
     const originalFile=new Blob([bytes(d.text.slice(m[0].length))],{type:m[1]})
     d.text=await putBlob(originalFile);d.size=originalFile.size
     inserted.push(d.text)
   }
   const original=docs
   docs=[...items,...docs]
   if(!persist()){docs=original;inserted.forEach(forgetBlob);return}
   changeFolder(folderKey(root));toast('Files imported into Documents')
 }catch{inserted.forEach(forgetBlob);toast('This archive could not be imported. Choose a Cove Files backup.')}
}
