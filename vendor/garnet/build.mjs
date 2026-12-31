import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'

const modules=path.resolve(process.env.GARNET_MODULES||'node_modules')
const {build}=createRequire(import.meta.url)(path.join(modules,'esbuild'))
const bundle=await build({entryPoints:['src/view.js'],nodePaths:[modules],bundle:true,write:false,minify:true,
  legalComments:'inline',globalName:'Garnet',format:'iife',target:'es2022'})
fs.writeFileSync('editor.min.js',bundle.outputFiles[0].text)
const packages=JSON.parse(fs.readFileSync('package-lock.json','utf8')).packages
let notices=''
for(const dir of Object.keys(packages)){
  if(!dir||dir==='node_modules/esbuild'||dir.startsWith('node_modules/@esbuild/'))continue
  const name=dir.slice(13),base=path.join(modules,name)
  if(JSON.parse(fs.readFileSync(path.join(base,'package.json'),'utf8')).version!==packages[dir].version)
    throw Error('Unexpected dependency version for '+name)
  const license=fs.readFileSync(path.join(base,'LICENSE'),'utf8')
  notices+=name+'\n'+license.trim().replace(/[ \t]+$/gm,'')+'\n\n'
}
fs.writeFileSync('../../mac/Editor.txt',notices.trimEnd()+'\n')
