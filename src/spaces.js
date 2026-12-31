// The Blood window manager owns visibility and z-order. Each app keeps its
// actual live DOM (including running programs and media) while off screen.
const ownersPtr=ptr+ids.length*64
const owners=new Int32Array(core.memory.buffer,ownersPtr,ids.length)
let current=0,spaces=Math.max(1,Math.min(8,preferences.spaces||1))
const homeOf=id=>owners[ids.indexOf(id)]
const elsewhere=id=>win(id)&&homeOf(id)!==current
const entering=(keyframes,ms)=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&desk.animate(keyframes,{duration:ms,easing:'cubic-bezier(.15,.72,.25,1)'})

function switchSpace(n,moving='',removed=-1,animate=true){
 if(!Number.isInteger(n)||n<0||n>=spaces)return
 const previous=current
 endOverview()
 hidePop()
 document.activeElement?.blur()
 current=n
 active=ids[core.workspace(ptr,frames.length,ownersPtr,ids.length,n,ids.indexOf(moving),removed)]||''
 sync()
 applyWallpaper();widgets()
 saveWindows()
 if(animate){
   if(previous!==current)entering([{transform:'translateX('+(n>previous?10:-10)+'%)',opacity:.42},{transform:'translateX(0)',opacity:1}],310)
   spaceIndicator()
 }
}
function spaceIndicator(){
 const hint=$('#spaceIndicator')
 hint.textContent='Desktop '+(current+1)
 hint.hidden=false
 clearTimeout(spaceIndicator.timer)
 spaceIndicator.timer=setTimeout(()=>hint.hidden=true,1150)
}
function spacesMenu(){
 return Array.from({length:spaces},(_,i)=>row('space:'+i,(current===i?'✓  ':'')+'Desktop '+(i+1))).join('')+
 (spaces<8?row('moreSpace','New Desktop'):'')+
 (spaces>1?row('lessSpace:'+current,'Remove This Desktop'):'')+
 (active&&spaces>1?sep+Array.from({length:spaces},(_,i)=>i===current?'':row('moveWindow:'+i+':'+active,'Move '+apps[active][0]+' to Desktop '+(i+1))).join(''):'')
}
actions.space=n=>switchSpace(+n)
actions.moveWindow=(n,el,id)=>{switchSpace(+n,id);if(win(id))send(id,0)}
actions.moreSpace=(id)=>{
 if(spaces>=8)return toast('You can use up to eight desktops.')
 preferences.spaces=++spaces
 preferences.ratios[spaces-1]=500
 preferences.walls[spaces-1]=wallNames[(spaces-1)%wallNames.length]
 persist()
 switchSpace(spaces-1,ids.includes(id)?id:'')
}
actions.lessSpace=k=>{
 const n=+k
 if(spaces<=1||n<0||n>=spaces)return
 const undo=preferences.undoSettings
 if(undo?.desktop===n)delete preferences.undoSettings
 else if(undo?.desktop>n)undo.desktop--
 preferences.spaces=--spaces
 preferences.boards?.splice(n,1)
 preferences.walls.splice(n,1);preferences.ratios.splice(n,1)
 persist()
 switchSpace(current>n?current-1:Math.min(current,spaces-1),'',n)
}
function spaceStrip(){
 const strip=document.createElement('div')
 strip.id='spaceStrip'
 for(let i=0;i<spaces;i++){
   const item=document.createElement('div')
   item.className='spaceTile'+(i===current?' chosen':'')
   const sample=ids.filter(id=>win(id)&&homeOf(id)===i).sort((a,b)=>frame(a)[1]-frame(b)[1]).map(id=>{
     const f=frame(id)
     return '<span style="left:'+100*f[2]/sw+'%;top:'+100*f[3]/sh+'%;width:'+100*f[4]/sw+'%;height:'+100*f[5]/sh+'%">'+art(id)+'</span>'
   }).join('')
   item.innerHTML=cmd('space:'+i,'<div class="miniDesk">'+sample+'</div>Desktop '+(i+1),'class="spacePick"')+(spaces>1?tool('lessSpace:'+i,'close','Remove Desktop '+(i+1)):'')
   $('.miniDesk',item).style.backgroundImage=wallURL(i)
   strip.append(item)
   windowDrop(item,id=>actions.moveWindow(i,null,id))
 }
 if(spaces<8){
   strip.insertAdjacentHTML('beforeend',cmd('moreSpace',sym('plus'),'class="addDesktop" title="New Desktop" aria-label="New Desktop"'))
   windowDrop(strip.lastElementChild,id=>actions.moreSpace(id))
 }
 overview.append(strip)
 $('.chosen',strip)?.scrollIntoView({block:'nearest',inline:'center'})
}
function windowDrop(el,accept){
 el.ondragover=e=>{e.preventDefault();el.classList.add('target')}
 el.ondragleave=()=>el.classList.remove('target')
 el.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('text/cove-window');if(ids.includes(id)){endOverview();accept(id)}}
}
document.addEventListener('keydown',e=>{
 if(dialog.open||!e.ctrlKey||!e.altKey||!['ArrowLeft','ArrowRight','ArrowUp'].includes(e.key))return
 e.preventDefault()
 if(e.key==='ArrowUp')return actions.overview()
 const next=current+(e.key==='ArrowRight'?1:-1)
 if(next>=0&&next<spaces)switchSpace(next,e.shiftKey?active:'')
})

