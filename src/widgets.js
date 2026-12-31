const widgetNames={clock:'Clock',calendar:'Calendar',tasks:'Reminders',notes:'Notes',photos:'Photos',player:'Now Playing',files:'Recent Files'}
function board(){
 preferences.boards||=[]
 return preferences.boards[current]||=['clock','calendar']
}
function changeBoard(list){
 preferences.boards[current]=list
 preferences.widgets=true;$('#widgets').hidden=false
 widgets();persist()
 if(win('settings')&&prefPage==='dock')builders.settings()
}
function widgetMarkup(id,face,now){
 if(id==='clock')return face
 if(id==='calendar')return '<strong>'+now.toLocaleString('en-US',{month:'long'})+'</strong>'+monthGrid(dateKey(now),true)
 if(id==='photos')return '<i style="background-image:'+esc(wallAssets.get(preferences.widgetPhoto||'pacific'))+'"></i>'
 if(id==='player')return art('player')+'<b class="ell nowTitle"></b><small class="nowTime"></small>'
 return '<strong>'+widgetNames[id]+'</strong><span class="widgetInfo"></span>'
}
let lastWidgetData='',lastDay=''
function refreshWidgetData(){
 const host=$('#widgets')
 if(!host||host.hidden)return
 if(lastDay&&lastDay!==dateKey(new Date()))return widgets()
 if(!board().some(k=>['notes','tasks','files'].includes(k)))return
 const tasks=preferences.tasks.filter(t=>!t.done).slice(0,4)
 const files=[]
 let note
 for(const d of docs){
   if(!live(d)||d.type==='folder')continue
   if(d.type==='txt'&&codeMode(d)==null&&(!note||note.time<d.time))note=d
   const pos=files.findIndex(item=>item.time<d.time)
   if(pos>=0)files.splice(pos,0,d)
   else if(files.length<4)files.push(d)
   if(files.length>4)files.pop()
 }
 const recent=files.slice(0,4)
 const key=JSON.stringify([tasks,note?.name,note?.text.slice(0,120),recent.map(d=>d.name)])
 if(key===lastWidgetData)return
 lastWidgetData=key
 function set(id,text){
   const el=$('[data-widget="'+id+'"] .widgetInfo',host)
   if(el)el.innerHTML=text
 }
 set('tasks',tasks.map(t=>'<span class="ell">○  '+esc(t.text)+'</span>').join('')||'All caught up')
 set('notes',note?'<b class="ell">'+esc(note.name)+'</b>'+esc(note.text.slice(0,100)):'Start a new note')
 set('files',recent.map(d=>'<span class="ell">'+esc(d.name)+'</span>').join('')||'Open Files')
}
let dragWidget=''
function arrangeWidgets(face,now){
 const host=$('#widgets')
 lastWidgetData='';lastDay=dateKey(now)
 host.innerHTML=board().map(k=>cmd('openWidget:'+k,widgetMarkup(k,face,now),'class="widgetTile '+(k==='clock'?'analog':k==='calendar'?'widgetMonth':'dataTile')+'" data-widget="'+k+'" draggable="true" aria-label="Open '+widgetNames[k]+'"')).join('')
 host.style.setProperty('--widgetCount',board().length)
 host.style.setProperty('--tile',preferences.tileSize||'154px')
 for(const el of $$('button',host)){
   const k=el.dataset.widget
   el.ondragstart=e=>{dragWidget=k;e.dataTransfer.setData('text/cove-widget',k)}
   el.ondragover=e=>{if(dragWidget){e.preventDefault();el.classList.add('target')}}
   el.ondragleave=()=>el.classList.remove('target')
   el.ondragend=()=>{dragWidget='';for(const b of $$('button',host))b.classList.remove('target')}
   el.ondrop=e=>{
     e.preventDefault();e.stopPropagation()
     if(!dragWidget||k===dragWidget)return
     const keys=board().filter(x=>x!==dragWidget)
     keys.splice(board().indexOf(k),0,dragWidget)
     dragWidget='';changeBoard(keys)
   }
   el.oncontextmenu=e=>{e.preventDefault();popupAt(e.clientX,e.clientY,row('editWidgets','Edit Widgets…')+row('dropWidget:'+k,'Remove Widget'))}
 }
 updateNowPlaying(mediaState.player.video)
}
actions.openWidget=k=>{
 if(k==='files')return changeFolder('recent')
 if(k==='notes'){
   const note=docs.filter(d=>live(d)&&d.type==='txt'&&codeMode(d)==null).sort((a,b)=>b.time-a.time)[0]
   return note?actions.document(note.id):actions.newnote()
 }
 launch(k)
}
actions.dropWidget=k=>changeBoard(board().filter(id=>id!==k))
actions.editWidgets=()=>{
 const keys=board()
 const item=k=>{
   const i=keys.indexOf(k)
   return '<div class="widgetOption">'+art(k)+'<b>'+widgetNames[k]+'</b><span class="spacer"></span>'+
   (i<0?cmd('widgetAdd:'+k,'Add','class="btn"'):(i?tool('widgetBack:'+k,'up','Move up'):'')+tool('widgetRemove:'+k,'minus','Remove widget'))+'</div>'
 }
 dialogBox('<h2>Widgets on Desktop '+(current+1)+'</h2><div class="widgetOptions">'+[...keys,...Object.keys(widgetNames).filter(k=>!keys.includes(k))].map(item).join('')+'</div><div class="actions"><label>Size <select id="widgetSize">'+[132,154,178].map((n,i)=>'<option value="'+n+'px" '+((preferences.tileSize||'154px')===n+'px'?'selected':'')+'>'+['Small','Medium','Large'][i]+'</option>').join('')+'</select></label><span class="spacer"></span>'+cmd('resetWidgets','Reset','class="btn"')+cmd('quitDialog','Done','class="btn primary"')+'</div>','widgetEditor')
 $('#widgetSize').onchange=e=>{preferences.tileSize=e.target.value;changeBoard(keys)}
}
actions.resetWidgets=()=>{preferences.tileSize='154px';changeBoard(['clock','calendar']);actions.editWidgets()}
actions.widgetAdd=k=>{changeBoard([...board(),k]);actions.editWidgets()}
actions.widgetRemove=k=>{actions.dropWidget(k);actions.editWidgets()}
actions.widgetBack=k=>{
 const keys=board().slice(),i=keys.indexOf(k)
 if(i>0){keys.splice(i,1);keys.splice(i-1,0,k);changeBoard(keys);actions.editWidgets()}
}
