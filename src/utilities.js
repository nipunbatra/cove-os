// Photos uses the same originals as Preview. Object URLs belong to this
// window and are released when a file disappears or the window closes.
let photoView
const myPhotos=()=>mediaFor('viewer').filter(d=>d.type==='image'||d.type==='png')
function syncPhotos(){photoView?.sync()}
function disposePhotos(){photoView?.destroy();photoView=null}
builders.photos=()=>{
 const c=content('photos'),urls=new Map()
 let favorite=false,currentPhoto=null,timer,signature=''
 const liked=d=>preferences.liked?.includes(d.id)
 const list=()=>myPhotos().filter(d=>!favorite||liked(d))
 const setPhotoView=d=>{stop();currentPhoto=d;paint()}
 function stop(){clearInterval(timer);timer=null}
 function step(delta){
   const all=list()
   if(!all.length)return setPhotoView(null)
   currentPhoto=all[(all.indexOf(currentPhoto)+delta+all.length)%all.length];paint()
 }
 async function load(el){
   const d=mediaById(el.dataset.photo)
   if(!d)return
   try{
     if(!urls.has(d.id)){
       const blob=await mediaBlob(d)
       if(!el.isConnected)return
       if(!urls.has(d.id))urls.set(d.id,URL.createObjectURL(blob))
     }
     el.src=urls.get(d.id)
   }catch{el.alt='Reimport this photo in Files'}
 }
 function paint(){
   const all=list(),d=currentPhoto
   title('photos','')
   const controls=d?tool('photoBack','grid','Library')+tool('photoStep:-1','left','Previous')+tool('photoStep:1','right','Next')+'<b class="ell">'+esc(d.name)+'</b><span class="spacer"></span>'+
     cmd('photoLike',sym('heart'),'class="tool '+(liked(d)?'liked':'')+'" aria-label="Toggle favorite" aria-pressed="'+!!liked(d)+'"')+tool('photoShow',timer?'pause':'play',timer?'Pause slideshow':'Start slideshow')+tool('photoWall','desk','Set wallpaper')+tool('media:'+d.id,'external','Open in Preview'):
     '<b>Photos</b><span class="spacer"></span><div class="photoFilters">'+cmd('photoFilter:all','Library','class="'+(!favorite?'selected':'')+'"')+cmd('photoFilter:liked','Favorites','class="'+(favorite?'selected':'')+'"')+'</div><span class="spacer"></span>'+tool('chooseMedia:photos','plus','Import photos')
   toolbar('photos',controls)
   const tiles=all.map(item=>cmd('photo:'+item.id,'<img data-photo="'+item.id+'" alt="'+esc(item.name)+'">'+(liked(item)?sym('heart'):''),
     'class="photoTile '+(item===d?'active':'')+'" title="'+esc(item.name)+'"')).join('')
   c.innerHTML=d?'<div class="photoFrame"><img data-photo="'+d.id+'" alt="'+esc(d.name)+'"></div><div class="film">'+tiles+'</div>':
    '<div class="gallery">'+(tiles||'<p>Open a photo in Library and click the heart to save a favorite.</p>')+'</div><div class="photoCount">'+all.length+' photo'+(all.length===1?'':'s')+'</div>'
   $$('[data-photo]',c).forEach(load)
   $('.film .active',c)?.scrollIntoView({inline:'nearest',block:'nearest'})
 }
 function sync(){
   const items=myPhotos(),key=JSON.stringify(items.map(d=>[d.id,d.name]))
   if(signature===key)return
   signature=key
   for(const [id,url] of urls)if(!items.some(d=>d.id===id)){URL.revokeObjectURL(url);urls.delete(id)}
   if(!live(currentPhoto)){stop();currentPhoto=null}
   paint()
 }
 photoView={sync,imported:d=>{favorite=false;setPhotoView(d)},destroy(){stop();for(const url of urls.values())URL.revokeObjectURL(url)}}
 actions.photo=id=>setPhotoView(mediaById(id))
 actions.photoFilter=k=>{favorite=k==='liked';paint()}
 actions.photoBack=()=>setPhotoView(null)
 actions.photoStep=k=>step(+k)
 actions.photoWall=()=>setPhoto(currentPhoto)
 actions.photoShow=()=>{if(timer)stop();else timer=setInterval(()=>{if(!win('photos').hidden&&overview.hidden)step(1)},3500);paint()}
 actions.photoLike=()=>{
   const set=new Set(preferences.liked||[])
   if(liked(currentPhoto))set.delete(currentPhoto.id)
   else set.add(currentPhoto.id)
   preferences.liked=[...set];persist()
   if(favorite)setPhotoView(null);else paint()
 }
 win('photos').onkeydown=e=>{
   if(!currentPhoto)return
   if(e.key==='Escape')actions.photoBack()
   if(!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&['ArrowLeft','ArrowRight'].includes(e.key))step(e.key==='ArrowLeft'?-1:1)
 }
 sync()
}

