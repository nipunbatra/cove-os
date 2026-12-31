// Canvas and the Mac painter consume the same native-independent display list.
function finchEngine(bytes,measure){
  const decoder=new TextDecoder(),encoder=new TextEncoder()
  let e=new WebAssembly.Instance(new WebAssembly.Module(bytes),{env:{
    finch_measure:(p,n,size,style)=>measure(decoder.decode(new Uint8Array(e.memory.buffer,p,n)),size,style)
  }}).exports
  e.__wasm_call_ctors()
  const cap=8388608,buf=e.blood_alloc(cap,16),src=e.blood_alloc(500000,16),extra=e.blood_alloc(200000,16)
  function render(text,width,css=''){
    const input=encoder.encode(text),style=encoder.encode(css)
    if(input.length>500000||style.length>200000)throw Error('This page exceeds the size limit.')
    new Uint8Array(e.memory.buffer,src,input.length).set(input)
    new Uint8Array(e.memory.buffer,extra,style.length).set(style)
    const n=e.finch_render(src,input.length,extra,style.length,width,buf,cap)
    if(!n)throw Error('The page could not be rendered within the engine limits.')
    return JSON.parse(decoder.decode(new Uint8Array(e.memory.buffer,buf,n)))
  }
  return render
}
if(typeof module!=='undefined')module.exports=finchEngine
