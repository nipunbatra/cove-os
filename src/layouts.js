// A layout is an arrangement for one desktop. Never persist page contents,
// command lines, running processes or remote addresses in layout records.
const savedLayouts=()=>preferences.layouts||[]
function captureLayout(name){
 const windows=workspaceApps().reverse().map(id=>{
   const state=extra.get(id)
   const folder=state?.folder||(id==='files'?locationKey:id==='terminal'?terminal.folder():undefined)
   const doc=state?.doc||(id==='notes'?noteID:writers[id])
   const editor=family(id)==='code'?(state?state.editor:preferences.editor):null
   const start=editor?Math.max(0,editor.tabs.indexOf(editor.active)-39):0
   return {id,folder,doc,editor:editor&&{...editor,tabs:editor.tabs.slice(start,start+40)},frame:[...frame(id)].slice(2,11),above:floating.has(id)}
 })
 return {name,width:sw,height:sh,split:ratio(),windows}
}
function storeLayouts(list){
 const old=preferences.layouts
 preferences.layouts=list
 if(persist())return true
 preferences.layouts=old
 return false
}
actions.saveLayout=()=>{
 if(!workspaceApps().length)return toast('Open a window to save a layout.')
 if(savedLayouts().length>=12)return toast('Remove a layout first. You can save up to twelve.')
 ask('Save Window Layout','Desktop '+(current+1),name=>{
   if(storeLayouts([captureLayout(name),...savedLayouts()]))toast('Saved '+name)
 })
}
actions.renameLayout=k=>ask('Rename Layout',savedLayouts()[k].name,name=>{
 if(storeLayouts(savedLayouts().map((l,i)=>i===+k?{...l,name}:l)))actions.layoutLibrary()
})
actions.forgetLayout=k=>{
 const l=savedLayouts()[k]
 dialogBox('<h2>Remove “'+esc(l.name)+'”?</h2><p>Your windows and documents will stay open.</p><div class="actions">'+cmd('layoutLibrary','Cancel','class="btn"')+cmd('confirmForget:'+k,'Remove','class="btn primary"')+'</div>')
}
actions.confirmForget=k=>{
 if(storeLayouts(savedLayouts().filter((_,i)=>i!==+k)))actions.layoutLibrary()
}
actions.layoutLibrary=()=>{
 const cards=savedLayouts().map((l,i)=>{
   const items=l.windows.map(({id,frame:[x,y,w,h]})=>'<span style="left:'+100*x/l.width+'%;top:'+100*y/l.height+'%;width:'+100*w/l.width+'%;height:'+100*h/l.height+'%">'+art(id)+'</span>').join('')
   const appsHere=l.windows.map(w=>apps[w.id][0]).join(', ')
   return '<section>'+cmd('useLayout:'+i,'<div class="miniDesk">'+items+'</div><strong class="ell">'+esc(l.name)+'</strong><small class="ell">'+appsHere+'</small>','title="'+esc(l.name)+'"')+'<div>'+tool('renameLayout:'+i,'edit','Rename '+l.name)+tool('forgetLayout:'+i,'trash','Remove '+l.name)+'</div></section>'
 }).join('')
 dialogBox('<header><h2>Window Layouts</h2><span class="spacer"></span>'+cmd('saveLayout','Save Current…','class="btn primary" '+(workspaceApps().length?'':'disabled'))+tool('quitDialog','close','Close layouts')+'</header>'+
   (cards?'<div class="layoutCards">'+cards+'</div>':'<p>Arrange your windows and save the layout to use it again.</p>')+
   '<p>Choose a layout to reopen its windows here. Other windows stay open. Windows on other desktops stay there.</p>','layoutLibrary')
 for(const tile of $$('.miniDesk',dialog))tile.style.backgroundImage=wallURL(current)
}
function reopenWindow(item){
 const {id,folder,doc,editor}=item,app=family(id),d=lookup(doc)
 if(!installed(app)||elsewhere(id))return false
 if(doc&&win(id)&&id!==app&&extra.get(id)?.doc!==doc)return false
 if(doc){
   if(!live(d))return false
   const inUse=[...extra].some(([key,state])=>key!==id&&state.doc===doc)
   if(inUse||id!==app&&win(app)&&(app==='notes'?noteID:writers[app])===doc)return false
 }
 if(!win(id)){
   if(id!==app){
     const state=tabApp(app)?{fresh:true,editor}:{folder,doc}
     if(!canRestoreExtra(id,state))return false
     extra.set(id,state)
   }else if(id==='notes'&&doc)noteID=doc
   else if(writers[id]!==undefined&&doc)writers[id]=doc
   else if(id==='code'&&editor)preferences.editor=editor
 }
 launch(id)
 if(app==='files'&&folder){
   if(id==='files')changeFolder(folder)
   else if(validFolder(folder)){extra.get(id).folder=folder;win(id).refreshFolder()}
 }
 if(app==='terminal'&&(folder==='home'||folder&&validFolder(folder)))win(id).shell.change(folder)
 if(doc&&id===app){
   if(app==='notes'&&noteID!==doc){noteID=doc;drawNotes()}
   if(['writer','sheets'].includes(app)&&writers[app]!==doc)openOffice(doc)
 }else if(doc&&extra.get(id)?.doc!==doc)return false
 return true
}
actions.useLayout=k=>{
 const layout=savedLayouts()[k]
 if(!layout)return
 dialog.close();endOverview()
 let skipped=0
 const applied=[]
 for(const item of layout.windows){
   if(reopenWindow(item))applied.push(item)
   else skipped++
 }
 geometry()
 for(const item of applied){
   const {id,frame:saved,above}=item
   frame(id).set(saved,2)
   core.scale_layout(ptr+ids.indexOf(id)*48,12,layout.width,layout.height,sw,sh)
   if(above)floating.add(id);else floating.delete(id)
 }
 if(applied.length)preferences.ratios[current]=layout.split
 send('files',7);persist();saveWindows()
 toast(skipped?'Skipped '+skipped+' unavailable or busy window(s)':'Opened '+layout.name)
}
