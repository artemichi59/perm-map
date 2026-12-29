import {viewLink,coordinates} from './view-link'
import {pickSite} from './inspect'
import {climates,weathers} from './render'
import {esc,icon} from './icons'
import {btn} from './ui-button'
import {tr} from './i18n'
import {heading,$} from './shell'

const round=(n,d=2)=>Number(n.toFixed(d))
const official='https://perm-map.artem-g1297.workers.dev'
export const sharingOrigin=location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname)?official:location.origin
export const apiOrigin=location.protocol==='file:'?official:location.origin
export const staging=location.hostname.startsWith('perm-map-test.')||location.port==='8787'

function copyCanvas(source,max){
  const c=document.createElement('canvas'),s=Math.min(1,max/Math.max(source.width,source.height))
  c.width=Math.max(1,Math.round(source.width*s))
  c.height=Math.max(1,Math.round(source.height*s))
  const ctx=c.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(source,0,0,c.width,c.height)
  return c
}
function pin(c,uv){
  if(!uv)return
  const g=c.getContext('2d'),h=Math.max(11,c.width*.016)
  g.save()
  g.translate(c.width*uv[0],c.height*uv[1])
  g.scale(h,h)
  g.fillStyle='#ff5729';g.strokeStyle='white';g.lineWidth=.15
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-.28,-.49,-.85,-.9,-.85,-1.42)
  g.arc(0,-1.42,.85,Math.PI,2*Math.PI)
  g.bezierCurveTo(.85,-.9,.28,-.49,0,0);g.stroke();g.fill()
  g.fillStyle='white';g.beginPath();g.arc(0,-1.4,.33,0,2*Math.PI);g.fill()
  g.restore()
}
export function capture(ui){
  const {view:r,player}=ui
  r.render(ui.time,player.altitude,ui.world.water)
  const source=copyCanvas(r.canvas,2560)
  const [x,z,alt,angle,tilt]=player.pose
  const pose=[round(x),round(z),round(Math.max(0,alt)),round(Math.atan2(Math.sin(angle),Math.cos(angle)),5),round(tilt,5)]
  const {light,weather,season}=r
  const view={pose,fov:round(player.fov),light,weather,season}
  const shot={source,view,caption:tr(climates[light].label)+' · '+tr(weathers[weather]),selected:false}
  setPoint(ui,shot,ui.selected||ui.focusView(),null)
  if(ui.selected){
    shot.selected=true
    const {x:left,y:top,width,height}=$('aim').getBoundingClientRect()
    if(width&&height)shot.uv=[(left+width/2)/innerWidth,(top+height)/innerHeight]
  }
  return shot
}
export function setPoint(ui,shot,place,uv){
  const {x,z}=place.hit||place
  shot.view.point=[round(x),round(z)]
  shot.place=place.title.slice(0,180)
  shot.district=ui.cat.region(x,z).name
  shot.uv=uv
  shot.selected=!!uv
}
export function repin(ui,shot,e){
  const c=e.currentTarget.getBoundingClientRect()
  const u=(e.clientX-c.left)/c.width,v=(e.clientY-c.top)/c.height
  const r=ui.view.canvas.getBoundingClientRect()
  const hit=pickSite(ui,r.left+r.width*u,r.top+r.height*v)
  if(!hit){ui.toast('Нажмите на землю или здание');return false}
  setPoint(ui,shot,hit,[u,v])
  return true
}
export function reportImage(shot){
  let c=copyCanvas(shot.source,1160)
  pin(c,shot.uv)
  const g=c.getContext('2d')
  g.font='12px Arial';g.shadowColor='#000';g.shadowBlur=4;g.fillStyle='#fff';g.fillText('© OpenStreetMap contributors',10,c.height-10)
  for(let quality of [.81,.7,.55,.43]){
    const value=c.toDataURL('image/jpeg',quality)
    if(value.length<196000&&value.startsWith('data:image/jpeg;'))return value
    if(quality===.7)c=copyCanvas(c,890)
  }
  throw Error('Не удалось сжать снимок. Выберите отправку без него.')
}
function framed(shot){
  const {place,source}=shot
  const c=copyCanvas(source,2560),ctx=c.getContext('2d'),w=c.width,h=c.height
  const scale=Math.min(w/880,h/465),a=24*scale
  const gradient=ctx.createLinearGradient(0,h-124*scale,0,h)
  gradient.addColorStop(0,'rgba(8,16,21,0)')
  gradient.addColorStop(1,'rgba(8,16,21,.81)')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
  ctx.save();ctx.translate(a,h-78*scale);ctx.scale(scale,scale)
  ctx.fillStyle='#ff5729';ctx.fill(new Path2D('M0 2 8 0v27L0 25ZM8 0l19 4v23l-8 2V10L8 8Z'))
  ctx.fillStyle='#ff966b';ctx.fill(new Path2D('M0 2 8 0l19 4-8 2Z'))
  ctx.fillStyle='white';ctx.font='800 26px Manrope, Arial';ctx.fillText('Пермь',35,24)
  ctx.font='700 15px Manrope, Arial'
  ctx.fillText(place+'   ·   '+shot.caption,0,51,w/scale*.61)
  ctx.textAlign='right';ctx.font='500 13px Manrope, Arial'
  ctx.fillText(new URL(sharingOrigin).host,w/scale-48,34)
  ctx.fillStyle='#eee';ctx.font='500 11px Manrope, Arial';ctx.fillText('© OpenStreetMap contributors',w/scale-48,52)
  ctx.restore()
  return c
}
const blob=(c,type='image/png')=>new Promise((ok,bad)=>c.toBlob(b=>b?ok(b):bad(Error('Не удалось создать снимок')),type,.92))
export function savePhoto(b,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(b)
  a.download=('Пермь — '+name).replace(/[<>:"/\\|?*]+/g,' ').slice(0,120)+' — '+new Date().toISOString().replaceAll(':','-').slice(0,19)+'.png'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function label(shot){
  return '<div class="shotLabel">'+icon('pin',17)+'<div><strong>'+esc(shot.place)+'</strong><small>'+esc(shot.district)+' · '+coordinates(shot.view.point)+'</small></div></div>'
}
export function composeShare(ui,shot){
  const el=$('panel')
  const url=viewLink(sharingOrigin,shot.view,shot.selected)
  const text=tr('Пермь в 3D')+' · '+shot.place
  const encoded=encodeURIComponent(url)
  const caption=encodeURIComponent(text)
  const native=!!navigator.share
  el.setAttribute('aria-label',tr('Поделиться'))
  el.innerHTML=heading('Поделиться')+`
    <div class="shotFrame" id="sharePhoto"></div>${label(shot)}
    <label class="switchPhoto"><input id="printCaption" type="checkbox" checked>${tr('Подпись на снимке')}</label>
    <div class="shareRow">
      ${btn('capture:link','link','Скопировать ссылку на этот вид','action','Копировать ссылку',18)}
      ${native?btn('capture:native','share','Поделиться снимком и ссылкой','soft','Поделиться',17):''}
    </div>
    <div class="shareRow">
      ${btn('capture:save','download','Скачать снимок PNG','soft','Скачать PNG',17)}
      ${navigator.clipboard?.write&&window.ClipboardItem?btn('capture:image','copy','Копировать снимок','soft','Копировать фото',17):''}
    </div>
    <input id="copyManually" readonly hidden aria-label="${tr('Ссылка на этот вид')}" value="${esc(url)}">
    <div class="outbound">
      <a target="_blank" rel="noopener noreferrer" href="https://t.me/share/url?url=${encoded}&amp;text=${caption}">Telegram</a>
      <a target="_blank" rel="noopener noreferrer" href="https://vk.com/share.php?url=${encoded}&amp;title=${caption}">${tr('ВКонтакте')}</a>
      <a target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${caption}%20${encoded}">WhatsApp</a>
    </div>
    <p class="privacy">${tr('По ссылке откроется этот ракурс с той же погодой и временем суток. Снимок остаётся на вашем устройстве.')}</p>`
  let canvas,file
  const preview=()=>{
    canvas=$('printCaption').checked?framed(shot):shot.source
    $('sharePhoto').replaceChildren(canvas)
    file=undefined
    const current=canvas
    if(native)blob(current,'image/jpeg').then(b=>{
      if(canvas===current)file=new File([b],'Perm.jpg',{type:'image/jpeg'})
    }).catch(()=>{})
  }
  preview()
  $('printCaption').onchange=preview
  el.querySelector('[data-action="capture:link"]').focus({preventScroll:true})
  return async action=>{
    try{
      if(action==='link'){
        try{await navigator.clipboard.writeText(url);ui.toast('Ссылка на вид скопирована')}
        catch{const f=$('copyManually');if(f){f.hidden=false;f.focus();f.select();ui.toast('Скопируйте выделенную ссылку')}}
      }
      if(action==='save'){savePhoto(await blob(canvas),shot.place);ui.toast('Снимок сохранён')}
      if(action==='image'){
        await navigator.clipboard.write([new ClipboardItem({'image/png':blob(canvas)})])
        ui.toast('Снимок скопирован')
      }
      if(action==='native'){
        const payload={title:text,text,url}
        if(file&&navigator.canShare?.({files:[file]}))payload.files=[file]
        await navigator.share(payload)
      }
    }catch(e){if(e.name!=='AbortError')ui.toast('Не удалось поделиться. Скачайте снимок или скопируйте ссылку.')}
  }
}
