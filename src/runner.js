let mp
let size=0
onmessage=async({data:q})=>{
 try{
   size=0
   const output=line=>{
     const text=String(line)
     if(size<65536)postMessage({line:text.slice(0,65536-size)})
     size+=text.length+1
     if(size>65536)throw Error('Output limit exceeded.')
   }
   mp??=await loadMicroPython({heapsize:4194304,url:q.url,stdout:output,stderr:output,stdin:()=>null})
   if(q.input){
     mp.globals.set('data',q.input.text)
     mp.globals.set('filename',q.input.name)
     if(mp.FS){
       mp.FS.writeFile('input.csv',q.input.text)
       if(/^[^\/\\]+$/.test(q.input.name)&&!['.','..'].includes(q.input.name))mp.FS.writeFile(q.input.name,q.input.text)
     }
   }
   if(q.repl){
     mp.globals.set('_command',q.code)
     mp.runPython('try:\n    _result=eval(_command)\nexcept SyntaxError:\n    exec(_command)\nelse:\n    if _result is not None: print(repr(_result))')
   }else mp.runPython(q.code)
   postMessage({done:true})
 }catch(e){postMessage({error:String(e).slice(0,4096)})}
}
