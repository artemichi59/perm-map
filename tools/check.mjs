import {build} from 'esbuild'
import {writeFileSync,unlinkSync,mkdirSync} from 'node:fs'
global.window=global
for(const name of ['height','city','cells'])await import('../public/'+name+'.js')
const file='qa/test-'+process.pid+'.mjs'
mkdirSync('qa',{recursive:true})
await build({entryPoints:['tools/regression.js'],bundle:true,format:'esm',platform:'node',outfile:file,sourcemap:'inline'})
try{await import('../'+file)}finally{unlinkSync(file)}
