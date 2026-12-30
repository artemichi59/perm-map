import {applyLanguage,tr} from './i18n'
import {examine} from './inspect'
import {People} from './people'
import {LocalGrid} from './indexing'
import {Mobility,Glows} from './mobility'
import {View,climates,weathers,seasons} from './render'
import {World} from './world'
import {initData,ground,decodeHeight,unzip,clamp} from './geo'
import {Explorer,modes} from './player'
import {Controls} from './controls'
import {Interface,load} from './ui'
import {Ambience} from './audio'
import {startPose,spot,neighbourhood} from './places'
import {$} from './shell'

applyLanguage()
$('phase').textContent=tr('Загружаем карту')
let failed=false
function fail(e){
  if(failed)return
  failed=true
  document.body.classList.add('waiting')
  $('progress').textContent=''
  $('phase').textContent=tr('Не удалось открыть город. Проверьте, что в браузере включён WebGL 2, и обновите страницу.')+'\n\n'+tr(e.message||e)
  console.error(e)
}
function progress(n,label){
  $('phase').textContent=tr(label)
  $('bar').style.transform='scaleX('+n+')'
  $('progress').textContent=Math.round(n*100)+'%'
}
function pref(obj,key,def){return Object.hasOwn(obj,key)?key:def}
async function start(){
  const params=new URLSearchParams(location.search)
  const mobile=matchMedia('(pointer: coarse)').matches
  const opts={adaptive:mobile,quality:(navigator.deviceMemory||8)<5?0:1,sensitivity:1,volume:.45,flySpeed:1,traffic:1,people:1,...load('settings',{})}
  if(params.has('quality'))opts.quality=clamp(Math.floor(+params.get('quality')||0),0,2)
  if(![0,1,2].includes(opts.quality))opts.quality=1
  const view=new View($('view'),opts.quality,mobile)
  $('view').addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('Браузер остановил графический процесс.'))})
  progress(.08,'Читаем карту')
  const dem=decodeHeight(window.HEIGHT),city=unzip(window.CITY)
  initData(window.CELLS,dem,city.br)
  const world=new World(view,window.CELLS,dem,city)
  const start=params.get('place'),place=spot(start)||neighbourhood(start)
  const poseParam=(params.get('p')||'').split(',').map(Number)
  const pose=[...(poseParam.length===5&&poseParam.every(Number.isFinite)?poseParam:place?.pose||startPose)]
  pose[0]=clamp(pose[0],-28672,28672);pose[1]=clamp(pose[1],-23040,18944)
  pose[2]=clamp(pose[2],.43,5000);pose[3]%=Math.PI*2;pose[4]=clamp(pose[4],-1.569,1.569)
  const [a,b,alt,yaw]=pose
  world.rescan(a,b,alt,yaw,0,true)
  progress(.19,'Готовим материалы')
  const loadView=view.load(window.ASSETS)
  const grid=new LocalGrid(),glows=new Glows(view),mobility=new Mobility(view,world,glows)
  const people=new People(view,world,grid,mobility.traffic),audio=new Ambience(opts.volume)
  const player=new Explorer(grid,view,mobility,pose)
  if(params.has('fov')&&Number.isFinite(+params.get('fov')))player.fov=player.targetFov=clamp(+params.get('fov'),18,87)
  await loadView
  const light=pref(climates,params.get('light'),'gold'),weather=pref(weathers,params.get('weather'),'clear')
  let season=pref(seasons,params.get('season'),'summer')
  if(weather==='snow')season='winter'
  if((weather==='storm'||weather==='rain')&&season==='winter')season='autumn'
  if(params.has('cycle'))opts.cycle=+params.get('cycle')
  if(![60,300].includes(opts.cycle))opts.cycle=0
  view.environment(light,weather,season)
  progress(.34,'Строим кварталы')
  const ui=new Interface({player,view,world,city,mobility,people,options:opts,audio})
  if(place&&!params.has('p'))player.visit(place)
  const pin=params.get('pin')?.split(',').map(Number)
  if(pin?.length===2&&Math.abs(pin[0])<28672&&pin[1]>-23040&&pin[1]<18944){
    const [x,z]=pin,q=examine(x,z,ui.cat)
    ui.inspect({...q,x,z})
  }
  const controls=ui.controls=new Controls(view.canvas,player,ui.action,ui)
  const info=$('info')
  info.hidden=!params.has('debug')
  if(params.has('mode')&&Object.hasOwn(modes,params.get('mode')))ui.mode(params.get('mode'),params.get('vehicle'))
  if(params.has('hide'))document.body.classList.add('clean')
  addEventListener('resize',()=>{view.resize();player.applyCamera()})
  let last=performance.now(),count=0,prev=last,t=0,ready=false
  const frame=ms=>{
    if(failed)return
    if(ready&&(ui.modal==='report'||ui.modal==='share')){
      last=ms
      requestAnimationFrame(frame);return
    }
    if(ready&&!ui.modal&&!document.hidden)view.adapt(ms-last)
    else view.resolution.resetSamples()
    const dt=clamp((ms-last)/1000,0,.096);last=ms;t+=dt
    if(ready){ui.tickTour(dt);ui.tickWeather(ms)}
    player.update(dt,t,ready&&!ui.modal?controls.read():undefined)
    const {x,z,yaw}=player.camera,alt=player.altitude
    world.update(t,x,z,alt,yaw)
    if(!ready){
      const r=world.nearReady(),loaded=world.items.size/Math.max(1,world.wanted.size)
      progress(.36+.38*r+.25*loaded,loaded>.65?'Открываем город':r>.75?'Прокладываем улицы':'Строим кварталы')
      if(r>=.9&&loaded>=.86||t>12&&r>.45){
        progress(1,'Пермь готова');ready=true
        document.body.classList.remove('waiting')
        prev=ms;count=0
      }
    }
    glows.begin()
    mobility.update(x,z,t,dt,player,opts)
    people.update(x,z,t,dt,player,opts)
    glows.end()
    audio.update(t,player,view,mobility.traffic)
    view.render(t,alt,world.water)
    ui.update(t)
    count++
    if(ms-prev>730){
      if(!info.hidden){
        const r=view.renderer.info.render
        info.textContent=player.mode+' '+player.pose.map(n=>n.toFixed(2)).join(' ')+' · '+Math.round(count*1000/(ms-prev))+' fps · '+view.canvas.width+'×'+view.canvas.height+' · '+world.items.size+'/'+world.wanted.size+' · '+r.calls+' calls · '+(r.triangles/1e6).toFixed(2)+'M · '+mobility.count+' vehicles · '+people.count+' people'
      }
      count=0;prev=ms
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
window.addEventListener('error',e=>{if(e.error&&document.body.classList.contains('waiting'))fail(e.error)})
start().catch(fail)
