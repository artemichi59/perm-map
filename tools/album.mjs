import {build} from 'esbuild'
import {randomUUID} from 'node:crypto'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const root=path.resolve('qa/postcards')
fs.mkdirSync(root,{recursive:true})
const matches=[...fs.readFileSync('src/places.js','utf8').split('const list=[').at(-1).split('export const highlights')[0].matchAll(/\['([a-z0-9]+)','/g)].map(m=>m[1])
const fleet=['tram452','tram061','tram5865','tram5876','electric','freight']
const ids=new Set([...matches,'ice','winter','night','zakamsk','krym','drive',...fleet,'under','bridgeview','deck','kamatop','kamabelow','shelter','passages','lasva','istok','thunder','rainy','rainnight','zakaside','arch','snowfall','esplanade','zakpark','trampath','seats','stormdusk','railbank'])
const file=id=>path.join(root,id+'.webp')
const args=process.argv.slice(2)
function localViews(){
  const shots=fs.existsSync('qa/views.json')?JSON.parse(fs.readFileSync('qa/views.json','utf8')):[]
  for(const v of shots)if(/^[a-z0-9]+$/.test(v.id))ids.add(v.id)
  return shots
}
if(args[0]==='sheet')localViews()
if(args[0]==='sheet'||args[0]==='pack'){
  const pack=args[0]==='pack'
  const names=pack?[...matches,...fleet]:args.length>1?args.slice(1).filter(id=>ids.has(id)):[...ids].filter(id=>fs.existsSync(file(id)))
  if(!names.length)throw Error('No images')
  const cards={},cells=[]
  const w=pack?460:336,h=Math.round(w*9/16),cols=Math.min(4,names.length)
  let i=0
  for(const id of names){
    const buf=await sharp(file(id)).resize(...(pack&&fleet.includes(id)?[240,144]:[w,h])).webp({quality:pack?85:90}).toBuffer()
    if(pack)cards[id]='data:image/webp;base64,'+buf.toString('base64')
    else{
      const left=i%cols*w,top=Math.floor(i/cols)*(h+22)
      cells.push({input:buf,left,top},{input:Buffer.from('<svg width="200" height="22"><text x="8" y="16" font-family="Arial" font-size="15" fill="white">'+id+'</text></svg>'),left,top:top+h})
      i++
    }
  }
  if(pack)fs.writeFileSync('public/postcards.js','window.POSTCARDS='+JSON.stringify(cards)+';\n')
  else await sharp({create:{width:w*cols,height:(h+22)*Math.ceil(names.length/cols),channels:3,background:'#191e27'}}).composite(cells).png().toFile('qa/sheet.png')
  console.log(names.length,pack?'cards':'frames')
  process.exit(0)
}
const token=randomUUID(),port=process.argv.includes('--review')?Number(args[1]||4176):4175,url='http://127.0.0.1:'+port
const page=`<!doctype html><meta charset="utf-8"><title>Пермь · Точки обзора</title>
<style>body{margin:0;background:#192027}canvas{width:100vw;display:block}output{position:fixed;top:15px;left:15px;background:#000a;color:white;font:16px monospace;padding:11px;border-radius:6px}</style>
<canvas></canvas><output>Starting renderer</output><script src="assets.js"></script><script src="height.js"></script><script src="city.js"></script><script src="cells.js"></script><script src="album.js"></script>`
async function compile(){
  const config={bundle:true,format:'iife',target:'es2021',write:false,logLevel:'warning',minify:true}
  const worker=(await build({...config,entryPoints:['src/worker.js']})).outputFiles[0].text
  return (await build({...config,entryPoints:['tools/album.js'],define:{REVIEW_VIEWS:JSON.stringify(args.includes('--review')?localViews():[]),ALBUM_TOKEN:JSON.stringify(token),WORKER_SOURCE:JSON.stringify(worker)}})).outputFiles[0].text
}
http.createServer(async(req,res)=>{
  const reject=(code=400)=>{res.writeHead(code);res.end()}
  if(req.headers.host!=='127.0.0.1:'+port)return reject()
  res.setHeader('Cache-Control','no-store')
  const pathname=new URL(req.url,url).pathname
  try{
    if(req.method==='GET'){
      if(pathname==='/'){
        res.setHeader('Content-Type','text/html; charset=utf-8')
        return res.end(page)
      }
      res.setHeader('Content-Type','text/javascript; charset=utf-8')
      if(/^\/(height|cells|city|assets)\.js$/.test(pathname))return fs.createReadStream('public'+pathname).pipe(res)
      if(pathname==='/album.js')return res.end(await compile())
      return reject(404)
    }
    const id=/^\/render\/([a-z0-9]+)$/.exec(pathname)?.[1]
    if(req.method!=='POST'||!ids.has(id)||req.headers.origin!==url||req.headers['x-album-token']!==token||req.headers['content-type']!=='image/webp')return reject(403)
    const bytes=[]
    let size=0
    for await (const b of req){size+=b.length;if(size>5e6)return reject(413);bytes.push(b)}
    const blob=Buffer.concat(bytes)
    const {width,height,format}=await sharp(blob,{limitInputPixels:2560*1440}).metadata()
    if(format!=='webp'||![1280,2560].includes(width)||height!==width*9/16)return reject()
    fs.writeFileSync(file(id),blob)
    console.log(id,width,size)
    res.end('OK')
  }catch(error){console.error(error);reject(500)}
}).listen(port,'127.0.0.1',()=>console.log('Postcard renderer',url,ids.size,'shots'))
