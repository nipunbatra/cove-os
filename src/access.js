// Keyboard entry points remain usable even when the host reserves a shortcut.
const focusable='button:enabled,input:enabled,textarea:enabled,select:enabled,[contenteditable=true],a[href],[tabindex="0"]'
const visibleButtons=el=>$$(focusable,el).filter(b=>b.getClientRects().length&&!b.closest('[inert]'))
function focusFiles(id=active){
 if(family(id)!=='files'||!win(id))return
 const body=content(id)
 const target=$('.item.picked',body)||$('.item',body)||$('.grid',body)
 if(!target)return
 const d=lookup(target.dataset.doc)
 if(d&&!target.classList.contains('picked')){
   if(id==='files')chooseFiles(target,d)
   else win(id).chooseItem(d)
 }
 target.focus()
}
function wireFileKeys(id,k){
 const root=win(id),grid=$('.grid',root),where=directory(k)
 renderColumns(root)
 root.setAttribute('aria-label',apps[id][0]+' — '+where)
 grid.tabIndex=-1
 grid.setAttribute('role','group')
 grid.setAttribute('aria-label',where+' items')
 $('aside',root).setAttribute('aria-label','Locations')
 for(const b of $$('.item',grid)){
   const d=lookup(b.dataset.doc)
   b.setAttribute('aria-label',b.title+(d?', '+labelFor(d):''))
   b.setAttribute('aria-pressed',b.classList.contains('picked'))
   b.setAttribute('aria-keyshortcuts','Enter Space F2 Shift+F10')
 }
 for(const b of $$('aside button',root)){
   if(b.classList.contains('chosen'))b.setAttribute('aria-current','location')
 }
}
actions.keyGuide=()=>{
 const bindings=[
 ['Focus files or next desktop area','F6'],['Focus the menu bar','F10'],['Move between items','Arrow keys'],['Select a range in Files','Shift + arrows'],
 ['Open selection','Return'],['Quick Look','Space'],['Rename file','F2'],['Actions for a file','Shift + F10'],['Previous folder','Alt + ↑'],
 ['Get Info','⌘ / Ctrl + I'],['Search','⌘ / Ctrl + K'],['Window layouts','⇧ + ⌘ / Ctrl + L'],['Mission Control','⌘ / Ctrl + E'],['New window','⇧ + ⌘ / Ctrl + N'],['Switch apps','Ctrl + backtick']
 ]
 dialogBox('<h2>Keyboard Shortcuts</h2>'+bindings.map(([label,key])=>'<div>'+label+'<kbd>'+key+'</kbd></div>').join('')+'<p>Some browsers reserve shortcuts. The menu bar offers the same commands.</p><footer>'+cmd('quitDialog','Done','class="btn primary"')+'</footer>','keyGuide')
}
const activeMenu=()=>$('#menubar button.selected')
function keyboardMenu(button){
 if(!button)return
 if(!button.classList.contains('selected'))button.click()
 visibleButtons(pop)[0]?.focus()
}
function renameKey(d,id){
 actions.rename(d.id)
 // A delayed close event can otherwise steal focus from a newly opened menu.
 const form=$('form',dialog)
 form.addEventListener('submit',()=>{if(!dialog.open&&active===id)focusFiles(id)},{once:true})
}
document.addEventListener('keydown',e=>{
 if(dialog.open||!overview.hidden||e.isComposing)return
 const key=e.key,target=e.target,cmdKey=e.ctrlKey||e.metaKey
 const handled=()=>{e.preventDefault();e.stopPropagation()}
 if(key==='F10'&&!e.shiftKey){
   handled();hidePop();$('#menubar button').focus();return
 }
 if(key==='F6'){
   handled();hidePop()
   if(target.closest('#dock'))$('#menubar button').focus()
   else if(target.closest('.window')&&!target.closest('.grid')&&family(active)==='files')focusFiles()
   else if(target.closest('.window'))$('button',dock)?.focus()
   else if(family(active)==='files')focusFiles()
   else if(win(active))visibleButtons(win(active))[0]?.focus()
   else $('button',dock)?.focus()
   return
 }
 if(cmdKey&&e.shiftKey&&key.toLowerCase()==='l'){
   handled();hidePop();actions.layoutLibrary();return
 }
 const menu=target.closest('#menubar,#dock'),inPop=target.closest('#pop')
 if(inPop&&key==='Escape'){
   handled();const b=activeMenu();hidePop()
   if(b)b.focus()
   else focusFiles()
   return
 }
 if(inPop&&['ArrowDown','ArrowUp','Home','End'].includes(key)&&!target.matches('input')){
   handled()
   const list=visibleButtons(pop),i=list.indexOf(target)
   list[key==='Home'?0:key==='End'?list.length-1:(i+(key==='ArrowDown'?1:-1)+list.length)%list.length]?.focus()
   return
 }
 if((menu||inPop&&activeMenu())&&['ArrowLeft','ArrowRight'].includes(key)){
   handled()
   const list=visibleButtons(menu||$('#menubar')),i=list.indexOf(inPop?activeMenu():target)
   const next=list[(i+(key==='ArrowRight'?1:-1)+list.length)%list.length]
   hidePop();next.focus()
   if(inPop&&next.dataset.do.startsWith('menu:'))keyboardMenu(next)
   return
 }
 if(menu?.id==='menubar'&&target.dataset.do?.startsWith('menu:')&&['Enter','ArrowDown',' '].includes(key)){
   handled();keyboardMenu(target);return
 }
 if(menu&&key==='Escape'){handled();hidePop();focusFiles();return}
 const item=target.closest('.item'),root=target.closest('.window')
 if(root?.dataset.family!=='files'||target.matches('input'))return
 const id=root.dataset.app
 if(key==='ArrowUp'&&(e.altKey||e.metaKey)&&!e.ctrlKey){
   handled()
   if(id==='files')changeFolder(validFolder(locationKey)?parentKey(locationKey):'home')
   else $('[data-do=folderUp]',root).click()
   focusFiles(id);return
 }
 if(!item)return
 const d=lookup(item.dataset.doc)
 if(key==='F2'&&live(d)){handled();renameKey(d,id);return}
 if((key==='ContextMenu'||key==='F10'&&e.shiftKey)&&d){
   handled()
   const rect=item.getBoundingClientRect()
   item.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:rect.left,clientY:rect.bottom}))
   visibleButtons(pop)[0]?.focus()
   return
 }
 if(key==='ArrowDown'&&e.metaKey){handled();item.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));return}
 if(cmdKey||e.altKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(key))return
 handled()
 const list=$$('.item',root),index=list.indexOf(item),y=item.offsetTop
 let n=index
 if(key==='Home')n=0
 else if(key==='End')n=list.length-1
 else if(key==='ArrowLeft'||key==='ArrowRight')n+=key==='ArrowLeft'?-1:1
 else{
   const direction=key==='ArrowUp'?-1:1
   const candidates=list.filter(b=>(b.offsetTop-y)*direction>0)
   const row=candidates[direction>0?0:candidates.length-1]?.offsetTop
   const next=candidates.filter(b=>b.offsetTop===row).sort((a,b)=>Math.abs(a.offsetLeft-item.offsetLeft)-Math.abs(b.offsetLeft-item.offsetLeft))[0]
   if(next)n=list.indexOf(next)
 }
 const next=list[n]
 if(!next)return
 if(id==='files')chooseFiles(next,lookup(next.dataset.doc),e)
 else root.chooseItem(lookup(next.dataset.doc))
 next.focus();next.scrollIntoView({block:'nearest'})
},true)
document.addEventListener('focusin',e=>{
 if(resuming||dialog.open||!overview.hidden)return
 const node=e.target.closest('.window')
 if(node&&!node.hidden&&node.dataset.app!==active&&e.target.matches(':focus-visible'))send(node.dataset.app,0)
})
document.addEventListener('keyup',e=>{
 if(e.key==='Enter'&&!dialog.open&&overview.hidden&&family(active)==='files'&&document.activeElement===document.body)focusFiles()
})
