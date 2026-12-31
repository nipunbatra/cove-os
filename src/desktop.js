'use strict'
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0))
const decode=b=>new TextDecoder().decode(bytes(b))
const core=new WebAssembly.Instance(new WebAssembly.Module(bytes(DATA.core))).exports
core.__wasm_call_ctors()
const scratch=core.blood_alloc(524288,16)
const apps={
 files:['Files',730,450,365],browser:['Browser',1000,675,350],finch:['Finch HTML',860,625,350],writer:['Writer',790,668,360],sheets:['Sheets',913,575,360],
 notes:['Notes',475,410,334],calendar:['Calendar',800,528,355],tasks:['Reminders',476,492,334],clock:['Clock',445,372,320],
 viewer:['Preview',920,650,345],player:['Player',805,566,350],paint:['Sketch',645,480,369],calc:['Calculator',291,417,260],terminal:['Terminal',660,412,335],python:['Python Lab',940,610,385],settings:['Settings',694,624,335],
 code:['Code',1100,708,360],photos:['Photos',892,602,350],stickies:['Stickies',383,392,285],
 contacts:['Contacts',740,514,345],monitor:['Activity Monitor',735,478,346],
 store:['App Store',950,640,355],convert:['Unit Converter',490,364,310],focus:['Focus Timer',414,407,300],textkit:['Text Tools',630,487,325]
}
const pinned=['files','launchpad','browser','writer','sheets','notes','calendar','tasks','clock','viewer','player','paint','calc','terminal','code','python','store','settings','trash']
// Keep app identities separate from the fixed-size Blood frame slots.
const appIds=Object.keys(apps),multi=['terminal','files','notes','writer','browser','code']
const family=id=>id.split('_')[0]
const extra=new Map()
const additions=['convert','focus','textkit']
const installed=id=>!additions.includes(id)||preferences.installed?.includes(id)
const applications=()=>appIds.filter(installed)
for(const id of multi)for(let n=2;n<=4;n++)apps[id+'_'+n]=[apps[id][0]+' '+n,...apps[id].slice(1)]
const ids=Object.keys(apps),desk=$('#desk'),dialog=$('#dialog'),pop=$('#pop')
const ptr=core.blood_alloc(ids.length*68,16),frames=new Int32Array(core.memory.buffer,ptr,ids.length*12)
const frame=id=>frames.subarray(ids.indexOf(id)*12,ids.indexOf(id)*12+12)
const win=id=>$('#win-'+id),content=id=>$('.content',win(id))
const native=window.webkit?.messageHandlers?.cove
const actions={}
const scope='cove.os.v1.'+(location.protocol==='file:'?'offline':location.pathname.replace(/index\.html$/,''))
let active='',timer,drag,sw=0,sh=0,preferences={night:false,tint:0,brightness:1,size:52,widgets:true,magnify:true,autoHide:false,walls:['valley'],accent:'blue',alerts:[],quiet:false,volume:.65,muted:false,alertVolume:.35,sounds:true,tasks:[],events:[]},docs=[],loaded=false
let baseSave=null,versions=[],lastFileID=3
try{
 baseSave=localStorage.getItem(scope)
 const saved=JSON.parse(baseSave)
 if(saved){
   if(Number.isSafeInteger(saved.serial))lastFileID=saved.serial
   versions=saved.versions||[];docs=saved.docs;Object.assign(preferences,saved.preferences);loaded=true
   if(!saved.preferences?.walls&&preferences.tint)preferences.walls[0]='coast'
 }
}catch{}
if(!loaded)docs=starterDocs()
let serial=Math.max(3,lastFileID,...docs.map(d=>d.id)),noteID=docs.find(d=>!d.deleted&&d.type==='txt')?.id

