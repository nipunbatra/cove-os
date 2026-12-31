// The Browser owns tab state. Remote documents never receive the desktop bridge.
let browserSerial=0
const webURL=value=>{
 try{
   const u=new URL(value)
   if(u.protocol==='https:'&&!u.username&&!u.password&&u.hostname)return u
 }catch{}
}
const currentBrowser=()=>family(active)==='browser'?active:'browser'
actions.newTab=()=>{const id=currentBrowser(),existing=win(id);launch(id);if(existing||$('.webAddress input',win(id)).value)actions.webNew()}
actions.location=()=>{launch(currentBrowser());actions.webLocation()}
function openInBrowser(value,id=currentBrowser()){
 const hadTab=!!win(id)
 launch(id)
 if(hadTab||$('.webAddress input',win(id)).value)actions.webNew()
 actions.webGo(value)
}
builders.browser=(id='browser')=>{
 const pane=content(id),root=win(id),tabs=[],handlers={},state=extra.get(id)
 const suffix=state?'-'+id:''
 const quick=[
   ['Wikipedia','https://en.wikipedia.org/wiki/Main_Page','W','#fcfcff','#30333b'],
   ['Blood','https://blood-lang.org/','B','#c83541','white'],
   ['Gutenberg','https://www.gutenberg.org/','G','#197ceb','white'],
   ['Finch HTML','','','transparent','']
 ]
 let tab,lastRect='',raf,fallback,observer,resize
 // Retain navigation metadata only. No page content, form values or cookies.
 const sessionKey=scope+'.browser'+suffix
 const tabStorage=()=>state?sessionStorage:localStorage
 const closed=[]
 let lastSession='',warned=false
 function remember(){
   if(!tab||preferences.restoreTabs===false||saveProblem==='conflict')return
   const active=tabs.indexOf(tab),start=Math.max(0,active-23)
   const data={active:active-start,tabs:tabs.slice(start,start+24).map(t=>{
     const from=Math.max(0,t.index-19)
     return {index:t.index-from,pages:t.pages.slice(from,from+20)}
   })}
   try{
     const value=JSON.stringify(data)
     if(value!==lastSession){tabStorage().setItem(sessionKey,value);lastSession=value}
   }catch{if(!warned)toast('Browser session could not be saved.');warned=true}
 }
 function restore(){
   if(preferences.restoreTabs===false)return false
   let session
   try{session=JSON.parse(tabStorage().getItem(sessionKey))}catch{return false}
   if(!Array.isArray(session?.tabs)||!session.tabs.length)return false
   for(const t of session.tabs.slice(0,24)){
     if(!Array.isArray(t?.pages)||!t.pages.length)continue
     const pages=t.pages.slice(0,20).map(p=>{
       if(typeof p?.url==='string'&&webURL(p.url))return {url:p.url,name:String(p.name||label(p.url)).slice(0,120)}
       if(typeof p?.query==='string')return {query:p.query,name:p.query}
       return {name:'Start Page'}
     })
     addTab(pages,Number.isInteger(t.index)&&pages[t.index]?t.index:0)
   }
   if(!tabs.length)return false
   select(tabs[session.active]||tabs[0])
   return true
 }
 const history=()=>preferences.visited||[]
 const marks=()=>preferences.bookmarks||[]
 const post=(browser,t,params={})=>native?.postMessage({browser,id:t?.id,...params})
 const duck=q=>'https://duckduckgo.com/?q='+encodeURIComponent(q)
 const link=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+sym('external')+'</a>'
 const label=url=>webURL(url)?.hostname.replace(/^www\./,'')||'Start Page'
 const currentPage=t=>t.pages[t.index]
 const visit=(url,name)=>{
   if(!webURL(url)||url.length>2048)return
   preferences.visited=[{url,name:name.slice(0,120)},...history().filter(d=>d.url!==url)].slice(0,100)
   persist()
   for(const host of tabHosts.values())host.refreshHistory?.()
 }
 title(id,'')
 toolbar(id,tool('webLibrary','sidebar','Bookmarks and history')+tool('webBack','left','Back')+tool('webForward','right','Forward')+tool('webHome','home','Start page')+
   '<form class="webAddress">'+sym('search')+'<input aria-label="Search or enter website" id="webURL'+suffix+'"  autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="4096" placeholder="'+(native?'Search the web or enter website':'Search Wikipedia or enter website')+'" >'+
   cmd('webReload',sym('reload'),'type="button" class="tool" aria-label="Reload" title="Reload"')+'</form>'+
   tool('webMark','bookmark','Bookmark this page')+tool('webNew','plus','New tab'))
 pane.innerHTML='<div class="webTabs"></div><div class="webViewport"></div><aside class="webLibrary" hidden></aside>'
 const bar=$('.webAddress input',root),strip=$('.webTabs',pane),stage=$('.webViewport',pane),library=$('.webLibrary',pane)
 const button=k=>$('[data-do="web'+k+'"]',root)
 const byId=id=>tabs.find(t=>t.id===Number(id))
 function controls(updateAddress=false){
   remember()
   const p=currentPage(tab)
   if(updateAddress)bar.value=p.url||p.query||''
   strip.innerHTML=tabs.map(t=>'<div draggable="true" class="webTab '+(tab===t?'selected':'')+'">'+cmd('webTab:'+t.id,sym(t.loading?'clock':'globe')+'<span class="ell">'+esc(currentPage(t).name)+'</span>','aria-pressed="'+(tab===t)+'"')+tool('webClose:'+t.id,'close','Close tab')+'</div>').join('')
   $('.selected',strip)?.scrollIntoView({block:'nearest',inline:'nearest'})
   button('Back').disabled=!tab.index&&!tab.back
   button('Forward').disabled=tab.index===tab.pages.length-1&&!tab.forward
   button('Mark').disabled=!p.url
   const marked=marks().some(x=>x.url===p.url)
   button('Mark').classList.toggle('saved',marked)
   button('Mark').setAttribute('aria-pressed',marked)
   button('Mark').title=marked?'Remove bookmark':'Bookmark this page'
   const stop=tab.loading
   button('Reload').innerHTML=sym(stop?'close':'reload')
   button('Reload').title=stop?'Stop loading':'Reload'
   button('Reload').setAttribute('aria-label',button('Reload').title)
   if(!library.hidden)drawLibrary()
   schedule()
 }
 function start(t){
   const favorites=quick.map(([name,url,letter,bg,color],i)=>{
     const tile='<i style="background:'+bg+';color:'+color+'">'+(letter||art('finch'))+'</i>'+name
     if(!native&&url==='https://blood-lang.org/')return '<a title="Open Blood in a new tab" href="'+url+'" target="_blank" rel="noopener noreferrer">'+tile+sym('external')+'</a>'
     return cmd(url?'webQuick:'+i:'launch:finch',tile)
   }).join('')
   const list=marks().slice(0,8).map(({url,name},i)=>cmd('webBookmark:'+i,sym('bookmark')+'<span class="ell">'+esc(name)+'</span>','title="'+esc(url)+'"')).join('')
   t.el.innerHTML='<div class="startView"><div><h2>Favorites</h2><div class="webFav">'+favorites+'</div>'+(list?'<h2>Bookmarks</h2><div class="webMarks">'+list+'</div>':'')+'<h2>Reading List</h2><div class="readList">'+
    cmd('webRead:Yosemite_National_Park','<i></i><span>Yosemite National Park<small>Wikipedia</small></span>')+
    cmd('webRead:Pacific_Ocean','<i></i><span>Pacific Ocean<small>Wikipedia</small></span>')+'</div></div></div>'
   const photos=$$('.readList i',t.el)
   photos.forEach((el,i)=>el.style.backgroundImage=wallAssets.get(i?'pacific':'valley'))
 }
 function drawLibrary(){
   const bookmarks=library.dataset.mode!=='history',list=bookmarks?marks():history()
   library.innerHTML='<div class="flex">'+cmd('webLibrary:marks','Bookmarks','class="'+(bookmarks?'chosen':'')+'"')+cmd('webLibrary:history','History','class="'+(bookmarks?'':'chosen')+'"')+tool('webLibrary','close','Hide sidebar')+'</div>'+
    (list.map(({url,name},i)=>'<div class="webEntry">'+cmd((bookmarks?'webBookmark:':'webVisit:')+i,'<b class="ell">'+esc(name)+'</b><small class="ell">'+esc(url)+'</small>','title="'+esc(url)+'"')+tool('webForget:'+i,'close','Remove')+'</div>').join('')||'<p>'+(bookmarks?'Use the bookmark button to save a page.':'No recent sites.')+'</p>')+
    (!bookmarks&&list.length?cmd('webClear','Clear History','class="btn"'):'')+
    '<div class="tabPrefs">'+(closed.length?cmd('webReopen','Reopen Closed Tab','class="btn"'):'')+
    '<label><input type="checkbox" id="restoreTabs'+suffix+'"  '+(preferences.restoreTabs===false?'':'checked')+'> Restore tabs on launch</label></div>'
   $('input',library).onchange=e=>{
     preferences.restoreTabs=e.target.checked;persist()
     if(!preferences.restoreTabs)try{localStorage.removeItem(scope+'.browser')}catch{}
     for(const host of tabHosts.values())host.preference?.()
   }
 }
 function select(t){
   tab=t
   for(const item of tabs)item.el.hidden=item!==t
   library.hidden=true
   if(t.pending){t.pending=false;render(t)}else controls(true)
 }
 function addTab(pages,index){
   const el=document.createElement('div')
   el.className='webPage'
   stage.append(el)
   const t={id:++browserSerial,el,pages,index,pending:true}
   tabs.push(t);return t
 }
 function newTab(){
   select(addTab([{name:'Start Page'}],0))
   if(!resuming)bar.focus()
 }
 function release(t){
   clearTimeout(t.timer)
   t.request?.abort();t.request=null
   t.loading=t.live=t.back=t.forward=false
   t.el.replaceChildren()
   lastRect=''
   post('close',t)
 }
 function done(t){
   t.loading=false;clearTimeout(t.timer)
   if(tabs.includes(t))controls()
 }
 function warning(t,heading,info,url){
   t.el.innerHTML='<div class="webWarning">'+sym('globe')+'<h2>'+esc(heading)+'</h2><p>'+esc(info)+'</p>'+(url?link(url,'Open in new tab'):'')+'</div>'
   done(t)
 }
 async function search(t,q){
   const request=t.request=new AbortController()
   t.el.innerHTML='<div class="webResults"><h2>'+esc(q)+'</h2>'+link(duck(q),'Search the web with DuckDuckGo')+'<h3>Wikipedia</h3><div role="status">Looking for articles…</div></div>'
   const out=$('[role=status]',t.el)
   t.timer=setTimeout(()=>request.abort(),10000)
   try{
     const api='https://en.wikipedia.org/w/api.php?action=opensearch&search='+encodeURIComponent(q)+'&limit=8&origin=*&format=json'
     const res=await fetch(api,{credentials:'omit',referrerPolicy:'no-referrer',signal:request.signal})
     if(!res.ok)throw Error()
     const [,names,,urls]=await res.json()
     t.results=urls
     out.innerHTML=names.map((name,i)=>cmd('webResult:'+i,esc(name)+sym('right'))).join('')||'No matching articles. Try another term or search the web above.'
   }catch{out.textContent='Couldn’t reach Wikipedia. Check your connection or use the web search above.'}
   if(t.request===request)done(t)
 }
 function render(t){
   release(t)
   const {url,name,query}=currentPage(t)
   t.loading=!!(url||query)
   if(!url&&query)search(t,query)
   else if(!url)start(t)
   else if(native){
     t.live=true
     t.el.innerHTML='<div class="nativeSite">'+sym('globe')+'<strong>'+esc(label(url))+'</strong><small>Click to return to the page</small></div><div class="webFoot">Cove Browser<span class="spacer"></span>'+cmd('webOutside','Open in default browser '+sym('external'))+'</div>'
     post('open',t,{url})
   }else{
     visit(url,name)
     if(/(^|\.)(blood-lang\.org|github\.com|google\.com|google\.co\.in|www\.w3\.org|duckduckgo\.com|developer\.mozilla\.org|accounts\.google\.com|youtube\.com|chatgpt\.com)$/i.test(webURL(url).hostname)){
       warning(t,label(url),'This site works best in its own tab. Your Cove desktop will stay open.',url)
     }else{
       t.el.innerHTML='<div class="webFoot"><span class="ell">Some sites block embedding. The address above is the original link.</span>'+link(url,'Open in new tab')+'</div>'
       const frame=document.createElement('iframe')
       frame.title=name
       // Wikipedia's no-script article layout works without cookie access.
       const wiki=webURL(url).hostname.endsWith('.wikipedia.org')
       frame.setAttribute('sandbox',wiki?'allow-forms allow-popups':'allow-forms allow-scripts allow-popups')
       frame.referrerPolicy='no-referrer'
       frame.onload=()=>{if(frame.isConnected)done(t)}
       frame.src=url
       t.el.prepend(frame)
       t.timer=setTimeout(()=>done(t),15000)
     }
   }
   controls(true)
 }
 function push(p){
   library.hidden=true
   tab.pages.splice(++tab.index,Infinity,p)
   if(tab.pages.length>75){tab.pages.shift();tab.index--}
   render(tab)
 }
 function go(value){
   const raw=value.trim()
   if(!raw)return handlers.webHome()
   const isScheme=/^[a-z][a-z\d+.-]*:/i.test(raw)&&!/^([\w-]+\.)+[\w-]+:\d+/.test(raw)
   if(!isScheme&&!/^(\[[\da-f:]+\]|localhost|[^\s/?#]+\.[^\s/?#]+)([:/?#]|$)/i.test(raw)){
     if(!native)return push({query:raw,name:raw})
     return go(duck(raw))
   }
   const url=webURL(isScheme?raw:'https://'+raw)
   if(!url){bar.select();toast('Enter an HTTPS address without a username or password.');return}
   push({url:url.href,name:label(url.href)})
 }
 bar.form.onsubmit=e=>{e.preventDefault();bar.blur();go(bar.value)}
 bar.onfocus=()=>bar.select()
 bar.onkeydown=e=>{if(e.key==='Escape'){controls(true);bar.blur()}}
 handlers.webGo=go
 handlers.webNew=newTab
 handlers.webLocation=()=>{bar.focus();bar.select()}
 handlers.webTab=id=>select(byId(id))
 handlers.webClose=(key,moving)=>{
   const t=key?byId(key):tab,i=tabs.indexOf(t)
   if(i===-1)return
   if(tabs.length===1){
     try{tabStorage().removeItem(sessionKey)}catch{}
     return closeApp(id)
   }
   if(moving!==true){closed.unshift({pages:t.pages,index:t.index});closed.length=Math.min(10,closed.length)}
   release(t);t.el.remove();tabs.splice(i,1)
   select(t===tab?tabs[Math.min(i,tabs.length-1)]:tab)
 }
 handlers.webReopen=()=>{
   const t=closed.shift()
   if(t)select(addTab(t.pages,t.index))
   else toast('No recently closed tabs.')
 }
 handlers.webHome=()=>push({name:'Start Page'})
 handlers.webQuick=i=>go(quick[i][1])
 handlers.webRead=slug=>go('https://en.wikipedia.org/wiki/'+slug)
 handlers.webResult=i=>go(tab.results[i])
 handlers.webVisit=i=>go(history()[i].url)
 handlers.webBookmark=i=>go(marks()[i].url)
 handlers.webLibrary=mode=>{
   library.hidden=!mode&&!library.hidden
   if(mode)library.dataset.mode=mode
   if(!library.hidden)drawLibrary()
   schedule()
 }
 function refreshLibrary(){
   persist()
   for(const host of tabHosts.values())host.refresh?.()
 }
 handlers.webForget=i=>{
   const list=library.dataset.mode==='history'?history():marks()
   list.splice(+i,1);refreshLibrary()
 }
 handlers.webClear=()=>{
   preferences.visited=[]
   if(!win('browser'))try{localStorage.removeItem(scope+'.browser')}catch{}
   for(const host of tabHosts.values())host.clearHistory?.()
   persist()
 }
 handlers.webMark=()=>{
   const {url,name}=currentPage(tab)
   if(!url)return
   const list=marks(),index=list.findIndex(m=>m.url===url)
   if(index<0)list.unshift({url,name})
   else list.splice(index,1)
   preferences.bookmarks=list;refreshLibrary()
   toast(index<0?'Bookmark added':'Bookmark removed')
 }
 handlers.webBack=()=>{if(tab.back)post('back',tab);else if(tab.index){tab.index--;render(tab)}}
 handlers.webForward=()=>{if(tab.forward)post('forward',tab);else if(tab.index<tab.pages.length-1){tab.index++;render(tab)}}
 handlers.webReload=()=>{
   if(tab.live)return post(tab.loading?'stop':'reload',tab)
   if(tab.loading){release(tab);warning(tab,'Loading stopped','Choose Reload to try again.');return}
   render(tab)
 }
 handlers.webOutside=()=>post('external',tab,{url:currentPage(tab).url})
 // Native pages use independent WKWebViews positioned over the reserved area.
 // Hide the layer during Mission Control and whenever another window covers it.
 function align(){
   const el=tab.live&&$('.nativeSite',tab.el)
   let message={browser:'hide'}
   if(el&&!resizingPair&&!root.hidden&&overview.hidden&&pop.hidden&&library.hidden&&!dialog.open&&!drag){
     const {x,y,width,height}=el.getBoundingClientRect()
     const blocked=$$('.window:not([hidden]),#banner:not([hidden]),#dock,#notice:not([hidden])').some(other=>{
       if(other===root||other.classList.contains('window')&&+other.style.zIndex<+root.style.zIndex)return false
       const r=other.getBoundingClientRect()
       return r.right>x&&r.left<x+width&&r.top<y+height&&r.bottom>y
     })
     if(!blocked&&height>0)message={browser:'show',id:tab.id,x,y,width,height}
   }
   const key=JSON.stringify(message)
   if(lastRect!==key){lastRect=key;native.postMessage({...message,owner:id})}
 }
 function schedule(){
   if(!native)return
   cancelAnimationFrame(raf);raf=requestAnimationFrame(align)
   clearTimeout(fallback);fallback=setTimeout(align,350)
 }
 let event
 if(native){
   observer=new MutationObserver(schedule)
   observer.observe(desk,{attributes:true,childList:true,subtree:true,attributeFilter:['style','hidden','class']})
   for(const node of [document.body,dialog,pop,$('#banner'),$('#notice'),dock])observer.observe(node,{attributes:true})
   resize=new ResizeObserver(schedule);resize.observe(stage)
   event=msg=>{
     const t=byId(msg.id)
     if(!t?.live)return
     if(msg.focused){if(!root.hidden&&tab===t&&active!==id&&overview.hidden&&!dialog.open){hidePop();send(id,0)}return}
     if(msg.newTab&&webURL(msg.newTab))return openInBrowser(msg.newTab,id)
     if(msg.error){
       release(t);warning(t,'Couldn’t open this page',msg.error)
       $('.webWarning',t.el).insertAdjacentHTML('beforeend',cmd('webOutside','Open in default browser','class="btn"'))
       return
     }
     const p=currentPage(t)
     if(webURL(msg.url))p.url=msg.url
     p.name=msg.title?.slice(0,120)||label(p.url)
     t.back=msg.back;t.forward=msg.forward;t.loading=msg.loading
     if(!msg.loading)visit(p.url,p.name)
     $('.nativeSite strong',t.el).textContent=label(p.url)
     controls(t===tab&&document.activeElement!==bar)
   }
 }
 function destroy(){
   observer?.disconnect();resize?.disconnect();cancelAnimationFrame(raf);clearTimeout(fallback)
   for(const t of tabs)release(t)
   if(state)try{tabStorage().removeItem(sessionKey)}catch{}
 }
 registerTabs(id,{
   strip,destroy,event,
   pick:key=>key?byId(key):tab,
   receive(item,fresh){
     if(fresh&&!restored){for(const t of tabs){release(t);t.el.remove()}tabs.length=0}
     select(addTab(item.pages.map(p=>({...p})),item.index))
   },
   drop:item=>handlers.webClose(item.id,true),
   clearHistory(){
     closed.length=0
     for(const t of tabs){t.pages=[currentPage(t)];t.index=0}
     controls()
   },
   refreshHistory(){if(!library.hidden&&library.dataset.mode==='history')drawLibrary()},
   refresh(){
     for(const t of tabs)if(!currentPage(t).url&&!currentPage(t).query)start(t)
     controls()
   },
   preference(){
     lastSession=''
     if(preferences.restoreTabs)remember()
     else try{tabStorage().removeItem(sessionKey)}catch{}
     if(!library.hidden)drawLibrary()
   }
 },handlers)
 const restored=!state?.fresh&&restore()
 if(!restored)newTab()
 if(state)delete state.fresh
}
document.addEventListener('keydown',e=>{
 if(family(active)!=='browser'||dialog.open||!overview.hidden||!(e.ctrlKey||e.metaKey))return
 const key=e.shiftKey&&e.key.toLowerCase()==='t'?'webReopen':({l:'webLocation',t:'webNew',w:'webClose',r:'webReload',d:'webMark','[':'webBack',']':'webForward'})[e.key.toLowerCase()]
 if(key){e.preventDefault();dispatch(key)}
})