// A permanent launcher and Trash bookend the customizable favorites.
// Running, unpinned apps stay accessible in a separate section.
const dock=$('#dock')
const fixed=['files','launchpad','trash']
const draggableApp=id=>appIds.includes(id)&&installed(id)&&!fixed.includes(id)
const favorites=()=>preferences.pins||pinned.filter(draggableApp)
const dockName=id=>apps[id]?.[0]||(id==='launchpad'?'Launchpad':'Trash')
function drawDock(){
 const pins=favorites()
 const rest=applications().filter(id=>draggableApp(id)&&!pins.includes(id)&&ids.some(k=>family(k)===id&&win(k)))
 const list=['files','launchpad',...pins,...(rest.length?['|',...rest]:[]),'|','trash']
 dock.innerHTML=list.map(id=>id==='|'?'<i></i>':cmd('launch:'+id,art(id),'data-dock="'+id+'" aria-label="'+dockName(id)+'" draggable="'+draggableApp(id)+'"')).join('')
 for(const id of ids)$('[data-dock="'+id+'"]')?.classList.toggle('running',!!win(id))
 bindDrop($('[data-dock=trash]'),'trash')
}
function updateDock(){
 drawDock();geometry();send('files',7);persist()
 if(win('settings')&&prefPage==='dock')builders.settings()
}
function setPins(list){
 preferences.pins=[...new Set(list.filter(draggableApp))]
 updateDock()
}
actions.pin=id=>setPins(favorites().includes(id)?favorites().filter(i=>i!==id):[...favorites(),id])
actions.resetDock=()=>{delete preferences.pins;preferences.magnify=true;preferences.autoHide=false;preferences.size=52;applyPrefs();updateDock()}
dock.addEventListener('contextmenu',e=>{
 const b=e.target.closest('[data-dock]')
 e.preventDefault();endOverview()
 if(!b)return popupAt(e.clientX,e.clientY,row('pref:dock','Dock Settings…'))
 const id=b.dataset.dock,label=dockName(id),running=win(id)
 const options=windowOptions(id)+row('launch:'+id,'Open '+label)+(id==='trash'?row('emptyTrash','Empty Trash…'):'')+
 (running?row('quit:'+id,'Close '+label):'')+
 (draggableApp(id)?sep+row('pin:'+id,favorites().includes(id)?'Remove from Dock':'Keep in Dock'):'')+
 (elsewhere(id)?row('moveWindow:'+current+':'+id,'Bring to This Desktop'):'')+
 sep+row('overview','Mission Control')+row('pref:dock','Dock Settings…')
 popupAt(e.clientX-95,e.clientY-120,options)
})
let grabbed=''
dock.addEventListener('dragstart',e=>{
 const id=e.target.closest('[data-dock]')?.dataset.dock
 if(!draggableApp(id)){e.preventDefault();return}
 grabbed=id;dock.classList.add('sorting')
 e.dataTransfer.setData('text/cove-pin',id)
})
dock.addEventListener('dragover',e=>{
 if(!grabbed)return
 e.preventDefault()
 const b=e.target.closest('[data-dock]')
 $$('.before',dock).forEach(a=>a.classList.remove('before'))
 if(b&&b.dataset.dock!==grabbed)b.classList.add('before')
})
function stopSorting(){grabbed='';dock.classList.remove('sorting');$$('.before,.dragTarget',dock).forEach(a=>a.classList.remove('before','dragTarget'))}
dock.addEventListener('dragend',stopSorting)
dock.addEventListener('drop',e=>{
 if(!grabbed)return
 e.preventDefault();e.stopPropagation()
 const before=e.target.closest('[data-dock]')?.dataset.dock,id=grabbed
 stopSorting()
 if(id===before)return
 const list=favorites().filter(i=>i!==id)
 const index=['launchpad','files'].includes(before)?0:list.indexOf(before)
 list.splice(index<0?list.length:index,0,id)
 setPins(list)
},true)
dock.addEventListener('pointermove',e=>{
 if(!preferences.magnify||grabbed||e.pointerType!=='mouse'||innerWidth<700)return
 const x=e.clientX-dock.getBoundingClientRect().left
 for(const b of $$('button',dock)){
   const weight=Math.max(0,1-Math.abs(x-b.offsetLeft-b.offsetWidth/2)/(1.95*b.offsetWidth))
   const strength=weight*weight
   b.style.transform='translateY('+(-9*strength)+'px) scale('+(1+.33*strength)+')'
   b.style.zIndex=Math.round(10*strength)
 }
})
dock.addEventListener('pointerleave',()=>{for(const b of $$('button',dock)){b.style.transform='';b.style.zIndex=''}})
document.addEventListener('pointermove',e=>{
 if(preferences.autoHide)dock.classList.toggle('reveal',e.clientY>innerHeight-dock.offsetHeight-26)
})