// Stickies are ordinary text documents. The color is metadata associated
// with a file, so editing a sticky in Terminal or Notes updates the board.
const papers={lemon:'#fff0a1',peach:'#ffd6b0',mint:'#c9f0d3',sky:'#c5e5ff',rose:'#ffd2e3'}
const stickyDocs=()=>docs.filter(d=>live(d)&&d.type==='txt'&&d.sticky)
let sticky
function syncSticky(){
 if(!live(sticky))return builders.stickies()
 const input=$('#stickyText')
 if(!input)return
 if(input.value!==sticky.text)input.value=sticky.text
 if(document.activeElement!==$('#stickyName')&&$('#stickyName').value!==sticky.name)$('#stickyName').value=sticky.name
}
builders.stickies=()=>{
 const c=content('stickies')
 title('stickies','')
 sticky=stickyDocs().find(d=>d.id===preferences.activeSticky)||stickyDocs()[0]
 toolbar('stickies',tool('stickyList','list','All stickies')+tool('stickyNew','plus','New sticky')+
   (sticky?tool('stickyReveal','folder','Reveal in Files')+tool('stickyPin','pin','Toggle Keep on Top')+tool('trash:'+sticky.id,'trash','Move to Trash'):''))
 if(!sticky){c.innerHTML='<div class="empty">'+cmd('stickyNew','New Sticky','class="btn"')+'</div>';return}
 c.style.setProperty('--paperColor',papers[sticky.sticky]||papers.lemon)
 c.innerHTML='<input id="stickyName" aria-label="Sticky title" maxlength="90"><textarea id="stickyText" aria-label="Sticky text" placeholder="Write a reminder…"></textarea><footer><small>Saved in Files</small><span class="spacer"></span>'+Object.entries(papers).map(([k,v])=>cmd('paper:'+k,'','aria-label="'+k+'" title="'+k+'" style="background:'+v+'" aria-pressed="'+(sticky.sticky===k)+'"')).join('')+'</footer>'
 $('#stickyText').value=sticky.text;$('#stickyName').value=sticky.name
 $('#stickyName').onblur=()=>{$('#stickyName').value=sticky.name}
 $('#stickyName').oninput=$('#stickyText').oninput=()=>{
   sticky.text=$('#stickyText').value;sticky.name=unique($('#stickyName').value.trim()||'Sticky',inFolder(sticky),sticky.id);sticky.time=Date.now()
   $('small',c).textContent=editedSource(sticky)?'Saved in Files':'Unsaved · export a copy'
   if(win('notes')&&noteID===sticky.id)$('#noteTitle').value=sticky.name
   drawFiles()
 }
 $('.tools [data-do=stickyPin]',win('stickies')).classList.toggle('active',floating.has('stickies'))
}
actions.stickyNew=()=>{
 const d=addFile('Sticky','','txt','docs');d.sticky='lemon'
 actions.sticky(d.id);$('#stickyName').select()
}
actions.sticky=id=>{preferences.activeSticky=+id;persist();builders.stickies()}
actions.stickyPin=()=>{actions.keepAbove();builders.stickies()}
actions.stickyReveal=()=>revealFile(sticky)
actions.stickyList=(_,b)=>popup(b,stickyDocs().map(d=>row('sticky:'+d.id,esc(d.name))).join('')+sep+row('stickyNew','New Sticky'))
actions.paper=k=>{sticky.sticky=k;persist();builders.stickies()}

