// Finder selections and clipboard contain live document IDs. Folder trees are
// copied as a unit, with new IDs and links to the existing immutable media.
const picked=new Set()
let anchorFile,fileClipboard,fileQuery='',finding=false
const selectedDocs=()=>[...picked].map(lookup).filter(Boolean)
const sortKeys={time:'Date modified',name:'Name',type:'Kind',size:'Size'}
const fileBytes=d=>d.type==='folder'?0:binary(d)?d.size||0:new Blob([d.text]).size
const formatSize=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':n>=1024?(n/1024).toFixed(1)+' KB':n+' B'
const folderStars=()=>preferences.starred||[]
function compareFiles(a,b){
 const by=preferences.sortFiles||'time'
 const order=by==='time'?b.time-a.time:by==='type'?labelFor(a).localeCompare(labelFor(b)):by==='size'?fileBytes(b)-fileBytes(a):0
 return (preferences.reverseSort?-1:1)*(order||a.name.localeCompare(b.name,undefined,{numeric:true}))
}
function filePath(k){
 const search=finding?'<input id="filterFiles" type="search" autocomplete="off" placeholder="Filter by name" aria-label="Filter by name" value="'+esc(fileQuery)+'">':''
 const trail=validFolder(k)?['home',...folderPath(k)]:['home',...(k==='home'?[]:[k])]
 return '<div class="filePath">'+(finding?search:trail.map(t=>cmd('dir:'+t,esc(directory(t)),'class="ell"')).join(sym('right')))+
   '<span class="spacer"></span>'+(fileClipboard&&validFolder(k)?cmd('pasteFiles','Paste'):'')+
   (validFolder(k)?tool('shellHere:'+k,'console','Open in Terminal')+tool('codeHere:'+k,'code','Open folder in Code'):'')+'</div>'
}
function favoriteFolders(){
 const favorites=folderStars().filter(validFolder)
 return favorites.length?'<small class="favoritesLabel">Pinned</small>'+favorites.map(k=>cmd('dir:'+k,sym('folder')+'<span class="ell">'+esc(directory(k))+'</span>','data-dir="'+k+'" class="'+(locationKey===k?'chosen':'')+'"')).join(''):''
}
function wirePath(){
 const filter=$('#filterFiles')
 if(!filter)return
 filter.oninput=()=>{
   const pos=filter.selectionStart
   fileQuery=filter.value;picked.clear();selected=null;drawFiles()
   const next=$('#filterFiles')
   next.focus();next.setSelectionRange(pos,pos)
 }
 filter.onkeydown=e=>{if(e.key==='Escape')actions.filterFiles()}
}
actions.filterFiles=()=>{
 finding=!finding;fileQuery='';drawFiles()
 $('#filterFiles')?.focus()
}
actions.sortMenu=(_,b)=>popup(b,Object.entries(sortKeys).map(([k,label])=>row('sortFiles:'+k,((preferences.sortFiles||'time')===k?'✓  ':'')+label)).join('')+sep+row('allFiles','Select All','⌘A')+(validFolder(locationKey)?row('codeHere:'+locationKey,'Open Folder in Code')+row('shellHere:'+locationKey,'Open in Terminal'):''))
actions.sortFiles=k=>{preferences.sortFiles=k;preferences.reverseSort=false;persist();drawFiles()}
actions.orderBy=k=>{
 const id=active
 preferences.reverseSort=(id==='files'&&locationKey==='apps'||(preferences.sortFiles||'time')===k)&&!preferences.reverseSort
 preferences.sortFiles=k;persist();drawFiles()
 queueMicrotask(()=>$('[data-do="orderBy:'+k+'"]',win(id))?.focus({preventScroll:true}))
}
function renderColumns(root){
 const grid=$('.grid',root)
 $('.columns',root)?.remove()
 if(!grid.classList.contains('listing'))return
 const sorted=root.id==='win-files'&&locationKey==='apps'?'name':preferences.sortFiles||'time'
 const columns=['name','time','size','type']
 const up=(sorted==='name'||sorted==='type')!==!!preferences.reverseSort
 grid.insertAdjacentHTML('beforebegin','<div class="columns">'+columns.map(key=>{
   const on=key===sorted,dir=up?'ascending':'descending'
   if(root.id==='win-files'&&locationKey==='apps'&&key!=='name')return '<button disabled>'+sortKeys[key]+'</button>'
   return cmd('orderBy:'+key,sortKeys[key]+(on?sym(up?'up':'down'):''),'aria-label="Sort by '+sortKeys[key]+(on?', '+dir:'')+'"')
 }).join('')+'</div>')
 for(const b of $$('.item',grid)){
   const d=lookup(b.dataset.doc)
   const date=d?new Date(d.time).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'—'
   const kind=d?labelFor(d):$('small',b).textContent
   $('small',b).outerHTML='<small>'+esc(date)+'</small><small>'+(d&&d.type!=='folder'?formatSize(fileBytes(d)):'—')+'</small><small>'+esc(kind)+'</small>'
 }
}
actions.starFolder=k=>{
 preferences.starred=folderStars().includes(k)?folderStars().filter(x=>x!==k):[...folderStars(),k]
 persist();drawFiles()
}
const fileTiles=()=>$$('#win-files .filesBody .item[data-doc]').filter(el=>el.dataset.doc)
function markFiles(){
 const set=selectedDocs()
 selected=set.at(-1)||null
 for(const el of $$('#win-files .filesBody .item')){
   const on=picked.has(+el.dataset.doc)
   el.classList.toggle('picked',on)
   el.setAttribute('aria-pressed',on)
 }
 if(!set.length)return
 const d=selected,id=d.id
 const extra=sourceDoc(d)||d.type==='folder'?cmd('editCode:'+id,'Code'):''
 const single=d.deleted?cmd('restore:'+id,'Restore'):cmd('document:'+id,'Open')+extra+cmd('rename:'+id,'Rename')+cmd('options:'+id,'More…')+cmd('trash:'+id,'Trash')
 $('#fileButtons').innerHTML=set.length===1?single:'<b>'+set.length+' selected</b>'+(d.deleted?cmd('batch:restore','Restore'):cmd('batch:copy','Copy')+cmd('batch:cut','Cut')+cmd('batch:trash','Trash'))
}
function chooseFiles(el,d,e={}){
 const toggle=e.ctrlKey||e.metaKey
 const list=fileTiles().map(el=>+el.dataset.doc)
 const first=list.indexOf(anchorFile),last=list.indexOf(d?.id),had=picked.has(d?.id)
 if(!toggle)picked.clear()
 if(!d){picked.clear();anchorFile=null}
 else if(e.shiftKey&&first!==-1){
   for(const id of list.slice(Math.min(first,last),Math.max(first,last)+1))picked.add(id)
 }else{
   if(toggle&&had)picked.delete(d.id)
   else picked.add(d.id)
   anchorFile=d.id
 }
 markFiles()
 if(!picked.size){
   el.classList.toggle('picked',!d)
   $('#fileButtons').innerHTML=d?'':cmd(el.dataset.open,'Open')
 }
}
function revealFile(d){
 changeFolder(inFolder(d))
 const el=fileTiles().find(b=>Number(b.dataset.doc)===d.id)
 if(el){chooseFiles(el,d);el.scrollIntoView({block:'nearest'})}
}
actions.allFiles=()=>{
 picked.clear();for(const el of fileTiles())picked.add(Number(el.dataset.doc))
 markFiles()
}
function multiMenu(){
 const count=picked.size
 if(locationKey==='trash')return row('batch:restore','Restore '+count+' Items')
 return row('batch:copy','Copy '+count+' Items','⌘C')+row('batch:cut','Cut '+count+' Items','⌘X')+row('batch:trash','Move to Trash')
}
function selectRoots(items){
 const branches=new Set(items.filter(d=>d.type==='folder').map(folderKey))
 return items.filter(d=>!folderPath(inFolder(d)).some(k=>branches.has(k)))
}
function transfer(items,key,cut){
 const roots=selectRoots(items.filter(live))
 if(!roots.length||!validFolder(key))return toast('Choose a folder and live files.')
 if(roots.some(d=>d.type==='folder'&&containsFolder(d,key)))return toast('Choose a folder outside the selection.')
 const recent=Date.now(),dest=[],original=docs.slice(),old=roots.map(d=>({...d}))
 if(cut){
   for(const d of roots){
     d.name=unique(d.name,key,d.id);d.parent=key;d.time=recent;dest.push(d)
   }
 }else{
   const queue=roots.map(d=>[d,key,true])
   for(let i=0;i<queue.length;i++){
     const [d,parent,top]=queue[i]
     const copy={...d,parent,id:++serial,time:recent,name:unique(d.name,parent)}
     docs.unshift(copy)
     if(top)dest.push(copy)
     if(d.type==='folder')for(const sub of original)if(live(sub)&&inFolder(sub)===folderKey(d))queue.push([sub,folderKey(copy),false])
   }
 }
 if(!persist()){
   docs=original
   if(cut)roots.forEach((d,i)=>Object.assign(d,old[i]))
   return false
 }
 picked.clear();selected=null
 if(locationKey===key)for(const d of dest)picked.add(d.id)
 drawFiles()
 return true
}
actions.batch=(op,_,id)=>{
 const items=id?[lookup(id)]:selectedDocs()
 if(!items.length)return
 if(['copy','cut'].includes(op)){
   fileClipboard={cut:op==='cut',ids:items.filter(live).map(d=>d.id)}
   toast(items.length+' selected. Open a folder to paste.');drawFiles();return
 }
 if(op==='trash'&&items.some(d=>d.type==='folder'&&docs.some(x=>live(x)&&inFolder(x)===folderKey(d))))return toast('Move the contents out of nonempty folders first.')
 for(const d of items)if(d)actions[op](d.id)
 picked.clear();drawFiles()
}
actions.pasteFiles=k=>{
 if(!fileClipboard)return toast('Copy or cut files in Cove first.')
 const target=k||locationKey
 if(transfer(fileClipboard.ids.map(lookup),target,fileClipboard.cut)&&fileClipboard.cut){fileClipboard=null;drawFiles()}
}
actions.fileInfo=id=>{
 const d=lookup(id)
 const size=d.type==='folder'?docs.filter(x=>live(x)&&inFolder(x)===folderKey(d)).length+' items':binary(d)&&!d.size?'Imported media':formatSize(fileBytes(d))
 const path=folderPath(inFolder(d)).map(directory).join(' / ')
 dialogBox('<div class="fileInfo">'+art(fileIcon(d))+'<h2>'+esc(d.name)+'</h2><p>'+labelFor(d)+' · '+size+'</p><p>'+esc(path)+'</p><p>Modified '+esc(new Date(d.time).toLocaleString())+'</p></div><div class="actions">'+cmd('quitDialog','Done','class="btn primary"')+'</div>')
}
function fileTools(d){
 const key=d.type==='folder'?folderKey(d):inFolder(d)
 return ((['folder','writer'].includes(d.type)||d.type==='txt'&&codeMode(d)==null)?row('openExtra:'+d.id,'Open in New Window'):'')+(sourceDoc(d)||d.type==='folder'?row('editCode:'+d.id,'Open in Code'):'')+row('shellHere:'+key,'Open in Terminal')+
   (d.type==='folder'?row('starFolder:'+key,folderStars().includes(key)?'Remove from Sidebar':'Pin to Sidebar'):'')+row('fileInfo:'+d.id,'Get Info')+(versionable(d)?row('versions:'+d.id,'Browse Versions…'):'')+sep+
   row('batch:copy:'+d.id,'Copy','⌘C')+row('batch:cut:'+d.id,'Cut','⌘X')+(fileClipboard&&d.type==='folder'?row('pasteFiles:'+key,'Paste Here'):'')
}
// Consult the active folder even when a redraw has removed the focused row.
function fileSelection(){
 if(family(active)!=='files')return null
 return active==='files'?selected:win(active)?.selection?.()
}
function fileCommand(k){
 const item=fileSelection()
 if(k==='i')return item?'fileInfo:'+item.id:null
 if(k==='v')return 'pasteFiles'+(active==='files'?'':':'+extra.get(active).folder)
 if(k==='a')return active==='files'?'allFiles':null
 if(!['c','x'].includes(k)||!item)return null
 return (k==='c'?'batch:copy':'batch:cut')+(active==='files'?'':':'+item.id)
}
document.addEventListener('keydown',e=>{
 if(family(active)!=='files'||!overview.hidden||dialog.open||e.target.closest('input,textarea,[contenteditable]')||!(e.metaKey||e.ctrlKey))return
 const op=fileCommand(e.key.toLowerCase())
 if(op){e.preventDefault();dispatch(op)}
})
