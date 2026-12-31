// Keep window-local handlers, editors and native views out of sessionStorage.
const tabHosts=new Map()
const tabApp=id=>['browser','code'].includes(family(id))
function registerTabs(id,host,handlers){
 tabHosts.set(id,{...host,handlers})
 for(const op of Object.keys(handlers)){
   const app=family(id)
   actions[op]=(...args)=>{
     const key=family(active)===app?active:app
     return tabHosts.get(key)?.handlers[op](...args)
   }
 }
 const strip=host.strip
 strip.oncontextmenu=e=>{
   const tab=e.target.closest('.webTab,.sourceTab')
   if(!tab)return
   e.preventDefault()
   const key=$('button',tab).dataset.do.split(':')[1]
   const rect=tab.getBoundingClientRect()
   popupAt(e.clientX||rect.left,e.clientY||rect.bottom,tabOptions(id,key))
 }
 strip.ondragstart=e=>{
   const tab=e.target.closest('.webTab,.sourceTab')
   if(!tab)return
   draggedTab={id,key:$('button',tab).dataset.do.split(':')[1]}
   e.dataTransfer.setData('text/cove-tab',id)
   e.dataTransfer.effectAllowed='move'
   document.body.classList.add('movingTab')
 }
 strip.ondragend=clearTabDrag
}
function tabOptions(id,key=''){
 const targets=runningApps().filter(other=>other!==id&&family(other)===family(id))
 return row('detach:'+key,'Move Tab to New Window')+targets.map(other=>row('detach:'+key+':'+other,'Move Tab to '+apps[other][0])).join('')
}
function newTabWindow(app,item){
 const id=ids.find(k=>family(k)===app&&!win(k)&&k!==app)||(!win(app)?app:null)
 if(!id)return toast('Close one of the four '+apps[app][0]+' windows first.')
 if(id!==app)extra.set(id,{fresh:true})
 launch(id)
 if(item)tabHosts.get(id).receive(item,true)
 saveWindows()
 return id
}
function moveTab(id,key,target){
 const source=tabHosts.get(id),item=source?.pick(key)
 if(!item)return toast('Open a tab first.')
 if(target){
   if(target===id||!tabHosts.has(target)||family(target)!==family(id))return
   launch(target);tabHosts.get(target).receive(item,false)
 }else if(!newTabWindow(family(id),item))return
 source.drop(item)
 saveWindows()
}
actions.detach=(key,_,target)=>moveTab(active,key,target)
let draggedTab
function clearTabDrag(){
 document.body.classList.remove('movingTab')
 draggedTab=null
}
function tabDestination(el){
 const id=el.closest('.window')?.dataset.app
 if(!id)return ''
 if(id!==draggedTab.id&&family(id)===family(draggedTab.id))return id
 return null
}
desk.addEventListener('dragover',e=>{
 if(!draggedTab)return
 e.stopPropagation()
 if(tabDestination(e.target)!==null)e.preventDefault()
},true)
desk.addEventListener('drop',e=>{
 if(!draggedTab)return
 e.preventDefault();e.stopPropagation()
 const {id,key}=draggedTab,target=tabDestination(e.target)
 clearTabDrag()
 if(target!==null)moveTab(id,key,target)
},true)
window.coveBrowserEvent=msg=>{
 for(const host of tabHosts.values())host.event?.(msg)
}