function toast(text){const n=$('#notice');n.hidden=false;n.textContent=text;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,3200)}
const cmd=(k,text,extra='')=>'<button data-do="'+esc(k)+'" '+extra+'>'+text+'</button>'
const tool=(k,name,label)=>cmd(k,sym(name),'class="tool" title="'+esc(label)+'" aria-label="'+esc(label)+'"')
const title=(id,s)=>$('.title',win(id)).textContent=s
const toolbar=(id,s)=>$('.tools',win(id)).innerHTML=s
function geometry(){
 const count=$$('#dock button').filter(b=>getComputedStyle(b).display!=='none').length||1
 const gap=innerWidth<=580?3:innerWidth<=920?7:9
 let icon=Math.min(preferences.size,Math.floor((innerWidth-(innerWidth<=580?33:55)-gap*(count+2))/count))
 icon=Math.max(14,icon)
 document.documentElement.style.setProperty('--icons',icon+'px')
 document.documentElement.style.setProperty('--bottom',(preferences.autoHide&&innerWidth>700?12:icon+39)+'px')
 sw=desk.clientWidth;sh=desk.clientHeight
}
function sync(){
 positionSeam()
 for(const key of ids){
   const f=frame(key),el=win(key),on=f[0]===1
   if(!el)continue
   el.hidden=!on
   el.classList.toggle('front',active===key)
   el.classList.toggle('zoom',!!f[6])
   el.classList.toggle('tiled',f[6]>1&&f[6]<=9)
   el.classList.toggle('onTop',floating.has(key))
   Object.assign(el.style,{zIndex:f[1]+1+(floating.has(key)?200000:0),left:f[2]+'px',top:f[3]+'px',width:f[4]+'px',height:f[5]+'px'})
 }
 for(const b of $$('[data-dock]',dock)){
   const n=ids.filter(k=>family(k)===b.dataset.dock&&frame(k)[0]).length
   b.classList.toggle('running',!!n)
   b.dataset.windows=n
 }
 $('#appname').textContent=apps[family(active)]?.[0]||'Files'
}
function send(id,op,a=0,b=0){
 const i=Math.max(ids.indexOf(id),0)
 active=ids[core.window_event(ptr,frames.length,i,op,Math.round(a),Math.round(b),sw,sh)]||''
 sync();saveWindows()
}
function create(id){
 const el=document.createElement('section')
 el.setAttribute('aria-label',apps[id][0]);el.tabIndex=-1
 el.className='window';el.id='win-'+id;el.dataset.app=id;el.dataset.family=family(id);el.dataset.started=Date.now()
 el.innerHTML='<div class="top"><div class="lights">'+[['close','×','Close'],['mini','−','Minimize'],['zoom','↗','Zoom · Hold the pointer here for layouts']].map(([k,s,t])=>cmd(k,s,'aria-label="'+t+'" title="'+t+'"')).join('')+'</div><span class="title">'+apps[id][0]+'</span><div class="tools"></div></div><div class="content"></div><div class="resize"></div>'
 desk.append(el)
 const f=frame(id),info=apps[id]
 let width=Math.min(info[1],sw-32),height=Math.min(info[2],sh-24)
 if(sw<=680){width=sw-8;height=Math.min(info[2]+60,sh-7);if(!['calc','settings'].includes(id))height=sh-7}
 let x=(sw-width)*.5,y=(sh-height)*.45
 if(id==='files'&&sw>970){width=Math.min(732,Math.round(sw*.62));x=(sw-width)*.54;y=sh*.2}
 if(id==='notes'&&sw>870){width=Math.min(462,Math.round(sw*.364));x=sw*.555;y=sh*.34}
 if(extra.has(id)&&sw>680){
   const last=win(active)&&frame(active)
   x=Math.min(sw-width,Math.max(0,(last?.[2]??x)+28))
   y=Math.min(sh-height,Math.max(0,(last?.[3]??y)+28))
 }
 owners[ids.indexOf(id)]=current
 f.set([0,0,Math.round(x),Math.round(y),width,height,0,0,0,0,0,info[3]])
 return el
}
function launch(id){
 if(id==='launchpad')return actions.launchpad()
 if(id==='trash')return changeFolder('trash')
 if(!Object.hasOwn(apps,id)||!installed(id))return
 if(id!==family(id)&&!extra.has(id))return
 if(active!==id)document.activeElement?.blur()
 if(elsewhere(id)&&!resuming)switchSpace(homeOf(id))
 let el=win(id)
 const fresh=!el
 if(fresh){el=create(id);if(draggableApp(family(id))&&!favorites().includes(family(id))){drawDock();geometry()}}
 send(id,0)
 if(fresh){
    if(extra.has(id))buildExtra(id);else builders[id]()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:0,transform:'translateY(18px) scale(.96)'},{opacity:1,transform:'none'}],{duration:195,easing:'ease-out'})
 }
 if(id==='files'&&fresh)drawFiles()
 if(family(id)==='terminal')$('input',content(id))?.focus()
}
function closeApp(id=active){
 if(!id||!win(id))return
 if(tabHosts.has(id)){tabHosts.get(id).destroy();tabHosts.delete(id)}
 if(id==='photos')disposePhotos()
 if(id==='focus')focusClock.until=0
 if(id==='monitor')clearInterval(monitorInterval)
 if(id==='finch')browserCleanup?.()
 if(id==='viewer'||id==='player')disposeMedia(id)
 if(id==='python'||family(id)==='terminal')stopPython(id)
 extra.delete(id)
 floating.delete(id)
 win(id).remove()
 if(draggableApp(family(id))&&!favorites().includes(family(id))){drawDock();geometry()}
 send(id,2)
}
function mini(id){
 if(!id)return
 const el=win(id),to=$('[data-dock="'+family(id)+'"]')||$('#dock'),r=el.getBoundingClientRect(),d=to.getBoundingClientRect()
 if(!el.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return send(id,1)
 const end='translate('+(d.left-r.left-r.width*.5)+'px,'+(d.top-r.top-r.height*.5)+'px) scale(.12)'
 el.animate([{transform:'none',opacity:1},{transform:end,opacity:.12}],{duration:185,easing:'ease-in'}).onfinish=()=>{if(overview.hidden&&el===win(id))send(id,1)}
}
function desktop(){
 installUI()
 drawDock()
 desk.insertAdjacentHTML('afterbegin','<div id="widgets"></div><div id="shortcuts"></div><div id="snap" hidden></div>')
 buildMenu();syncSound();applyPrefs();geometry();refreshDesktop();widgets()
 if(!restoreWindows())launch('files')
 scheduleAlerts()
 document.body.dataset.ready='yes'
}
// A click inside an embedded tool never bubbles into the host page.
window.addEventListener('blur',()=>setTimeout(()=>{
 const el=document.activeElement?.closest('iframe')?.closest('.window')
 if(el&&!el.hidden&&el.dataset.app!==active){hidePop();send(el.dataset.app,0)}
},0))
document.addEventListener('pointerdown',e=>{
 if(!pop.hidden&&!e.target.closest('#pop,#menubar'))hidePop()
 const el=e.target.closest('.window')
 if(!el)return
 const id=el.dataset.app
 if(active!==id){document.activeElement?.blur();send(id,0)}
 const resize=e.target.closest('.resize')
 if(resize&&frame(id)[6])return
 if(!resize&&(!e.target.closest('.top')||e.target.closest('button,input,select')))return
 drag={id,f:[...frame(id)],x:e.clientX,y:e.clientY,resize:!!resize}
 const handle=resize||e.target.closest('.top')
 handle.setPointerCapture(e.pointerId);document.body.classList.add('busy')
})
document.addEventListener('pointermove',e=>{
 if(!drag)return
 const {id,f,x,y,resize}=drag,dx=e.clientX-x,dy=e.clientY-y
 if(!resize){
   if(Math.abs(dx)+Math.abs(dy)<4&&!drag.moved)return
   drag.moved=true
   if(f[6]){
     const ratio=(x-f[2])/f[4],offset=y-f[3]
     send(id,3);f[6]=0
     f[2]=x-ratio*frame(id)[4];f[3]=y-offset
   }
   drag.dock=snapTarget(id,e.clientX,e.clientY)
 }
 send(id,resize?5:4,f[resize?4:2]+dx,f[resize?5:3]+dy)
})
for(const k of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(k,()=>{
 if(drag&&k==='pointerup'&&drag.dock>=0)placeWindow(drag.id,drag.dock)
 $('#snap').hidden=true;drag=null;document.body.classList.remove('busy')
})
document.addEventListener('dblclick',e=>{
 const title=e.target.closest('.top')
 if(!title||e.target.closest('button,select,a')||e.target.matches('input:not(.webAddress input,#pageURL)'))return
 e.preventDefault()
 const id=title.closest('.window').dataset.app
 if(e.target.matches('.webAddress input,#pageURL'))e.target.blur()
 toggleFill(id)
})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]')
 if(!el)return
 const key=el.dataset.do
 if(key==='noteList'&&el.closest('#pop')){launch('notes');return actions.noteList(null,$('#win-notes [data-do=noteList]'))}
 if(key==='media:guide'&&dialog.open)dialog.close()
 if(!key.startsWith('menu:')&&!key.startsWith('panel:')&&!el.closest('.stay')&&!['clearAlerts','dismiss'].includes(key.split(':')[0]))hidePop()
 dispatch(key,el)
})
function dispatch(key,el){
 if(key!=='overview')endOverview()
 const [op,arg,extra]=key.split(':')
 if(op==='launch'){
   if(el?.dataset.dock&&multi.includes(arg)){
     const recent=runningApps().find(id=>family(id)===arg&&!elsewhere(id))||runningApps().find(id=>family(id)===arg)
     if(recent)return launch(recent)
   }
   return launch(arg)
 }
 if(op==='closeCurrent')return family(active)==='browser'?actions.webClose():family(active)==='code'?actions.closeSource():closeApp()
 if(op==='close')return closeApp()
 if(op==='mini')return mini(active)
 if(op==='zoom')return active&&send(active,frame(active)[6]>9?9:3)
 if(op==='show')return send('files',8)
 if(op==='tile')return active&&placeWindow(active,+arg)
 if(op==='quitDialog')return dialog.close()
 actions[op]?.(arg,el,extra)
}
window.addEventListener('resize',()=>{endOverview();geometry();send('files',7);hidePop()})
window.addEventListener('pagehide',persist)
document.addEventListener('keydown',e=>{
 if(dialog.open)return
 if(e.key==='Escape'){endOverview();hidePop();return}
 if(!overview.hidden)return
 if(e.altKey&&e.key==='Tab'){e.preventDefault();actions.overview();return}
 if(!(e.ctrlKey||e.metaKey))return
 const k=e.key.toLowerCase()
 if(k==='n'&&e.shiftKey){e.preventDefault();return actions.newWindow()}
 if(k==='o'){e.preventDefault();return actions.import()}
 if(['m','k','s','n','e'].includes(k)){
   e.preventDefault();dispatch(({m:'mini',k:'spot',s:'exportActive',n:'newFile',e:'overview'})[k])
 }
})
window.coveCommand=key=>{
 if(dialog.open)return
 // Native menu items remain available when their app is in the background.
 if(['codeSide','codePanel','codeFind','codeRun'].includes(key)&&family(active)!=='code'){
   if(key==='codeRun')return toast('Select a file in Code before running it.')
   launch('code')
 }
 dispatch(key)
}

