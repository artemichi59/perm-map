import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const port=Number(process.env.PORT||4174)
const root=path.resolve('public')
const mime={'.webmanifest':'application/manifest+json','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.txt':'text/plain; charset=utf-8'}
http.createServer((req,res)=>{
  let pathname
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);res.end();return}
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
  const st=fs.statSync(file)
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream')
  res.setHeader('Cache-Control','no-cache')
  res.setHeader('Content-Length',st.size)
  if(req.method==='HEAD')res.end()
  else fs.createReadStream(file).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('Perm is running at http://127.0.0.1:'+port))
