// Generate a local launcher, separate from the public assets. Secrets are supplied to
// Wrangler only through stdin. The admin key is posted by a form, never put in a URL.
import fs from 'node:fs'
import {randomBytes} from 'node:crypto'
import {spawnSync} from 'node:child_process'
const root='.private'
const mode=process.argv[2]
if(!['local','test','public'].includes(mode))throw Error('Pass local, test or public')
const origin=mode==='local'?'http://127.0.0.1:8787':process.argv[3]
if(mode!=='local'&&!(new RegExp('^https://perm-map'+(mode==='test'?'-test':'')+'\\.[a-z0-9-]+\\.workers\\.dev$')).test(origin))throw Error('Use the exact deployed https://…workers.dev origin without a trailing slash')
fs.mkdirSync(root,{recursive:true,mode:0o700})
const filename=root+'/'+mode+'.key'
if(!fs.existsSync(filename))fs.writeFileSync(filename,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
const secret=fs.readFileSync(filename,'utf8').trim()
if(!/^[a-f0-9]{64}$/.test(secret))throw Error('Invalid local admin key file')
if(mode==='local'){
  const file='.dev.vars.test'
  if(fs.existsSync(file)&&fs.readFileSync(file,'utf8').trim()!=='ADMIN_KEY='+secret)throw Error('Refusing to overwrite existing local variables')
  fs.writeFileSync(file,'ADMIN_KEY='+secret+'\n',{mode:0o600})
}else if(process.argv.includes('--install')){
  const run=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','secret','put','ADMIN_KEY','--env',mode==='test'?'test':''],{
    input:secret,encoding:'utf8',windowsHide:true,env:{...process.env,npm_config_prefix:process.cwd(),WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false'}
  })
  if(run.status!==0){console.error((run.stderr||run.stdout||'Wrangler error').replaceAll(secret,'[redacted]').slice(-1300));process.exit(1)}
  console.log('Installed private admin secret on '+mode)
}
const file=root+'/admin-'+mode+'.html'
fs.writeFileSync(file,`<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action ${origin}">
<title>Пермь · Вход для администратора</title>
<style>body{font:16px system-ui;background:#15232a;color:#fff;display:grid;place-items:center;min-height:95vh}main{max-width:420px;padding:32px}p{color:#ced8dc;line-height:1.55}button{font:inherit;font-weight:650;background:#ff602f;color:white;border:none;padding:16px 22px;border-radius:15px;cursor:pointer}small{color:#fda67f}</style>
<main><small>ПЕРМЬ • ${mode==='public'?'ГОРОД НА КАМЕ':mode==='test'?'ТЕСТОВАЯ ВЕРСИЯ':'РАЗРАБОТКА'}</small>
<h1>Обращения игроков</h1><p>Этот файл даёт доступ к личной переписке. Храните его у себя и никому не пересылайте.</p>
<form action="${origin}/api/login" method="post" autocomplete="off"><input type="hidden" name="key" value="${secret}"><button>Открыть панель →</button></form></main></html>`,{mode:0o600})
console.log('Launcher ready at '+file)