// Reuse live windows, including canvases and sandboxed tools, without
// cloning their DOM or reloading them. Buttons above the previews take input.
const overview=document.createElement('div')
overview.id='overview'
overview.hidden=true
desk.append(overview)
function endOverview(){
 if(overview.hidden)return
 overview.hidden=true
 overview.replaceChildren()
 desk.classList.remove('overview')
 for(const el of $$('.window')){el.style.transform='';el.inert=false}
 sync()
}
actions.overview=()=>{
 if(!overview.hidden)return endOverview()
 const open=ids.filter(id=>win(id)&&!elsewhere(id))
 const band=sh>450?120:86
 hidePop()
 const offset=ptr+ids.length*48
 core.overview(offset,ids.length*4,open.length,sw,sh-band)
 const cells=new Int32Array(core.memory.buffer,offset,ids.length*4)
 overview.hidden=false
 desk.classList.add('overview')
 spaceStrip()
 if(!open.length)overview.insertAdjacentHTML('beforeend','<div class="noWindows">No open windows on this desktop</div>')
 for(const [i,id] of open.entries()){
   const el=win(id),f=frame(id),[x,y,w,h]=cells.subarray(i*4,i*4+4)
   const scale=Math.min(1,Math.max(.03,(w-26)/f[4]),Math.max(.03,(h-53)/f[5]))
   const left=x+(w-f[4]*scale)/2,top=band+y+(h-f[5]*scale-31)/2
   el.hidden=false;el.inert=true
   el.style.transform='translate('+(left-f[2])+'px,'+(top-f[3])+'px) scale('+scale+')'
   const t=document.createElement('button')
   t.className='preview'
   t.draggable=true
   t.ondragstart=e=>e.dataTransfer.setData('text/cove-window',id)
   t.dataset.do='launch:'+id
   t.setAttribute('aria-label',apps[id][0])
   t.innerHTML='<span>'+art(id)+'<b class="ell">'+apps[id][0]+'</b></span>'
   Object.assign(t.style,{left:left+'px',top:top+'px',width:f[4]*scale+'px',height:f[5]*scale+'px'})
   t.style.setProperty('--cell',Math.max(50,w-10)+'px')
   overview.append(t)
 }
 const first=$('.preview',overview)||$('.spacePick',overview)
 first?.focus({preventScroll:true})
}
overview.addEventListener('click',e=>{if(e.target===overview)endOverview()})
overview.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 const buttons=$$('.spacePick,.preview,.addDesktop',overview),n=buttons.length
 const dir=['ArrowRight','ArrowDown'].includes(e.key)?1:-1
 buttons[(buttons.indexOf(document.activeElement)+dir+n)%n].focus()
}
actions.quit=id=>closeApp(id)
