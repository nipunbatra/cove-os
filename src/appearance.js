const wallNames=['valley','pacific','summit','coast']
const wallTitles={valley:'Yosemite Valley',pacific:'Pacific Coast',summit:'Winter Light',coast:'Cove'}
const accentColors={blue:'#1477e8',purple:'#9957cb',pink:'#e83e88',red:'#d74336',orange:'#de7516',green:'#2c9d58',graphite:'#727983'}
const scheme=matchMedia('(prefers-color-scheme: dark)')
let prefPage='appearance',alertTimer,wallGeneration=0
const wallAssets=new Map()
function installUI(){
 document.body.insertAdjacentHTML('beforeend','<div id="spaceIndicator" hidden></div><div id="banner" role="status" aria-live="polite" hidden></div>')
 for(const id of pictures)wallAssets.set(id,'url("'+URL.createObjectURL(new Blob([bytes(DATA.photos[id])],{type:'image/webp'}))+'")')
 wallAssets.set('coast',getComputedStyle($('#wall')).backgroundImage)
 preferences.pins=preferences.pins?.filter(draggableApp)
 scheme.onchange=()=>{if(preferences.auto)applyPrefs()}
 $('#menubar').addEventListener('pointerover',e=>{
   const b=e.target.closest('button')
   if(!pop.hidden&&$('#menubar .selected')?.dataset.do.startsWith('menu:')&&b?.dataset.do.startsWith('menu:')&&!b.classList.contains('selected'))dispatch(b.dataset.do,b)
 })
}
const wallKey=i=>preferences.walls[i]||'coast'
const wallURL=i=>wallAssets.get(wallKey(i))||wallAssets.get('coast')
async function applyWallpaper(){
 const gen=++wallGeneration,key=wallKey(current)
 if(key.startsWith('user')&&!wallAssets.has(key)){
   const d=lookup(key.slice(4))
   try{
     if(live(d)){
       const file=await mediaBlob(d)
       wallAssets.set(key,'url("'+URL.createObjectURL(file)+'")')
     }
   }catch{toast('The wallpaper file is unavailable.')}
 }
 if(gen!==wallGeneration)return
 $('#wall').style.backgroundImage=wallURL(current)
 document.documentElement.style.setProperty('--tint',(key==='coast'?preferences.tint:0)+'deg')
 $('[data-do=overview]',document).title='Desktop '+(current+1)+' of '+spaces+' · Mission Control'
 if(win('settings')&&prefPage==='appearance')builders.settings()
}
function setPhoto(d){
 if(!live(d)||!['image','png'].includes(d.type))return
 actions.wallpaper(samples.includes(d)?d.id:'user'+d.id)
 toast('Wallpaper set on Desktop '+(current+1))
}
function rangeSlider(k,label,min,max,step){
 return '<label>'+label+'<input type="range" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" data-p="'+k+'" value="'+preferences[k]+'"></label>'
}
const tick=(key,label)=>'<label>'+label+'<input type="checkbox" role="switch" data-toggle="'+key+'" '+(preferences[key]?'checked':'')+'></label>'
const paneNames={appearance:'Appearance',dock:'Desktop & Dock',sound:'Sound',notifications:'Notifications',storage:'Storage'}
const paneIcons={appearance:'sun',dock:'desk',sound:'speaker',notifications:'bell',storage:'folder'}
function prefContent(){
 if(prefPage==='storage')return storagePane()
 if(prefPage==='sound')return soundSettings()
 if(prefPage==='dock')return '<h3>Dock</h3><div class="prefGroup">'+rangeSlider('size','Icon size',32,76,1)+tick('magnify','Magnification')+tick('autoHide','Automatically hide the Dock')+'</div><p>Drag an icon to reorder it. Right-click to pin or remove it. Running apps stay in the Dock until you close them.</p>'+cmd('resetDock','Restore Default Dock','class="btn"')+'<h3>Desktop</h3><div class="prefGroup">'+tick('widgets','Show widgets')+tick('hideIcons','Hide desktop files')+'</div>'+cmd('editWidgets','Edit Widgets…','class="btn"')+' '+cmd('overview','Mission Control','class="btn"')
 if(prefPage==='notifications')return '<h3>Notification Center</h3><div class="prefGroup">'+tick('quiet','Do Not Disturb')+tick('noBanners','Hide banners')+'</div><p>Click the date and time to see recent activity. Events, due reminders and timers appear while Cove is open. Do Not Disturb keeps them in Notification Center and silences banners.</p>'+cmd('testAlert','Send Test Notification','class="btn"')+' '+cmd('clearAlerts','Clear All','class="btn"')
 const mode=preferences.auto?'auto':preferences.night?'dark':'light'
 const choices=['light','dark','auto'].map(k=>cmd('night:'+k,'<span class="themeExample '+k+'"><i></i></span>'+k[0].toUpperCase()+k.slice(1),'class="themeChoice '+(k===mode?'sel':'')+'" aria-pressed="'+(k===mode)+'"')).join('')
 const accents=Object.entries(accentColors).map(([k,v])=>cmd('accent:'+k,k===preferences.accent?sym('check'):'','class="swatch" style="background:'+v+'" title="'+k+'" aria-label="'+k+' accent" aria-pressed="'+(k===preferences.accent)+'"')).join('')
 const currentWall=wallKey(current)
 const walls=wallNames.map(k=>cmd('wallpaper:'+k,'<i class="wall" style="background-image:'+esc(wallAssets.get(k))+'"></i>'+wallTitles[k],'class="choice '+(currentWall===k?'sel':'')+'"')).join('')
 return '<h3>Appearance</h3><div class="themeLine">'+choices+'</div><div class="prefGroup"><label>Accent color<span class="accents">'+accents+'</span></label>'+rangeSlider('brightness','Brightness',.5,1.2,.05)+'</div><h3>Wallpaper · Desktop '+(current+1)+'</h3><div class="wallLine">'+walls+'</div><div class="finish">'+cmd('chooseMedia:wall','Add Photo…','class="btn"')+'<span class="spacer"></span><small>Cove tints</small>'+[0,72,170,275].map(n=>cmd('tint:'+n,'','class="wall tone" title="Cove '+n+'°" aria-label="Cove '+n+' degrees" style="filter:hue-rotate('+n+'deg)"')).join('')+'</div>'
}
builders.settings=()=>{
 const c=content('settings')
 const pos=$('.prefPage',c)?.scrollTop||0
 c.innerHTML='<aside><div class="settingsBrand">'+art('cove')+'<b>Cove OS<small>Version 1.6</small></b></div>'+Object.keys(paneNames).map(k=>cmd('pref:'+k,sym(paneIcons[k])+paneNames[k],'class="'+(prefPage===k?'chosen':'')+'"')).join('')+'</aside><div class="prefPage">'+prefContent()+'</div>'
 $('.prefPage',c).scrollTop=pos
}
actions.pref=k=>{prefPage=k;launch('settings');builders.settings();$('.prefPage').scrollTop=0;saveWindows()}
function applyPrefs(){
 const root=document.documentElement
 if(preferences.auto)preferences.night=scheme.matches
 root.classList.toggle('dark',preferences.night)
 root.classList.toggle('autoHide',!!preferences.autoHide)
 root.classList.toggle('magnify',!!preferences.magnify)
 root.style.setProperty('--accent',accentColors[preferences.accent]||accentColors.blue)
 root.style.setProperty('--bright',preferences.brightness)
 $('#widgets').hidden=!preferences.widgets
 $('#shortcuts').hidden=!!preferences.hideIcons
 applyWallpaper();geometry();persist()
}
function theme(){
 applyPrefs()
 if(win('settings'))builders.settings()
 if($('.controls',pop))pop.innerHTML=controlHTML()
 send('files',7)
}
actions.night=k=>{preferences.auto=k==='auto';preferences.night=k?k==='dark':!preferences.night;theme()}
actions.accent=k=>{preferences.accent=k;theme()}
actions.wallpaper=k=>{preferences.walls[current]=k;preferences.tint=0;theme()}
actions.tint=n=>{preferences.walls[current]='coast';preferences.tint=+n;theme()}
actions.quiet=()=>{preferences.quiet=!preferences.quiet;$('#banner').hidden=true;theme()}
document.addEventListener('change',e=>{
 const k=e.target.dataset.toggle
 if(k){preferences[k]=e.target.checked;if(['muted','sounds'].includes(k))syncSound();if(preferences.quiet||preferences.noBanners)$('#banner').hidden=true;theme()}
})
document.addEventListener('input',e=>{
 const k=e.target.dataset.p
 if(!k)return
 preferences[k]=+e.target.value
 if(['volume','alertVolume'].includes(k)){if(k==='volume')preferences.muted=false;syncSound();persist();return}
 document.documentElement.style.setProperty('--bright',preferences.brightness)
 geometry();send('files',7);persist()
})
function controlHTML(){
 const group=(k,icon,name,info,enabled)=>cmd(k,sym(icon)+'<span>'+name+'<small>'+info+'</small></span>','class="ctrl '+(enabled?'on':'')+'"')
 return '<div class="controls"><div class="ctrlGrid stay">'+group('night','sun','Appearance',preferences.night?'Dark':'Light',preferences.night)+group('quiet','moon','Focus',preferences.quiet?'Do Not Disturb':'Off',preferences.quiet)+'</div><div class="ctrlSlider stay">'+rangeSlider('brightness','Display brightness',.5,1.2,.05)+rangeSlider('volume','Sound',0,1,.01)+rangeSlider('size','Dock size',32,76,1)+'</div><div class="ctrlGrid">'+group('overview','grid','Mission Control',spaces+' desktop'+(spaces===1?'':'s'),true)+group('show','desk','Desktop','Show or restore',false)+'</div>'+row('launch:settings','System Settings…')+'</div>'
}
function alertRow(a){
 const time=new Date(a.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})
 return '<div class="alertRow">'+art(a.app)+cmd('readAlert:'+a.id,'<b>'+esc(a.title)+'</b><span>'+esc(a.text)+'</span>')+'<small>'+time+'</small>'+tool('dismiss:'+a.id,'close','Dismiss')+'</div>'
}
let serialAlert=Date.now()
function alertUser(app,title,text,route='launch:'+app){
 const a={id:++serialAlert,at:Date.now(),app,title,text,route}
 preferences.alerts.unshift(a)
 preferences.alerts.length=Math.min(30,preferences.alerts.length)
 const showing=!!$('.notificationPanel',pop)
 preferences.unread=!showing
 persist();refreshNotifications()
 if(preferences.quiet)return
 playAlert(app==='clock')
 if(preferences.noBanners||showing)return
 const banner=$('#banner')
 banner.innerHTML=alertRow(a);banner.hidden=false
 clearTimeout(alertTimer);alertTimer=setTimeout(()=>banner.hidden=true,4800)
}
function notificationHTML(){
 const now=new Date(),today=dateKey(now)
 const next=preferences.events.filter(e=>e.date>=today).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,3)
 return '<div class="notificationPanel"><div class="notificationHead"><strong>Notifications</strong>'+cmd('clearAlerts','Clear All','class="btn" '+(preferences.alerts.length?'':'disabled'))+'</div><div class="alerts">'+(preferences.alerts.map(alertRow).join('')||'<p>No new notifications</p>')+'</div><div class="todayBlock">'+cmd('launch:calendar','<b>'+now.toLocaleString('en-US',{weekday:'long',month:'long',day:'numeric'})+'</b>'+monthGrid(today,true),'class="widgetMonth"')+next.map(e=>cmd('calendarEvent:'+e.id,'<span>'+e.time+' · '+(e.date===today?'Today':e.date)+'</span><b class="ell">'+esc(e.text)+'</b>','class="upcoming"')).join('')+'</div>'+row('pref:notifications','Notification Settings…')+'</div>'
}
function refreshNotifications(){
 $('#clock')?.classList.toggle('unread',!!preferences.unread&&!preferences.quiet)
 if($('.notificationPanel',pop))pop.innerHTML=notificationHTML()
}
actions.calendarEvent=id=>{
 const e=preferences.events.find(e=>e.id===Number(id))
 if(e)day=e.date
 launch('calendar');builders.calendar()
}
actions.dismiss=id=>{
 preferences.alerts=preferences.alerts.filter(a=>a.id!==Number(id))
 if(!preferences.alerts.length)preferences.unread=false
 $('#banner').hidden=true;persist();refreshNotifications()
}
actions.readAlert=id=>{
 const item=preferences.alerts.find(a=>a.id===+id)
 $('#banner').hidden=true
 if(item){hidePop();if(!installed(item.app))launch('store');else dispatch(item.route)}
}
actions.clearAlerts=()=>{
 preferences.alerts=[];preferences.unread=false;$('#banner').hidden=true;persist();refreshNotifications()
}
actions.testAlert=()=>alertUser('settings','Cove OS','Your notifications appear here.','pref:notifications')
function scheduleAlerts(){
 function check(){
   const now=new Date(),today=dateKey(now)
   for(const e of preferences.events){
     const key=e.date+e.time
     if(e.fired===key||e.date!==today||+new Date(e.date+'T'+e.time)>now.getTime())continue
     e.fired=key;alertUser('calendar',e.time+' · Calendar',e.text,'calendarEvent:'+e.id)
   }
   for(const t of preferences.tasks){
     if(t.done||!t.date||t.date>today||t.fired===t.date)continue
     t.fired=t.date;alertUser('tasks',t.date===today?'Due today':'Overdue',t.text)
   }
 }
 refreshNotifications();check();setInterval(check,15000)
}
actions.panel=(k,el)=>{
 if(k==='settings')return popup(el,controlHTML())
 $('#banner').hidden=true
 preferences.unread=false;persist();refreshNotifications()
 popup(el,notificationHTML())
}
actions.desktopMenu=()=>popupAt(innerWidth/3,34,spacesMenu())
actions.changes=()=>dialogBox('<div class="about">'+art('cove')+'<h2>Cove OS 1.6</h2><p>Open File → Browse Versions to recover earlier work. Back up your preferences in Settings → Storage.</p><p>Drag a Browser or Code tab to the desktop to give it its own window. Choose Window → Save Window Layout and find it later with Spotlight.</p><p>In Files, press F6 and use arrow keys to navigate. Space previews a file and F2 renames it. See Help → Keyboard Shortcuts.</p><p>Press ⌘K for Spotlight. Try 12 km to mi or search for a file. Use Space in Files for Quick Look, then use arrow keys to browse.</p><p>Right-click the desktop to edit widgets. Play Tides in Player and use the speaker in the menu bar to adjust the volume.</p>'+cmd('quitDialog','Done','class="btn primary"')+'</div>')
