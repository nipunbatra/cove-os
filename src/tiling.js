// Coordinates for the placement preview. The Blood core fits the final frame.
const tiles=['Left','Right','Top','Bottom','Top Left','Top Right','Bottom Left','Bottom Right']
function tileAllowed(id,n){
 return (n===2||n===3||sw/2-2>=frame(id)[11])&&(n<2||sh/2-2>=250)
}
function snapTarget(id,x,y){
 const bottom=desk.getBoundingClientRect().bottom
 const left=x<18,right=x>sw-18,top=y<37,low=y>bottom-12
 let n=-1
 if((left||right)&&(y<92||y>bottom-64)||(top||low)&&(x<78||x>sw-78)){
   n=(y<sh/2?4:6)+(x>sw/2?1:0)
   if(!tileAllowed(id,n))n=-1
 }
 if(n===-1)n=top?8:left?0:right?1:low?3:-1
 const hint=$('#snap')
 if(n===-1||n!==8&&!tileAllowed(id,n)){hint.hidden=true;return -1}
 const side=n<2||n>=4&&n<8,row=n>=2&&n<8
 hint.hidden=false
 Object.assign(hint.style,{left:side&&n%2?'50%':'0',width:side?'50%':'100%',top:n===3||n===6||n===7?'50%':'0',height:row?'50%':'100%'})
 return n
}
function placeWindow(id,n){
 if(n===8){if(frame(id)[6])send(id,3);return send(id,3)}
 if(tileAllowed(id,n))send(id,6,n)
 else toast('Make the desktop larger to use this layout.')
}
actions.pair=other=>{
 const id=active
 if(!id||!win(other)||elsewhere(other)||!tileAllowed(id,0)||!tileAllowed(other,1))return
 send(other,0);send(other,6,1);send(id,0);send(id,6,0)
}
actions.layouts=(_,button)=>{
 if(!active)return
 const id=active,rect=(button?.closest('.lights')?button:$('[data-do=zoom]',win(id))).getBoundingClientRect()
 const peers=ids.filter(key=>key!==id&&win(key)&&!elsewhere(key)&&tileAllowed(key,1)&&tileAllowed(id,0))
 const options=tiles.map((label,n)=>cmd('tile:'+n,'<i></i>','class="layoutPick opt'+n+'" title="'+label+'" aria-label="'+label+'" '+(tileAllowed(id,n)?'':'disabled'))).join('')
 hidePop()
 popupAt(rect.left-12,rect.bottom+5,'<div class="layouts"><b>Move & Resize</b><div>'+options+'</div></div>'+row('zoom',frame(id)[6]?'Restore Previous Size':'Fill Desktop')+layoutCommands(id)+(peers.length?sep+'<div class="pairLabel">Place on the right</div>'+peers.map(key=>row('pair:'+key,art(key)+apps[key][0])).join(''):''))
}
let layoutDelay
desk.addEventListener('pointerover',e=>{
 const b=e.target.closest('[data-do=zoom]')
 if(!b||e.pointerType!=='mouse'||drag||!pop.hidden||!overview.hidden)return
 clearTimeout(layoutDelay)
 layoutDelay=setTimeout(()=>{
   if(b.isConnected&&b.matches(':hover')&&!drag&&pop.hidden&&overview.hidden&&!dialog.open){
     send(b.closest('.window').dataset.app,0);actions.layouts(null,b)
   }
 },510)
})
desk.addEventListener('contextmenu',e=>{
 const button=e.target.closest('[data-do=zoom]')
 if(button){e.preventDefault();send(button.closest('.window').dataset.app,0);actions.layouts(null,button)}
})
document.addEventListener('keydown',e=>{
 if(e.target.closest('input,textarea,[contenteditable]')||!active||dialog.open||!overview.hidden||!e.shiftKey||!(e.ctrlKey||e.metaKey)||e.altKey)return
 const n=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key)
 if(n>=0){e.preventDefault();hidePop();placeWindow(active,n)}
})
