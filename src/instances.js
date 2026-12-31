// Secondary windows have their own document, location or shell. File contents
// are shared. Only stable document IDs and folder keys go into sessionStorage.
function canRestoreExtra(id,state){
 const type=family(id)
 if(tabApp(id)||type==='terminal'||type==='files')return true
 const d=lookup(state.doc)
 return live(d)&&d.type===(type==='notes'?'txt':'writer')
}
function windowOptions(app){
 if(!multi.includes(app))return ''
 return row('newWindow:'+app,'New Window','⇧⌘N')+runningApps().filter(k=>family(k)===app).map(k=>{
   const state=extra.get(k)
   const label=state?.doc?lookup(state.doc)?.name:state?.folder?directory(state.folder):apps[k][0]
   return row('launch:'+k,esc(label||apps[k][0]),'Desktop '+(homeOf(k)+1))
 }).join('')+sep
}
actions.newWindow=(kind,_,docId)=>{
 const app=kind||family(active)
 if(!multi.includes(app))return toast('This app uses one window.')
 if(tabApp(app)){if(!win(app))return launch(app);return newTabWindow(app)}
 const target=lookup(docId)
 if(target&&target.type!=='folder'){
   if((app==='writer'&&writers.writer===target.id&&win('writer'))||(app==='notes'&&noteID===target.id&&win('notes')))return launch(app)
   for(const [key,state] of extra)if(state.doc===target.id)return launch(key)
 }
 if(!win(app)){
   if(app==='terminal'){
     const dir=extra.get(active)?.folder
     launch(app)
     if(dir==='home'||dir&&validFolder(dir))terminal.change(dir)
   }else if(app==='files')changeFolder(target?folderKey(target):extra.get(active)?.folder||locationKey)
   else if(target)actions.document(target.id)
   else if(app==='notes')actions.newnote()
   else actions.newOffice('writer')
   saveWindows()
   return
 }
 const id=ids.find(k=>k!==app&&family(k)===app&&!win(k))
 if(!id)return toast('Close one of the four '+apps[app][0]+' windows first.')
 const state={}
 if(app==='files'||app==='terminal'){
   const dir=target?folderKey(target):extra.get(active)?.folder||(active==='terminal'?terminal.folder():app==='terminal'?'docs':locationKey)
   state.folder=(app==='terminal'&&dir==='home'||validFolder(dir))?dir:'docs'
 }else state.doc=target?.id||addFile('Untitled'+(app==='writer'?' Document':''),'',app==='writer'?'writer':'txt').id
 extra.set(id,state)
 launch(id)
 if(state.doc&&!target)$('input',win(id))?.select()
}
actions.openExtra=id=>{
 const d=lookup(id)
 if(live(d))actions.newWindow(({txt:'notes',writer:'writer',folder:'files'})[d.type],null,d.id)
}
function buildExtra(id){
 const app=family(id),state=extra.get(id)
 if(tabApp(id))return builders[app](id)
 if(app==='terminal'||app==='files'){
   if(!(app==='terminal'&&state.folder==='home')&&!validFolder(state.folder))state.folder='docs'
   if(app==='terminal')win(id).shell=buildShell(content(id),id,state.folder)
   else folderWindow(id,state)
   return
 }
 const d=lookup(state.doc),writer=app==='writer'
 title(id,'')
 toolbar(id,(writer?'<input class="officeName" aria-label="Document name" maxlength="90">':'')+tool('extraReveal:'+id,'folder','Reveal in Files')+tool('newWindow:'+app,'new','New window')+tool('export:'+d.id,'share','Export')+tool('trash:'+d.id,'trash','Move to Trash'))
 if(writer)buildWriter(id,d)
 else{
   content(id).innerHTML='<div class="notePage"><time>'+esc(new Date(d.time).toLocaleString())+'</time><input class="noteName" aria-label="Note title" maxlength="90"><textarea aria-label="Note text" placeholder="Start writing…"></textarea></div>'
   const field=$('textarea',win(id))
   field.value=d.text
   field.oninput=()=>{d.text=field.value;changed(d,id);if(noteID===d.id&&win('notes'))drawNotes()}
 }
 const name=$('input',win(id))
 name.value=d.name
 name.oninput=()=>{d.name=unique(name.value.trim()||'Untitled',inFolder(d),d.id);changed(d,id)}
 name.onblur=()=>name.value=d.name
 name.onkeydown=e=>{if(e.key==='Enter')name.blur()}
}
actions.extraReveal=id=>revealFile(lookup(extra.get(id).doc))
function syncExtras(){
 for(const [id,state] of extra){
   if(!win(id))continue
   if(family(id)==='files'){win(id).refreshFolder();continue}
   if(!state.doc)continue
   const d=lookup(state.doc)
   if(!live(d)){closeApp(id);continue}
   const text=$('textarea',win(id)),name=$('input',win(id))
   if(text&&text.value!==d.text)text.value=d.text
   if(name!==document.activeElement&&name.value!==d.name)name.value=d.name
 }
}
function folderWindow(id,state){
 const root=win(id),c=content(id)
 const history=[]
 let chosen=null
 title(id,'')
 toolbar(id,tool('folderBack','left','Previous folder')+tool('folderUp','up','Enclosing folder')+'<b class="ell"></b><span class="spacer"></span>'+tool('folderAdd','plus','New folder')+tool('folderLayout','list','Switch view')+tool('folderShell','console','Open in Terminal')+tool('folderCode','code','Open in Code'))
 const bar=$('.tools',root)
 c.innerHTML='<aside></aside><div class="filesBody"><div class="filePath"></div><div class="grid"></div><div class="fileStatus"></div></div>'
 const grid=$('.grid',c)
 const go=(k,back=false)=>{
   if(!validFolder(k))return
   if(!back)history.push(state.folder)
   state.folder=k;chosen=null;grid.scrollTop=0;render();saveWindows()
 }
 const open=d=>d.type==='folder'?go(folderKey(d)):actions.document(d.id)
 function mark(){
   for(const b of $$('.item',grid)){
     const on=chosen?.id===+b.dataset.doc
     b.classList.toggle('picked',on);b.setAttribute('aria-pressed',on)
   }
   $('.fileStatus',c).innerHTML=grid.childElementCount+' items<span class="spacer"></span>'+(chosen?cmd('folderOpen','Open')+cmd('folderPreview','Quick Look')+cmd('folderMore','More…'):'')
 }
 function render(){
   if(!validFolder(state.folder))state.folder='docs'
   const k=state.folder
   const docsHere=docs.filter(d=>live(d)&&inFolder(d)===k).sort(compareFiles)
   if(!docsHere.includes(chosen))chosen=null
   $('b',bar).textContent=directory(k)
   $('[data-do=folderBack]',bar).disabled=!history.length
   $('[data-do=folderUp]',bar).disabled=parentKey(k)==='home'
   $('aside',c).innerHTML='<small>Favorites</small>'+['desktop','docs','downloads','pictures',...folderStars().filter(validFolder)].map(key=>cmd('goFolder:'+key,sym('folder')+esc(directory(key)),'class="ell '+(key===k?'chosen':'')+'"')).join('')
   for(const button of $$('aside button',c))bindDrop(button,button.dataset.do.split(':')[1])
   $('.filePath',c).innerHTML=folderPath(k).map(key=>cmd('goFolder:'+key,esc(directory(key)))).join(sym('right'))+'<span class="spacer"></span>'+(fileClipboard?cmd('pasteFiles:'+k,'Paste'):'')
   grid.classList.toggle('listing',!!state.list)
   grid.innerHTML=docsHere.map(d=>'<button class="item" draggable="true" data-doc="'+d.id+'" title="'+esc(d.name)+'">'+art(fileIcon(d))+'<span>'+esc(d.name)+'</span><small>'+esc(labelFor(d))+'</small></button>').join('')
   bindDrop(grid,k)
   for(const el of $$('.item',grid)){
     const d=lookup(el.dataset.doc)
     if(d.type==='folder')bindDrop(el,folderKey(d))
     el.ondragstart=e=>e.dataTransfer.setData('text/x-cove',d.id)
     el.onclick=()=>{chosen=d;mark();if(matchMedia('(pointer:coarse)').matches)open(d)}
     el.ondblclick=()=>open(d)
     el.onkeydown=e=>{
       if(e.key===' '){e.preventDefault();previewFile(d,docsHere)}
       if(e.key==='Enter'){e.preventDefault();open(d)}
     }
     el.oncontextmenu=e=>{e.preventDefault();chosen=d;mark();menuFor(d,e.clientX,e.clientY)}
   }
   mark();wireFileKeys(id,k)
 }
 root.addEventListener('click',e=>{
   const el=e.target.closest('button[data-do]')
   if(!el)return
   const [op,k]=el.dataset.do.split(':')
   const local={
     goFolder:()=>go(k),folderBack:()=>go(history.pop(),true),folderUp:()=>go(parentKey(state.folder)),
     folderAdd:()=>ask('New folder','Untitled',name=>addFile(name,'','folder',state.folder)),
     folderLayout:()=>{state.list=!state.list;render();saveWindows()},
     folderShell:()=>actions.shellHere(state.folder),folderCode:()=>openCode(null,state.folder),
     folderOpen:()=>open(chosen),folderPreview:()=>previewFile(chosen,$$('.item',grid).map(b=>lookup(b.dataset.doc))),
     folderMore:()=>menuFor(chosen,e.clientX,e.clientY)
   }
   if(Object.hasOwn(local,op)){e.stopPropagation();local[op]()}
 })
 root.chooseItem=d=>{chosen=d;mark()}
 root.selection=()=>chosen
 root.refreshFolder=render
 render()
}
