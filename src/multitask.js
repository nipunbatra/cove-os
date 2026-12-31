const floating=new Set()
const runningApps=()=>ids.filter(win).sort((a,b)=>frame(b)[1]-frame(a)[1])
const workspaceApps=()=>runningApps().filter(id=>frame(id)[0]===1)
const isSide=m=>[2,3,6,7,8,9].includes(m)
const seam=document.createElement('div')
seam.id='splitter';seam.setAttribute('role','separator');seam.tabIndex=0
seam.setAttribute('aria-label','Resize tiled windows')
seam.setAttribute('aria-orientation','vertical')
seam.title='Drag to resize · Double-click for equal widths'
desk.append(seam)
preferences.ratios=preferences.ratios||[]
const ratio=()=>preferences.ratios[current]||500
let resizingPair=false
function positionSeam(){
 const x=core.split(ptr,frames.length,sw,ratio())
 seam.hidden=!x||!active||!isSide(frame(active)[6])||!overview.hidden
 if(seam.hidden)return
 seam.style.left=x+'px'
 seam.setAttribute('aria-valuenow',Math.round(x*100/sw))
}
function adjustSplit(value){
 preferences.ratios[current]=Math.round(Math.max(1,Math.min(999,value)))
 sync()
 if(!resizingPair){persist();saveWindows()}
}
seam.onpointerdown=e=>{
 resizingPair=true;seam.setPointerCapture(e.pointerId);document.body.classList.add('sizingPair')
}
seam.onpointermove=e=>{if(resizingPair)adjustSplit(e.clientX/sw*1000)}
seam.onlostpointercapture=()=>{
 resizingPair=false;document.body.classList.remove('sizingPair')
 persist();saveWindows()
}
seam.ondblclick=()=>adjustSplit(500)
seam.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();e.stopPropagation()
   adjustSplit((parseFloat(seam.style.left)+(e.key==='ArrowLeft'?-24:24))*1000/sw)
 }
 if(e.key==='Enter')adjustSplit(500)
}
function toggleFill(id){
 if(id)send(id,frame(id)[6]>=2?9:3)
}
actions.keepAbove=()=>{
 if(!active)return
 if(floating.has(active))floating.delete(active);else floating.add(active)
 sync();saveWindows()
}
actions.swapSides=()=>{
 for(const id of workspaceApps()){
   const mode=frame(id)[6]
   if(isSide(mode))frame(id)[6]=mode%2?mode-1:mode+1
 }
 adjustSplit(1000-ratio())
}
const groupLayouts={3:[0,5,7],4:[4,5,6,7]}
function canArrange(n){
 const list=workspaceApps()
 return list.length>=n&&groupLayouts[n].every((mode,i)=>tileAllowed(list[i],mode))
}
actions.groupTile=n=>{
 if(!canArrange(n))return
 const list=workspaceApps().slice(0,n)
 for(let i=n-1;i>=0;i--){
   const id=list[i]
   floating.delete(id)
   send(id,0);send(id,6,groupLayouts[n][i])
 }
}
function layoutCommands(id){
 return row('keepAbove',(floating.has(id)?'✓  ':'')+'Keep on Top')+
 (!seam.hidden?row('swapSides','Swap Sides')+row('equalSplit','Equal Widths'):'')+
 [3,4].map(n=>canArrange(n)?row('groupTile:'+n,'Arrange '+n+' Recent Windows'):'').join('')
}
actions.equalSplit=()=>adjustSplit(500)
actions.switcher=()=>{
 const appsHere=runningApps()
 if(!appsHere.length)return actions.launchpad()
 let index=appsHere.length>1&&active===appsHere[0]?1:0
 dialogBox('<div class="switchApps">'+appsHere.map(id=>cmd('switchTo:'+id,art(id)+'<b>'+apps[id][0]+'</b><small>Desktop '+(homeOf(id)+1)+'</small>')).join('')+'</div>','appSwitcher')
 const buttons=$$('button',dialog)
 buttons[index].focus()
 function cycle(e){
   if(!['ArrowLeft','ArrowRight','Tab','Backquote'].includes(e.code))return
   e.preventDefault()
   const dir=e.shiftKey||e.code==='ArrowLeft'?-1:1
   index=(buttons.indexOf(document.activeElement)+dir+buttons.length)%buttons.length
   buttons[index].focus()
 }
 $('.switchApps').onkeydown=cycle
}
actions.switchTo=id=>{dialog.close();launch(id)}
document.addEventListener('keydown',e=>{
 if(!dialog.open&&overview.hidden&&e.ctrlKey&&e.code==='Backquote'){
   e.preventDefault();hidePop();actions.switcher()
 }
})
document.addEventListener('keyup',e=>{
 if(e.key==='Control'&&dialog.open&&dialog.classList.contains('appSwitcher'))$('.switchApps button:focus')?.click()
})