// Contact cards stay in this profile. Exporting a vCard is always explicit.
const people=()=>preferences.contacts||[]
const initials=name=>name.trim().split(/\s+/).slice(0,2).map(n=>Array.from(n)[0]).join('').toUpperCase()
let contactID,contactQuery=''
const person=()=>people().find(p=>p.id===contactID)
builders.contacts=()=>{
 title('contacts','')
 toolbar('contacts','<b>Contacts</b><span class="spacer"></span>'+tool('addContact','plus','Add contact')+tool('editContact','edit','Edit contact')+tool('vcard','share','Export vCard'))
 const c=content('contacts')
 c.innerHTML='<section class="directory"><input type="search" id="contactQuery" aria-label="Search contacts" placeholder="Search"><div class="contactList"></div></section><section class="person"></section>'
 const search=$('#contactQuery')
 search.value=contactQuery;search.oninput=()=>{contactQuery=search.value;drawContacts()}
 drawContacts()
}
function drawContacts(){
 const matches=people().filter(p=>[p.name,p.email,p.phone,p.company].join(' ').toLowerCase().includes(contactQuery.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name))
 if(!matches.includes(person()))contactID=matches[0]?.id
 const d=person()
 $('.contactList').innerHTML=matches.map(p=>cmd('contact:'+p.id,'<span>'+esc(initials(p.name))+'</span><b class="ell">'+esc(p.name)+'</b>','class="'+(p===d?'sel':'')+'"')).join('')
 $('.person').innerHTML=d?'<div class="contactIcon">'+esc(initials(d.name))+'</div><h2>'+esc(d.name)+'</h2><div class="contactOrg">'+esc(d.company)+'</div>'+
   ['email','phone','notes'].map(k=>d[k]?'<div class="contactField"><small>'+k+'</small>'+esc(d[k])+'</div>':'').join('')+
   '<div class="contactActions">'+cmd('deleteContact','Delete…','class="btn"')+cmd('editContact','Edit','class="btn"')+'</div>':
   '<div class="empty"><div><p>'+(people().length?'No matching contacts.':'Create your first contact.')+'</p>'+cmd('addContact','New Contact','class="btn primary"')+'</div></div>'
 for(const el of $$('#win-contacts .tools [data-do=editContact],#win-contacts .tools [data-do=vcard]'))el.disabled=!d
}
actions.contact=id=>{contactID=+id;drawContacts()}
function contactForm(d){
 const keys=['name','company','email','phone','notes']
 dialogBox('<form id="contactForm"><h2>'+(d?'Edit Contact':'New Contact')+'</h2>'+keys.map(k=>'<label>'+k+'<input class="entry" name="'+k+'" maxlength="'+(k==='notes'?500:120)+'" type="'+(k==='email'?'email':k==='phone'?'tel':'text')+'" '+(k==='name'?'required':'')+' value="'+esc(d?.[k]||'')+'"></label>').join('')+'<div class="actions">'+cmd('quitDialog','Cancel','type="button" class="btn"')+'<button class="btn primary">Save</button></div></form>')
 const form=$('#contactForm')
 form.elements.namedItem('name').focus()
 form.onsubmit=e=>{
   e.preventDefault()
   const fields=Object.fromEntries(new FormData(form))
   if(!fields.name.trim())return form.elements.namedItem('name').focus()
   const card={...fields,name:fields.name.trim(),id:d?.id||Date.now()}
   const previous=people()
   preferences.contacts=[card,...previous.filter(p=>p!==d)]
   if(!persist()){preferences.contacts=previous;return}
   contactID=card.id;contactQuery='';dialog.close();builders.contacts()
 }
}
actions.addContact=()=>contactForm()
actions.editContact=()=>contactForm(person())
actions.deleteContact=()=>dialogBox('<h2>Delete '+esc(person().name)+'?</h2><p>This removes the contact from Cove.</p><div class="actions">'+cmd('quitDialog','Cancel','class="btn"')+cmd('confirmDeleteContact','Delete','class="btn primary"')+'</div>')
actions.confirmDeleteContact=()=>{preferences.contacts=people().filter(p=>p.id!==contactID);persist();dialog.close();drawContacts()}
actions.vcard=()=>{
 const d=person()
 if(!d)return
 const field=s=>s.replace(/[\\,;]/g,'\\$&').replace(/\r?\n/g,'\\n')
 const body=['BEGIN:VCARD','VERSION:3.0','N:;'+field(d.name)+';;;','FN:'+field(d.name),'ORG:'+field(d.company),'EMAIL:'+field(d.email),'TEL:'+field(d.phone),'NOTE:'+field(d.notes),'END:VCARD','']
 download(d.name+'.vcf',body.join('\r\n'))
}

