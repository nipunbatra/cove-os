dialog.addEventListener('click',e=>{if(dialog.classList.contains('launcher')&&(e.target===dialog||e.target.classList.contains('launchGrid')))dialog.close()})
const dateKey=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
let day=dateKey(new Date()),resuming=true,clockTab='world',elapsed=0,since=0,deferred=0
function saveWindows(){
 if(resuming||drag||leaving)return
 try{
   const open=ids.filter(win).map(id=>[id,[...frame(id)],homeOf(id)]).sort((a,b)=>a[1][1]-b[1][1])
   const media={viewer:mediaState.viewer.doc?.id,player:mediaState.player.doc?.id}
   sessionStorage.setItem(scope+'.session',JSON.stringify({open,current,prefPage,cwd:terminal?.folder(),media,extras:Object.fromEntries(extra),pinnedWindows:[...floating],where:locationKey,writer:writers.writer,sheets:writers.sheets,noteID,scriptID}))
 }catch{}
}
function restoreWindows(){
 let count=0
 try{
   const saved=JSON.parse(sessionStorage.getItem(scope+'.session'))
   if(saved?.open){
     if(Object.hasOwn(paneNames,saved.prefPage))prefPage=saved.prefPage
     locationKey=saved.where||'home'
     writers.writer=saved.writer;writers.sheets=saved.sheets;noteID=saved.noteID;scriptID=saved.scriptID
     // Reserve documents before primary windows choose a fallback in z-order.
     for(const [id,props] of saved.open){
       if(!ids.includes(id)||family(id)===id||props.length!==12)continue
       const state=saved.extras?.[id]
       if(state&&canRestoreExtra(id,state))extra.set(id,state)
     }
     for(const [id,props,owner] of saved.open){
       if(!ids.includes(id)||props.length!==12)continue
       if(saved.media?.[id]&&['viewer','player'].includes(id)){
         mediaState[id].first=mediaFor(id).find(d=>d.id===saved.media[id])
       }
       if(!installed(id))continue
       if(family(id)!==id&&!extra.has(id))continue
       launch(id)
       if(id==='terminal'&&(saved.cwd==='home'||saved.cwd&&validFolder(saved.cwd)))terminal.change(saved.cwd)
       frame(id).set(props);owners[ids.indexOf(id)]=owner>=0&&owner<spaces?owner:0;count++
     }
     for(const id of saved.pinnedWindows||[])if(ids.includes(id)&&win(id))floating.add(id)
     switchSpace(Math.min(saved.current||0,spaces-1),'',-1,false)
     send('files',7)
   }
 }catch(e){console.warn('Could not restore window positions',e.message)}
 resuming=false
 return count>0
}
window.addEventListener('pagehide',saveWindows)
document.addEventListener('pointerup',saveWindows)
function monthGrid(key,mini=false){
 const focus=new Date(key+'T12:00:00'),year=focus.getFullYear(),month=focus.getMonth(),start=new Date(year,month,1).getDay()
 const today=dateKey(new Date())
 let s='<section class="days">'+[...'SMTWTFS'].map(n=>'<small>'+n+'</small>').join('')
 for(let n=1-start;n<=42-start;n++){
   const d=new Date(year,month,n),k=dateKey(d)
   const current=month===d.getMonth()
   const label='<span>'+d.getDate()+'</span>'
   if(mini){s+='<div class="'+(k===today?'today':'')+'">'+(current?label:'')+'</div>';continue}
   const entries=preferences.events.filter(v=>v.date===k)
   s+=cmd('day:'+k,label+(entries.length?'<em class="ell">'+esc(entries[0].text)+'</em>':''),'class="'+[k===key?'chosen':'',k===today?'today':'',!current?'dim':''].join(' ')+'" aria-label="'+k+'"')
 }
 return s+'</section>'
}
function widgets(){
 const now=new Date()
 const nums=Array.from({length:12},(_,i)=>'<text x="'+(75+56*Math.sin(i*Math.PI/6))+'" y="'+(80-56*Math.cos(i*Math.PI/6))+'">'+(i||12)+'</text>').join('')
 const face='<svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="72" fill="#fbfbfb"/><circle cx="75" cy="75" r="67" stroke="#383d45" stroke-width="4" stroke-dasharray="1 6.016" fill="none"/>'+nums+'<g stroke="#20242a" stroke-linecap="round"><path id="hrHand" d="M75 80V39" stroke-width="5"/><path id="mnHand" d="M75 80V20" stroke-width="4"/><path id="scHand" d="M75 87V11" stroke="#ff8501" stroke-width="1.6"/><circle cx="75" cy="75" r="3" fill="#ff9500"/></g></svg>'
 arrangeWidgets(face,now)
 updateTime()
}
function updateTime(){
 tickFocus();refreshWidgetData()
 const now=new Date()
 for(const [id,angle] of [['hr',(now.getHours()+now.getMinutes()/60)*30],['mn',now.getMinutes()*6],['sc',now.getSeconds()*6]])$('#'+id+'Hand')?.setAttribute('transform','rotate('+angle+' 75 75)')
 for(const b of $$('[data-zone]'))b.textContent=now.toLocaleTimeString('en-GB',{timeZone:b.dataset.zone})
 if(deferred&&Date.now()>=deferred){
   deferred=0
   alertUser('clock','Timer finished','Your countdown reached zero.')
   if(win('clock')&&clockTab==='timer')builders.clock()
 }
 if($('#counter')){
   const value=clockTab==='timer'?Math.ceil(Math.max(0,deferred-Date.now())/1000):Math.floor((elapsed+(since?Date.now()-since:0))/1000)
   $('#counter').textContent=[Math.floor(value/3600),Math.floor(value/60)%60,value%60].map(n=>String(n).padStart(2,'0')).join(':')
 }
}
setInterval(updateTime,500)
builders.clock=()=>{
 const c=content('clock')
 const choices={world:'World Clock',watch:'Stopwatch',timer:'Timer'}
 const tabs=Object.entries(choices).map(([k,label])=>cmd('clocktab:'+k,label,'class="'+(k===clockTab?'on':'')+'"')).join('')
 const world=['Local','London','New York','Kolkata','Tokyo'].map((name,i)=>'<div class="zone">'+esc(name)+'<b data-zone="'+[Intl.DateTimeFormat().resolvedOptions().timeZone,'Europe/London','America/New_York','Asia/Kolkata','Asia/Tokyo'][i]+'"></b></div>').join('')
 c.innerHTML='<div class="segments">'+tabs+'</div>'+(clockTab==='world'?world:'<div class="chrono"><output id="counter"></output><div>'+(clockTab==='watch'?cmd('watch:reset','Reset','class="btn"')+cmd('watch:toggle',since?'Pause':'Start','class="btn primary"'):(deferred?cmd('timer:cancel','Cancel timer','class="btn"'):'<input id="seconds" type="number" aria-label="Timer seconds" value="60" min="1" max="86400"> seconds '+cmd('timer:start','Start','class="btn primary"')))+'</div></div>')
 updateTime()
}
actions.clocktab=k=>{clockTab=k;builders.clock()}
actions.watch=k=>{if(k==='reset'){elapsed=since=0}else if(since){elapsed+=Date.now()-since;since=0}else since=Date.now();builders.clock()}
actions.timer=k=>{deferred=k==='cancel'?0:Date.now()+1000*Math.max(1,Math.min(86400,+$('#seconds').value||1));builders.clock()}
builders.calendar=()=>{
 const focus=new Date(day+'T12:00:00')
 const appointments=preferences.events.filter(e=>e.date===day).sort((a,b)=>a.time.localeCompare(b.time))
 const c=content('calendar')
 toolbar('calendar',tool('month:-1','left','Previous month')+cmd('day:'+dateKey(new Date()),'Today','class="btn"')+tool('month:1','right','Next month')+tool('event:new','plus','New event'))
 c.innerHTML='<main><h2>'+focus.toLocaleString('en-US',{month:'long',year:'numeric'})+'</h2>'+monthGrid(day)+'</main><aside><h3>'+focus.toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric'})+'</h3>'+(appointments.map(e=>cmd('event:'+e.id,'<b>'+esc(e.time)+'</b><span>'+esc(e.text)+'</span>','class="event"')).join('')||'<p>No events</p>')+cmd('event:new','+ Add event','class="btn"')+'</aside>'
}
actions.day=k=>{day=k;builders.calendar()}
actions.month=n=>{const d=new Date(day+'T12:00:00');d.setDate(1);d.setMonth(d.getMonth()+Number(n));actions.day(dateKey(d))}
actions.event=k=>{
 const ev=preferences.events.find(e=>e.id===Number(k))
 dialogBox('<form><h2>'+(ev?'Edit':'New')+' event</h2><input name="label" aria-label="Event title" class="entry" placeholder="Event title" maxlength="120" value="'+esc(ev?.text||'')+'" required><div class="flex"><input class="entry" type="date" name="day" required value="'+day+'"><input type="time" class="entry" name="hour" required value="'+(ev?.time||'09:00')+'"></div><div class="actions">'+(ev?cmd('eraseEvent:'+k,'Delete','type="button" class="btn"'):'')+cmd('quitDialog','Cancel','class="btn" type="button"')+'<button class="btn primary">Save</button></div></form>')
 $('form',dialog).onsubmit=e=>{
   e.preventDefault()
   const data=new FormData(e.target)
   if(!String(data.get('label')).trim())return
   day=data.get('day')
   const item=ev||{id:Date.now()}
   Object.assign(item,{date:day,text:data.get('label').trim(),time:data.get('hour')})
   if(!ev)preferences.events.push(item)
   dialog.close();persist();builders.calendar()
 }
}
actions.eraseEvent=id=>{preferences.events=preferences.events.filter(e=>e.id!==+id);dialog.close();persist();builders.calendar()}
builders.tasks=()=>{
 const c=content('tasks'),tasks=preferences.tasks,open=tasks.filter(t=>!t.done).length
 c.innerHTML='<h2>My reminders <span>'+open+'</span></h2><form id="remind"><input aria-label="New reminder" placeholder="Add a reminder" id="taskName" maxlength="160" required><input type="date" aria-label="Due date" id="taskDate"><button class="primary" aria-label="Add">'+sym('plus')+'</button></form>'+[...tasks].sort((a,b)=>Number(a.done)-Number(b.done)).map(t=>'<div class="task '+(t.done?'done':'')+'"><input type="checkbox" aria-label="Complete" data-task="'+t.id+'" '+(t.done?'checked':'')+'><button class="taskText" data-do="editTask:'+t.id+'">'+esc(t.text)+'</button><small>'+esc(t.date)+'</small>'+tool('removeTask:'+t.id,'close','Remove reminder')+'</div>').join('')
 $('#remind').onsubmit=e=>{
   e.preventDefault()
   if(!$('#taskName').value.trim())return
   tasks.unshift({id:Date.now(),text:$('#taskName').value.trim(),date:$('#taskDate').value,done:false});persist();builders.tasks();$('#taskName').focus()
 }
 for(const el of $$('[data-task]',c))el.onchange=()=>{tasks.find(t=>t.id===+el.dataset.task).done=el.checked;persist();builders.tasks()}
}
actions.removeTask=id=>{preferences.tasks=preferences.tasks.filter(t=>t.id!==+id);persist();builders.tasks()}
actions.editTask=id=>{const t=preferences.tasks.find(t=>t.id===+id);ask('Edit reminder',t.text,v=>{t.text=v;persist();builders.tasks()})}
actions.launchpad=()=>{
 dialogBox(tool('quitDialog','close','Close Launchpad')+'<input class="entry" aria-label="Find an app" placeholder="Search applications"><div class="launchGrid"></div>','launcher')
 const q=$('input',dialog)
 function filter(){
   $('.launchGrid').innerHTML=applications().filter(id=>apps[id][0].toLowerCase().includes(q.value.toLowerCase())).map(id=>cmd('start:'+id,art(id)+apps[id][0])).join('')||'<p>No matches</p>'
 }
 filter();q.focus();q.oninput=filter
 q.onkeydown=e=>{if(e.key==='Enter')$('.launchGrid button')?.click()}
}
actions.start=k=>{dialog.close();launch(k)}
actions.sleep=()=>{
 dialogBox('<button data-do="quitDialog"><span></span>Click to wake</button>','sleep')
 const tick=()=>{if(dialog.open&&dialog.classList.contains('sleep')){$('span',dialog).textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});setTimeout(tick,1000)}}
 tick()
}
