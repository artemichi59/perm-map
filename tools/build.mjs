import {build} from 'esbuild'
import fs from 'node:fs'
const shared={bundle:true,format:'iife',target:'es2021',minify:true,legalComments:'inline',logLevel:'warning'}
const worker=await build({...shared,entryPoints:['src/worker.js'],write:false})
await build({...shared,entryPoints:['src/main.js'],outfile:'public/perm.js',define:{WORKER_SOURCE:JSON.stringify(worker.outputFiles[0].text)}})
await build({...shared,entryPoints:['src/admin.js'],outfile:'public/admin/inbox.js'})
console.log('Built public/perm.js and public/admin/inbox.js')
