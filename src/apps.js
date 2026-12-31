const builders={}
let browserCleanup,calcKey
builders.notes=drawNotes
function drawNotes(){
 const available=docs.filter(d=>d.type==='txt'&&!d.deleted)
 let note=available.find(d=>d.id===noteID)||available[0]
 noteID=note?.id
 toolbar('notes',tool('noteList','list','All notes')+tool('newnote','new','New note')+tool('export:'+noteID,'share','Export note')+tool('trash:'+noteID,'trash','Move to Trash'))
 const c=content('notes')
 if(!note){c.innerHTML='<div class="empty">'+cmd('newnote','Create your first note','class="btn"')+'</div>';return}
 c.innerHTML='<div class="notePage"><time>'+new Date(note.time).toLocaleString('en-US',{month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+'</time><input id="noteTitle" aria-label="Note title" maxlength="90"><textarea id="noteText" aria-label="Note text" spellcheck="false" placeholder="Start writing…"></textarea></div>'
 const name=$('#noteTitle'),body=$('#noteText')
 name.value=note.name;body.value=note.text
 name.oninput=body.oninput=()=>{note.name=name.value.trim()||'Untitled';note.text=body.value;note.time=Date.now();persist();drawFiles()}
}
actions.noteList=(_,el)=>popup(el,docs.filter(d=>!d.deleted&&d.type==='txt').map(d=>row('document:'+d.id,esc(d.name))).join('')+sep+row('newnote','New note'))
builders.calc=()=>{
 let value='0',acc=0,op=0,begin=false
 const buttons=['AC','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','=']
 title('calc','')
 content('calc').innerHTML='<output id="result">0</output><div class="keys">'+buttons.map(k=>cmd('key:'+k,k,'class="'+('÷×−+='.includes(k)?'orange':k==='0'?'double':['AC','±','%'].includes(k)?'light':'')+'"')).join('')+'</div>'
 const fmt=v=>Number.isFinite(v)?String(+v.toPrecision(12)):'Error'
 calcKey=k=>{
    if(k==='AC'||value==='Error'){value='0';op=0;acc=0;begin=false}
    if(/^[0-9.]$/.test(k)){
      if(begin){value='0';begin=false}
      if(k==='.'&&!value.includes('.'))value+='.'
      else if(k!=='.'&&value.length<13)value=value==='0'?k:value+k
    }else if(['%','±'].includes(k))value=fmt(core.calculate(+value,0,k==='%'?5:6))
    else if('+−×÷='.includes(k)){
      if(op&&!begin)value=fmt(core.calculate(acc,+value,op))
      acc=+value;op=k==='='?0:'+−×÷'.indexOf(k)+1;begin=true
    }
    $('#result').textContent=value;$('#result').style.fontSize=Math.min(53,Math.max(21,375/value.length))+'px'
 }
}
actions.key=k=>calcKey(k)
document.addEventListener('keydown',e=>{
 if(active!=='calc'||dialog.open||e.metaKey||e.ctrlKey)return
 const k=({'/':'÷','*':'×','-':'−',Enter:'=',Escape:'AC',Backspace:'AC'})[e.key]||e.key
 if(k==='AC'||/^[\d.=+×−÷%]$/.test(k)){e.preventDefault();calcKey(k)}
})
let previousImage='',brush='#146be5',undoStack=[]
function loadImage(d){
 const im=new Image()
 im.onload=()=>{const c=$('#paint');if(c){undoStack.push(c.toDataURL());c.getContext('2d').drawImage(im,0,0,c.width,c.height);previousImage=c.toDataURL()}}
 im.src=d.text
}
builders.paint=()=>{
 const c=content('paint')
 c.innerHTML='<div id="palette">'+['#192436','#146be5','#12a886','#f55145','#f8b329','#9557e6','#ffffff'].map(col=>cmd('brush:'+col,'','style="background:'+col+'" title="'+col+'" class="'+(brush===col?'chosen':'')+'"')).join('')+'<input id="thick" aria-label="Brush width" type="range" min="1" max="36" value="6"></div><canvas id="paint" width="1200" height="740"></canvas>'
 toolbar('paint',tool('paintUndo','undo','Undo stroke')+tool('paintClear','trash','Clear drawing')+tool('paintSave','folder','Save drawing to Files')+tool('png','share','Export PNG'))
 const canvas=$('#paint'),ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,1200,740)
 const restore=url=>{const im=new Image();im.onload=()=>ctx.drawImage(im,0,0);im.src=url}
 undoStack=[]
 if(previousImage)restore(previousImage)
 const xy=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.x)*1200/r.width,(e.clientY-r.y)*740/r.height]}
 function checkpoint(){undoStack.push(canvas.toDataURL());if(undoStack.length>16)undoStack.shift()}
 canvas.onpointerdown=e=>{
   checkpoint();canvas.setPointerCapture(e.pointerId)
   ctx.lineWidth=+$('#thick').value*1200/canvas.clientWidth;ctx.strokeStyle=brush;ctx.lineCap='round';ctx.lineJoin='round'
   const [x,y]=xy(e);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.1,y);ctx.stroke()
 }
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){ctx.lineTo(...xy(e));ctx.stroke()}}
 canvas.onpointerup=()=>previousImage=canvas.toDataURL()
 actions.paintUndo=()=>{if(undoStack.length)restore(previousImage=undoStack.pop())}
 actions.paintClear=()=>{checkpoint();ctx.fillStyle='white';ctx.fillRect(0,0,1200,740);previousImage=''}
 actions.paintSave=()=>{addFile('Sketch.png',canvas.toDataURL(),'png');toast('Drawing added to Pictures')}
 actions.png=()=>download('Sketch.png',canvas.toDataURL(),true)
 actions.brush=(color,el)=>{brush=color;$$('#palette button').forEach(b=>b.classList.toggle('chosen',b===el))}
}
let showFinch=(text,name)=>{launch('finch');setPage(text,name)},setPage
const fonts=(pt,f)=>(f&8?'italic ':'')+(f&4?'bold ':'')+pt+'px '+(['system-ui','Georgia,serif','Menlo,monospace'][f&3]||'system-ui')
const rgb=n=>n===16777216?'transparent':'#'+n.toString(16).padStart(6,'0')
builders.finch=()=>{
 const c=content('finch')
 c.innerHTML='<div class="viewport"><div id="pages"></div></div><textarea id="markup" aria-label="HTML and CSS source" spellcheck="false" hidden></textarea><div id="inspector"></div>'
 toolbar('finch',tool('finchBack','left','Previous')+tool('finchHome','home','Home')+'<input id="pageURL" aria-label="Finch URL" spellcheck="false">'+tool('code','code','Edit HTML and CSS')+tool('box','grid','Outline boxes')+tool('savePage','folder','Save page to Files'))
 title('finch','')
 const source=$('#markup'),host=$('#pages'),address=$('#pageURL'),view=$('.viewport',c),status=$('#inspector')
 let outline=false,stack=[],scene,redraw,now,net=null
 const probe=document.createElement('canvas').getContext('2d')
 const render=finchEngine(bytes(DATA.finch),(word,size,f)=>{probe.font=fonts(size,f);return probe.measureText(word).width})
 function paint(){
   const w=Math.floor(view.clientWidth)
   if(w<60)return
   try{
     scene=render(source.value,w)
     const scale=Math.min(devicePixelRatio,2)
     const h=Math.min(32000,Math.floor(24000000/(w*scale*scale)),Math.ceil(scene.height))
     status.textContent='Finch  ·  Blood WASM    /    '+scene.labels.length+' nodes    /    '+scene.rules+' CSS rules    /    '+scene.paint.length+' paint commands'+(h<scene.height||scene.limited?'   ·   partial':'')
     host.replaceChildren()
     view.style.background=rgb(scene.bg)
     for(let top=0;top<h;top+=1600){
       const cv=document.createElement('canvas'),height=Math.min(1600,h-top)
       cv.width=w*scale;cv.height=height*scale;cv.style.width=w+'px';cv.style.height=height+'px'
       const ctx=cv.getContext('2d')
       ctx.scale(scale,scale);ctx.translate(0,-top);ctx.textBaseline='middle'
       for(const p of scene.paint){
         if(p.y+p.h<top||p.y>=top+height)continue
         const {x,y,w,h,border}=p
         ctx.beginPath();ctx.roundRect(x+border/2,y+border/2,Math.max(0,w-border),Math.max(0,h-border),p.radius)
         if(p.bg!==16777216){ctx.fillStyle=rgb(p.bg);ctx.fill()}
         if(border){ctx.lineWidth=border;ctx.strokeStyle=rgb(p.stroke);ctx.stroke()}
         if(p.text){
            ctx.font=fonts(p.size,p.flags);ctx.fillStyle=rgb(p.color)
            ctx.fillText(p.text,x,y+h/2+.5)
            if(p.flags&16)ctx.fillRect(x,y+h/2+p.size*.46,w,1)
         }
         if(outline){ctx.strokeStyle=p.text?'#0bb8ac88':'#f08a39';ctx.lineWidth=.8;ctx.strokeRect(x,y,w,h)}
       }
       host.append(cv)
     }
   }catch(e){status.textContent=e.message}
 }
 function at(ev){
   const r=host.getBoundingClientRect(),x=ev.clientX-r.left,y=ev.clientY-r.top
   const item=scene?.paint.find(p=>p.link&&x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h)
   return item?scene.labels[item.link].href:null
 }
 host.onpointermove=e=>host.style.cursor=at(e)?'pointer':'default'
 host.onclick=e=>{const href=at(e);if(href)go(href)}
 setPage=(text,name,keep=true)=>{
   net?.abort()
   if(now&&keep){stack.push({text:source.value,name:now});if(stack.length>30)stack.shift()}
   now=address.value=name;source.value=text;source.scrollTop=0;view.scrollTop=0;paint()
   $('[data-do=finchBack]').disabled=!stack.length
 }
 async function go(url){
   if(url==='finch://field'||url==='finch://methods')return setPage(DATA[url.slice(8)],url)
   if(url.startsWith('#')){
     const n=scene.labels.findIndex(l=>l.ident===url.slice(1))
     const p=scene.paint.find(p=>p.node===n);if(p)view.scrollTop=p.y;return
   }
   try{
     const target=/^https?:/.test(now)?new URL(url,now):new URL(url.includes('://')?url:'https://'+url)
     if(target.protocol!=='https:'||target.username||target.password)throw Error()
     net?.abort();net=new AbortController()
     status.textContent='Loading readable HTML…'
     const res=await fetch(target.href,{credentials:'omit',referrerPolicy:'no-referrer',signal:net.signal})
     if(!res.ok||+res.headers.get('content-length')>500000)throw Error()
     const reader=res.body.getReader(),utf8=new TextDecoder()
     let n=0,html=''
     for(;;){
       const {value,done}=await reader.read()
       if(done)break
       n+=value.byteLength
       if(n>500000){await reader.cancel();throw Error()}
       html+=utf8.decode(value,{stream:true})
     }
     setPage(html+utf8.decode(),res.url)
   }catch(err){if(err.name!=='AbortError'){address.value=now;status.textContent='Site unavailable to this web app. Try the standalone Finch app or open a local HTML file.'}}
 }
 address.onkeydown=e=>{if(e.key==='Enter')go(address.value)}
 actions.finchBack=()=>{const prev=stack.pop();if(prev)setPage(prev.text,prev.name,false)}
 actions.finchHome=()=>go('finch://field')
 actions.code=(_,b)=>{source.hidden=!source.hidden;b?.classList.toggle('active',!source.hidden)}
 actions.box=(_,b)=>{outline=!outline;b?.classList.toggle('active',outline);paint()}
 actions.savePage=()=>{addFile('Page.html',source.value,'html');toast('Page added to Documents')}
 const obs=new ResizeObserver(()=>{cancelAnimationFrame(redraw);redraw=requestAnimationFrame(paint)})
 obs.observe(view)
 let timeout
 source.oninput=()=>{clearTimeout(timeout);timeout=setTimeout(paint,140)}
 browserCleanup=()=>{obs.disconnect();net?.abort();clearTimeout(timeout);cancelAnimationFrame(redraw)}
 setPage(DATA.field,'finch://field')
}
