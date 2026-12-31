// All installable tools ship in this file. Installing makes the tool available
// in Launchpad, Files, Spotlight and Terminal, without downloading executable code.
Object.assign(glyphs,{
 store:['#48d5ff','#065cee','<g fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 36H81L86 77Q86 84 79 84H21Q14 84 14 77ZM35 39V29A15 15 0 0 1 65 29V39M50 48V70M38 59L50 71L62 59"/></g>'],
 convert:['#57deb8','#078577','<path d="M17 36H80L62 18M83 64H20L38 82" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>'],
 focus:['#ff9462','#ef3557','<circle cx="50" cy="54" r="31" stroke="white" fill="none" stroke-width="7"/><path d="M44 12H56M50 55L66 40" stroke="white" stroke-width="8" stroke-linecap="round"/>'],
 textkit:['#b698ff','#6431de','<rect x="19" y="14" width="62" height="73" rx="8" fill="#fff"/><path d="M33 31H67M50 31V56M34 69H66" stroke="#8145e6" stroke-width="7" stroke-linecap="round"/>']
})
const listing={
 convert:'Convert distances, weights, temperatures, storage and more.',
 focus:'Set a work interval, take a break and count completed sessions.',
 textkit:'Clean up lines, change case and save the result to Files.',
 code:'Write scripts, search a project and run code in Terminal.',
 photos:'Pick favorites and watch a slideshow.',
 stickies:'Keep a note above your work.',
 browser:'Restore tabs and organize bookmarks.',
 python:'Run local scripts and plot results.',
 player:'Play movies and audio offline.',
 files:'Organize your documents and folders.'
}
let storePage='discover',storeFilter=''
builders.store=()=>{
 const c=content('store')
 title('store','')
 toolbar('store',tool('storePage:discover','home','Discover')+'<b>App Store</b><span class="spacer"></span><input class="entry" type="search" aria-label="Search App Store" placeholder="Search" id="storeSearch">')
 c.innerHTML='<aside>'+[['discover','grid','Discover'],['library','stack','Installed'],['tools','plus','Get Apps']].map(([k,i,l])=>cmd('storePage:'+k,sym(i)+l)).join('')+'<span class="spacer"></span><small>On this device<br>Works offline</small></aside><main id="storePage"></main>'
 const input=$('#storeSearch')
 input.value=storeFilter;input.oninput=()=>{storeFilter=input.value;storeRender()}
 storeRender()
}
function storeRender(){
 if(!win('store'))return
 const page=$('#storePage'),q=storeFilter.trim().toLowerCase()
 const library=storePage==='library',discover=storePage==='discover'&&!q
 const available=library?applications():discover?[...additions,'code','photos','stickies','player','python','browser']:q?appIds:additions
 const list=available.filter(id=>(apps[id][0]+' '+(listing[id]||'')).toLowerCase().includes(q))
 const card=id=>'<div class="storeApp">'+art(id)+'<div><b>'+apps[id][0]+'</b><small>'+(listing[id]||'Included with Cove')+'</small></div>'+cmd(installed(id)?'launch:'+id:'install:'+id,installed(id)?'Open':'Get','class="storeGet" aria-label="'+(installed(id)?'Open ':'Get ')+apps[id][0]+'"')+
 (additions.includes(id)&&installed(id)?tool('removeApp:'+id,'trash','Remove '+apps[id][0]):'')+'</div>'
 for(const b of $$('#win-store aside button'))b.classList.toggle('chosen',b.dataset.do==='storePage:'+storePage)
 page.innerHTML=(discover?'<div class="storeHero"><div><small>FEATURED</small><h1>Focus Timer</h1><p>Set aside time for one thing.</p>'+cmd(installed('focus')?'launch:focus':'install:focus',installed('focus')?'Open':'Get','class="storeGet"')+'</div><div class="storeOrbit">'+art('focus')+'</div></div>':'')+
 '<h2>'+(q?'Search results':library?'Installed on this desktop':discover?'Tools for your desktop':'Optional apps')+'</h2>'+
 '<div class="storeGrid">'+(list.map(card).join('')||'<p>No matching apps.</p>')+'</div><p class="storeFoot">Apps are bundled with Cove. Get adds them to Launchpad on this device.</p>'
}
actions.storePage=k=>{storePage=k;storeFilter='';$('#storeSearch').value='';storeRender();$('#storePage').scrollTop=0}
actions.install=id=>{
 if(!additions.includes(id)||installed(id))return
 preferences.installed=[...(preferences.installed||[]),id]
 if(!persist()){preferences.installed.pop();return}
 storeRender();drawFiles();toast(apps[id][0]+' added to Launchpad')
}
actions.removeApp=id=>{
 if(!additions.includes(id)||!installed(id))return
 dialogBox('<h2>Remove '+apps[id][0]+'?</h2><p>This closes the app and removes it from Launchpad. Files and saved preferences stay on this device.</p><div class="actions">'+cmd('quitDialog','Cancel','class="btn"')+cmd('confirmRemove:'+id,'Remove','class="btn primary"')+'</div>')
}
actions.confirmRemove=id=>{
 if(!additions.includes(id))return
 dialog.close()
 if(id==='focus')Object.assign(focusClock,{until:0,left:focusClock.length})
 closeApp(id)
 preferences.installed=preferences.installed.filter(x=>x!==id)
 if(preferences.pins)preferences.pins=preferences.pins.filter(x=>x!==id)
 updateDock();drawFiles();storeRender()
}
// IDs match the dimensions and scales in units.blood.
const units={
 Distance:{km:10,m:11,cm:12,mm:13,mi:14,ft:15,in:16},
 Mass:{kg:20,g:21,lb:22,oz:23},
 Temperature:{C:30,F:31,K:32},
 Time:{h:40,min:41,s:42,ms:43,days:44},
 Storage:{B:50,KB:51,MB:52,GB:53,KiB:54,MiB:55,GiB:56},
 Speed:{'km/h':60,mph:61,'m/s':62}
}
function convertUnits(value,from,to){
 const group=Object.values(units).find(u=>Object.hasOwn(u,from)&&Object.hasOwn(u,to))
 if(group)return core.convert_unit(value,group[from],group[to])
}
builders.convert=()=>{
 const c=content('convert')
 c.innerHTML='<div class="unitPad"><select aria-label="Measurement" id="measure">'+Object.keys(units).map(k=>'<option>'+k+'</option>').join('')+'</select><label><input type="number" aria-label="Amount" value="1" step="any"><select aria-label="From"></select></label>'+tool('flipUnits','swap','Swap units')+'<label><output></output><select aria-label="To"></select></label></div>'
 const [kind,a,b]=$$('select',c),n=$('input',c)
 const update=()=>{
   const result=convertUnits(+n.value,a.value,b.value)
   $('output',c).textContent=n.value&&Number.isFinite(result)?+result.toPrecision(10):'—'
 }
 const load=()=>{
   a.innerHTML=b.innerHTML=Object.keys(units[kind.value]).map(k=>'<option>'+k+'</option>').join('')
   b.value=kind.value==='Distance'?'mi':b.options[1].value;update()
 }
 actions.flipUnits=()=>{const old=a.value;a.value=b.value;b.value=old;update()}
 kind.onchange=load;a.onchange=b.onchange=n.oninput=update;load()
}
const focusClock={work:true,length:1500,left:1500,until:0}
function tickFocus(){
 const f=focusClock
 if(f.until){
   f.left=Math.max(0,Math.ceil((f.until-Date.now())/1000))
   if(!f.left){
     f.until=0
     if(f.work)preferences.focusCount=(preferences.focusCount||0)+1
     alertUser('focus',f.work?'Focus complete':'Break complete',f.work?'Take a short break.':'Ready for another session.')
     if(win('focus'))builders.focus()
   }
 }
 const timer=$('#focusTime')
 if(timer){
   timer.textContent=playbackTime(f.left)
   timer.style.setProperty('--progress',(f.left/f.length*360)+'deg')
 }
}
builders.focus=()=>{
 const c=content('focus'),f=focusClock
 c.innerHTML='<div class="focusPad"><div class="segments">'+[25,5,15].map(n=>cmd('duration:'+n,(n===25?'Focus':n===5?'Short break':'Long break'),'class="'+(f.length===60*n?'on':'')+'"')).join('')+'</div><output id="focusTime"></output><div class="flex">'+cmd('startFocus',f.until?'Pause':f.left!==f.length&&f.left?'Resume':'Start','class="btn primary"')+cmd('duration:'+(f.length/60),'Reset','class="btn"')+'</div><small>'+(preferences.focusCount||0)+' focus sessions completed</small></div>'
 tickFocus()
}
actions.duration=n=>{Object.assign(focusClock,{work:+n===25,length:60*n,left:60*n,until:0});builders.focus()}
actions.startFocus=()=>{
 const f=focusClock
 if(f.until){tickFocus();f.until=0}
 else f.until=Date.now()+1000*(f.left||f.length)
 builders.focus()
}
builders.textkit=()=>{
 const c=content('textkit')
 c.innerHTML='<div class="textPad"><div>'+['Sentence case','Uppercase','Lowercase','Trim lines','Unique lines','Sort lines'].map((s,i)=>cmd('cleanText:'+i,s,'class="btn"')).join('')+'</div><textarea placeholder="Paste or type text" aria-label="Text to edit"></textarea><div><small></small><span class="spacer"></span>'+cmd('textNote','Save to Files…','class="btn primary"')+'</div></div>'
 const field=$('textarea',c)
 const change=()=>{$('small',c).textContent=field.value.length+' characters · '+(field.value.trim().match(/\S+/g)||[]).length+' words';preferences.draftText=field.value;persist()}
 field.value=preferences.draftText||'';field.oninput=change;change()
 actions.cleanText=i=>{
   const t=field.value,lines=t.split('\n')
   field.value=[()=>t.toLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu,s=>s.toUpperCase()),()=>t.toUpperCase(),()=>t.toLowerCase(),()=>lines.map(l=>l.trim()).join('\n'),()=>[...new Set(lines)].join('\n'),()=>lines.sort((a,b)=>a.localeCompare(b)).join('\n')][i]()
   change()
 }
 actions.textNote=()=>ask('Save to Documents','Cleaned text.txt',name=>revealFile(addFile(name,field.value,'txt','docs')))
}
