const sep='<hr>'
const row=(action,label,key='')=>cmd(action,label+(key?'<small>'+esc(key)+'</small>':''),'class="row"')
function buildMenu(){
 $('#menubar').innerHTML=cmd('menu:main','<svg class="brand" viewBox="0 0 28 28"><circle cx="10" cy="8" r="4" fill="currentColor"/><path d="M2 10Q13 20 26 6V12Q14 25 2 15ZM2 18Q15 28 26 15V20Q13 30 2 23Z" fill="currentColor"/></svg>','aria-label="Cove menu"')+
 cmd('menu:app','Files','id="appname"')+['File','Edit','View','Window','Help'].map(n=>cmd('menu:'+n,n)).join('')+
 '<div class="spacer"></div>'+cmd('overview',sym('grid'),'aria-label="All windows" title="All windows  ⌘E" class="optional statusicon"')+cmd('show',sym('windows'),'aria-label="Show desktop" title="Show desktop" class="optional statusicon"')+
 cmd('spot',sym('search'),'aria-label="Search" class="statusicon" title="Search  ⌘K"')+
 cmd('panel:settings',sym('toggle'),'aria-label="Control Center" class="statusicon" title="Control Center"')+cmd('panel:calendar','','id="clock"')
 const clock=()=>$('#clock').textContent=new Date().toLocaleString('en-US',innerWidth<650?{hour:'numeric',minute:'2-digit'}:{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).replaceAll(',','').replace(' at ','  ')
 clock();setInterval(clock,10000)
}
function hidePop(){
 pop.hidden=true;pop.replaceChildren()
 $$('#menubar .selected').forEach(el=>el.classList.remove('selected'))
}
function popupAt(x,y,html){
 pop.innerHTML=html;pop.hidden=false
 pop.style.left=Math.max(4,Math.min(x,innerWidth-pop.offsetWidth-5))+'px'
 pop.style.top=Math.max(3,Math.min(y,innerHeight-pop.offsetHeight-5))+'px'
}
function popup(el,html){
 const opened=el.classList.contains('selected')
 hidePop();if(opened)return
 el.classList.add('selected')
 const r=el.getBoundingClientRect()
 popupAt(r.x,r.bottom+4,html)
}
function dialogBox(html,cls=''){
 dialog.className=cls;dialog.innerHTML=html
 if(!dialog.open)dialog.showModal()
}
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
function ask(title,value,fn){
 dialogBox('<form><h2>'+esc(title)+'</h2><input class="entry" required maxlength="90" value="'+esc(value)+'"><div class="actions">'+cmd('quitDialog','Cancel','type="button" class="btn"')+'<button class="btn primary">Save</button></div></form>')
 const input=$('input',dialog);input.select()
 $('form',dialog).onsubmit=e=>{e.preventDefault();if(input.value.trim()){dialog.close();fn(input.value.trim())}}
}
actions.full=async()=>{
 if(native)return native.postMessage({full:true})
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('Use your browser’s full screen command.')}
}
actions.about=()=>dialogBox('<div class="about">'+art('cove')+'<h2>Cove</h2>Desktop simulator 1.0<p>Blood handles the windows, math, word counts and Finch layout. The apps share a local desktop. Drag a window to an edge to tile it. Select a file and press Space to preview it. Use Files to open, import or export a document.</p><p>Use ⌘K for search, ⌘E for all windows and ⌘M to minimize. In Finch, use the angle brackets to edit HTML and CSS. Sketch saves a copy to Pictures with the folder button.</p><p>Files live in this app’s local storage. Export anything you want to keep separately. Use File → Export All Files to move documents between devices. Terminal works within Cove. Python runs locally in WebAssembly.</p>'+cmd('quitDialog','Done','class="btn primary"')+'</div>')
actions.menu=(k,el)=>{
 let name=apps[active]?.[0]||'Files'
 const menus={
 main:row('about','About Cove')+sep+row('launch:settings','System Settings…')+row('dir:apps','Applications')+row('launchpad','Launchpad')+row('sleep','Sleep')+sep+row('show','Show or restore desktop')+row('spot','Search','⌘K'),
 app:row('about','About Cove')+row('launch:settings','Settings…')+sep+(active?row('mini','Minimize '+name,'⌘M')+row('close','Close '+name):row('launch:files','Open Files')),
 File:row('newFile','New','⌘N')+row('newOffice:writer','New Document')+row('newOffice:sheets','New Spreadsheet')+row('newnote','New Note')+row('folder','New Folder…')+row('import','Import File…')+row('dir:docs','Documents')+row('exportActive','Save or Export','⌘S')+sep+row('backup','Export All Files…')+sep+row('dir:trash','Open Trash')+row('emptyTrash','Empty Trash…'),
 Edit:row('spot','Search Files and Apps','⌘K')+row('noteList','Open Note…')+row('newnote','New Note')+(selected&&!selected.deleted?sep+row('rename:'+selected.id,'Rename '+esc(selected.name))+row('trash:'+selected.id,'Move to Trash'):''),
 View:row('full',document.fullscreenElement?'Exit Full Screen':'Toggle Full Screen')+row('show','Show or Restore Desktop')+row('night',preferences.night?'Light Appearance':'Dark Appearance')+row('launch:settings','Change Wallpaper…'),
 Window:row('overview','All Windows','⌘E')+sep+(active?row('mini','Minimize','⌘M')+row('zoom','Zoom')+row('tile:0','Tile Left')+row('tile:1','Tile Right')+sep:'')+ids.filter(i=>win(i)).map(i=>row('launch:'+i,(active===i?'✓  ':'')+apps[i][0])).join('')+row('dir:apps','All Applications…'),
 Help:row('about','Using Cove')+row('launch:finch','Explore the Blood browser')+row('launch:python','Python Lab')+row('changes','What’s New')
 }
 popup(el,menus[k])
}
actions.spot=()=>{
 dialogBox('<div class="flex">'+sym('search')+'<input aria-label="Search" placeholder="Search apps and documents" spellcheck="false"></div><div id="hits"></div>','spot')
 const input=$('input',dialog)
 let results=[],index=0
 function render(){
   results=[...ids.map(id=>[apps[id][0],id,'launch:'+id,'Application']),...docs.filter(d=>!d.deleted).map(d=>[d.name,fileIcon(d),'document:'+d.id,'Document'])].filter(d=>d[0].toLowerCase().includes(input.value.toLowerCase())).slice(0,12)
   $('#hits').innerHTML=sep+(results.map(([name,id,k,label],i)=>'<button class="row '+(index===i?'current':'')+'" data-spot="'+i+'">'+art(id)+'<span class="ell">'+esc(name)+'</span><small>'+label+'</small></button>').join('')||'<p>No matches</p>')
   $('#hits .current')?.scrollIntoView({block:'nearest'})
 }
 function open(i){if(!results[i])return;dialog.close();dispatch(results[i][2])}
 $('#hits').onclick=e=>{const b=e.target.closest('[data-spot]');if(b)open(+b.dataset.spot)}
 input.oninput=()=>{index=0;render()}
 input.onkeydown=e=>{if(e.key==='Enter')open(index);if(e.key.startsWith('Arrow')&&results.length){index=(index+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;render()}}
 render();input.focus()
}
function settingsHTML(short=false){
 return '<section class="prefs stay"><strong>Appearance</strong><div class="flex">'+cmd('night:light','Light','class="btn '+(preferences.night?'':'primary')+'"')+cmd('night:dark',sym('moon')+'Dark','class="btn '+(preferences.night?'primary':'')+'"')+'</div><strong>Wallpaper</strong><div class="walls">'+[0,72,170,275].map((n,i)=>cmd('tint:'+n,'','class="wall '+(preferences.tint===n?'sel':'')+'" style="filter:hue-rotate('+n+'deg)" title="'+['Sunset','Iris','Citrus','Lagoon'][i]+'"')).join('')+'</div><label>Brightness<input aria-label="Brightness" data-p="brightness" type="range" min=".5" max="1.2" step=".05" value="'+preferences.brightness+'"></label><label>Dock size<input aria-label="Dock size" data-p="size" type="range" min="32" max="72" value="'+preferences.size+'"></label>'+(short?'':'<label>Desktop widgets<input id="toggleWidgets" type="checkbox" '+(preferences.widgets?'checked':'')+'></label>')+'</section>'
}
builders.settings=()=>{content('settings').innerHTML=settingsHTML()}
function applyPrefs(){
 const root=document.documentElement;root.classList.toggle('dark',preferences.night)
 root.style.setProperty('--bright',preferences.brightness)
 root.style.setProperty('--tint',preferences.tint+'deg')
 geometry();persist();if($('#widgets'))$('#widgets').hidden=!preferences.widgets
}
function theme(){
 applyPrefs()
 if(win('settings'))builders.settings()
 if($('.prefs',pop))pop.innerHTML=settingsHTML(true)
}
actions.night=k=>{preferences.night=k?k==='dark':!preferences.night;theme()}
actions.tint=k=>{preferences.tint=+k;theme()}
document.addEventListener('input',e=>{
 const k=e.target.dataset.p
 if(k){preferences[k]=+e.target.value;applyPrefs();send('files',7)}
})
actions.panel=(k,el)=>{
 if(k==='settings')popup(el,settingsHTML(true))
 else{
   const d=new Date(),year=d.getFullYear(),month=d.getMonth()
   const start=new Date(year,month,1).getDay(),end=new Date(year,month+1,0).getDate()
   popup(el,'<div class="calendar"><b>'+d.toLocaleString('en-US',{month:'long',year:'numeric'})+'</b><div>'+[...'SMTWTFS'].map(c=>'<small>'+c+'</small>').join('')+Array.from({length:end+start},(_,i)=>'<span class="'+(i-start+1===d.getDate()?'today':'')+'">'+(i<start?'':i-start+1)+'</span>').join('')+'</div></div>')
 }
}
desk.addEventListener('contextmenu',e=>{
 if(e.target !== desk)return
 e.preventDefault();popupAt(e.clientX,e.clientY,row('folder:desktop','New Folder')+row('newnote','New Note')+row('dir:docs','Open Documents')+row('launch:settings','Change Wallpaper…'))
})
document.addEventListener('change',e=>{if(e.target.id==='toggleWidgets'){preferences.widgets=e.target.checked;applyPrefs()}})
desktop()