let monitorInterval
builders.monitor=()=>{
 title('monitor','')
 const c=content('monitor')
 toolbar('monitor','<b>Activity Monitor</b><span class="spacer"></span><input id="monitorFilter" type="search" class="entry" aria-label="Filter apps" placeholder="Filter apps">')
 c.innerHTML='<div class="processes"></div><footer></footer>'
 function update(){
   const tasks=runningApps()
   const filtered=tasks.filter(id=>apps[id][0].toLowerCase().includes($('#monitorFilter').value.toLowerCase()))
   const rows=filtered.map(id=>{
     const state=['Closed','Open','Minimized','Hidden'][frame(id)[0]%4],running=!!runtimes[id]?.finish
     const status=running?'Running code':id==='player'&&mediaState.player.video&&!mediaState.player.video.paused?'Playing':state
     const elapsed=Math.floor((Date.now()-Number(win(id).dataset.started))/1000)
     const duration=Math.floor(elapsed/60)+'m '+elapsed%60+'s'
     return '<tr><td>'+cmd('launch:'+id,art(id)+apps[id][0])+'</td><td>'+status+'</td><td>'+cmd('space:'+homeOf(id),'Desktop '+(homeOf(id)+1))+'</td><td>'+duration+'</td><td>'+(running?cmd('endRun:'+id,'Stop','class="btn"'):'')+tool('quit:'+id,'close','Close '+apps[id][0])+'</td></tr>'
   }).join('')
   const table=$('.processes',c)
   if(!table.matches(':hover')||document.activeElement===$('#monitorFilter')||table.dataset.state!==rows.replace(/\d+m \d+s/g,'')){
     table.innerHTML='<table><thead><tr><th>App</th><th>Status</th><th>Location</th><th>Open for</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>'+(filtered.length?'':'<p>No matching apps</p>')
     table.dataset.state=rows.replace(/\d+m \d+s/g,'')
   }else $$('tbody tr',table).forEach((tr,i)=>{
     const elapsed=Math.floor((Date.now()-Number(win(filtered[i]).dataset.started))/1000)
     tr.cells[3].textContent=Math.floor(elapsed/60)+'m '+elapsed%60+'s'
   })
   $('footer',c).textContent=tasks.length+' open apps   ·   '+Object.keys(runtimes).length+' code workers   ·   '+docs.filter(d=>live(d)&&d.type!=='folder').length+' files in Cove'
 }
 $('#monitorFilter').oninput=update;update();monitorInterval=setInterval(update,1000)
}
actions.endRun=id=>stopPython(id)
