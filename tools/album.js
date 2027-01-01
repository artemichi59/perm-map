// This entry point is used only by the local postcard renderer.
// Run the exact scene pipeline that a player sees, including shadows and traffic.
import {shadowCheck} from './shadow-check'
import {profile} from './profile'
import {View,climates,seasons,weathers} from '../src/render'
import {World} from '../src/world'
import {initData,decodeHeight,unzip} from '../src/geo'
import {highlights,neighbourhood} from '../src/places'
import {LocalGrid} from '../src/indexing'
import {Explorer} from '../src/player'
import {People} from '../src/people'
import {Mobility,Glows} from '../src/mobility'
const status=document.querySelector('output')
const scene=document.querySelector('canvas')
// Hidden tabs can throttle animation frames to one per second. A postcard
// needs only the finished scene. Wake on a tile instead of waiting a frame.
function nextTile(world){
  if(world.incoming.length)return Promise.resolve()
  return new Promise(resolve=>{
    const done=()=>{clearTimeout(timer);world.onTile=null;resolve()}
    const timer=setTimeout(done,500)
    world.onTile=done
  })
}
const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const day='day',gold='gold'
const light={lasva:day,passages:day,istok:day,letters:day,opera:day,kirov:day,ural:day,soviets:day,lugovaya:day,yakut:day,irbit:day,cityhall:day,organ:gold,tsum:day,cinema:day,atrium:day,port:day,bridge:'sunset',ears:day,park:'sunset',rotunda:day,planet:day,dam:day,theatre:day,grib:day,tower:day,sold:'dusk',perm2:day,peter:day,pond:day,rail:'dawn',redbridge:day,zvezda:day,mind:day,sukh:day,molot:day,gaiva:day,zoo:day}
const params=new URLSearchParams(location.search)
const keys=(params.get('keys')||'').split(',').filter(Boolean)
const extra=[...REVIEW_VIEWS,
  {id:'seats',pose:[-16437,192,4.8,-.74,-.171],light:'day'},
  {id:'esplanade',pose:[12,-1268,7.4,1.312,-.23],light:day},
  {id:'zakaside',pose:[-16959.89,390.97,9.4,3.061,-.054],light:day},
  {id:'arch',pose:[-16975.526,443.315,1.74,2.2756,.084],light:day},
  {id:'zakpark',pose:[-16935.2,464,3.5,-.932,.129],light:day},
  {id:'thunder',pose:[98,-1301,3.6,1.23,-.073],light:gold,weather:'storm'},
  {id:'rainy',pose:[98,-1301,3.6,1.23,-.073],light:gold,weather:'rain'},
  {id:'rainnight',pose:[98,-1301,3.6,1.23,-.073],light:'night',weather:'rain'},
  {id:'stormdusk',pose:[-483,-2097,27.93,-.226,-.089],light:day,weather:'storm'},
  {id:'snowfall',pose:[98,-1301,3.6,1.23,-.073],light:day,season:'winter',weather:'snow'},
  {id:'deck',pose:[-483,-2097,27.93,-.226,-.089],light:day},
  {id:'kamatop',pose:[-432,-1774,31.6,2.623,-.249],light:gold},
  {id:'kamabelow',pose:[-370,-1756,5.4,4.354,.068],light:day},
  {id:'shelter',pose:[98,-1301,3.6,1.23,-.073],light:day},
  {id:'trampath',pose:[139,-1309,5.51,-1.032,-.244],light:day},
  {id:'tram452',pose:[-449,-469,3,0,0],mode:'tram',vehicle:'452',light:day},
  {id:'tram061',pose:[91,-1309,3,0,0],mode:'tram',vehicle:'061',light:day},
  {id:'tram5865',pose:[-198,-1211,3,0,0],mode:'tram',vehicle:'5865',light:gold},
  {id:'tram5876',pose:[-1288,-862,3,0,0],mode:'tram',vehicle:'5876',light:'night',season:'winter'},
  {id:'electric',pose:[-2168,-950,3,0,0],mode:'train',vehicle:'express',light:day},
  {id:'freight',pose:[-4646,-1652,3,0,0],mode:'train',vehicle:'freight',light:day},
  {id:'under',pose:[-2199,-967,2.83,2.02,.054],light:day},
  {id:'bridgeview',pose:[-2198,-960,9.5,1.916,-.148],light:day},
  {id:'ice',pose:[1150,-2461,2,4.22,-.236],season:'winter',light:day},
  {id:'winter',pose:[397,-1731,59,-.93,-.264],season:'winter',light:'day'},
  {id:'night',pose:[352,-1250,94,3.21,-.48],light:'night'},
  {id:'zakamsk',pose:neighbourhood('Закамск').pose,light:day},
  {id:'krym',pose:neighbourhood('Крым').pose,light:gold},
  {id:'drive',pose:[-1713,-3899,2,-1.01,.08],mode:'drive',light:day}
]
// Same camera, terrain, sky, objects and sun. Read before the browser compositor
// resolves the swap chain, so JPEG/WebP noise never affects the comparison.
function testRiver(view,world,player,t){
  player.asyncPose([1150,-2461,1.7,4,-1.31])
  const gl=view.renderer.getContext(),n=256
  function capture(t){
    view.render(t,1.7,world.water)
    const bytes=new Uint8Array(n*n*4)
    gl.readPixels((gl.drawingBufferWidth-n)/2,(gl.drawingBufferHeight-n)/2,n,n,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
    if(gl.getError()!==gl.NO_ERROR)throw new Error('Failed to sample the river')
    return bytes
  }
  const counts=[]
  for(const season of ['winter','summer']){
    view.environment('day','clear',season)
    const a=capture(t),b=capture(t+3.1)
    let count=0
    for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++
    counts.push(count)
  }
  const msg='Kama · moved pixels / '+n*n+' · ice '+counts[0]+' · water '+counts[1]
  if(counts[0]||counts[1]<n*n/10)throw new Error(msg)
  return msg
}
async function render(){
  const views=[...highlights,...extra].filter(s=>!keys.length||keys.includes(s.id))
  if(!views.length)throw new Error('No matching viewpoints')
  const view=new View(scene,params.has('ultra')?2:1,params.has('mobile')),dem=decodeHeight(window.HEIGHT),city=unzip(window.CITY)
  initData(window.CELLS,dem,city.br)
  const world=new World(view,window.CELLS,dem,city)
  const grid=new LocalGrid(),glows=new Glows(view),mobility=new Mobility(view,world,glows)
  const people=new People(view,world,grid,mobility.traffic),player=new Explorer(grid,view,mobility)
  await view.load(window.ASSETS)
  const w=params.has('full')?2560:1280,h=w*9/16
  view.renderer.setPixelRatio(1)
  view.renderer.setSize(w,h,false)
  view.camera.aspect=w/h
  view.reflection.setSize(w/2,h/2)
  const options={traffic:1,people:1}
  let n=0,t=0,check=''
  for(const s of views){
    if(view.renderer.getContext().isContextLost())throw new Error('WebGL context lost')
    const label=(++n)+' / '+views.length+' · '+s.id
    status.value=label
    const l=params.get('light')||s.light||light[s.id]||gold
    view.environment(Object.hasOwn(climates,l)?l:day,s.weather||'clear',s.season||'summer')
    player.asyncPose(s.pose)
    if(s.mode==='train'&&s.line){
      const train=mobility.traffic.rail.runs.find(r=>r.line.id===s.line&&r.model===s.vehicle)
      if(!train)throw Error('No train on route '+s.line)
      train.jump(train.line.near(...s.pose)[1])
    }
    if(s.mode)player.switchTo(s.mode,s.vehicle)
    const [x,z,alt,a]=player.pose
    world.rescan(x,z,alt,a,t,true)
    const start=performance.now()
    for(;;){
      world.update(t,x,z,alt,a)
      if(!world.queue.length&&!world.incoming.length&&!world.waiting.size&&world.items.size===world.wanted.size)break
      status.value=label+' · '+world.items.size+' / '+world.wanted.size
      if(performance.now()-start>90000)throw new Error('Missing tiles at '+s.id+' '+world.items.size+'/'+world.wanted.size)
      await nextTile(world)
      t+=.0036
    }
    while(view.visibility.pending.size)view.visibility.compact()
    for(let i=0;i<12;i++){
      const dt=.035
      t+=dt
      player.update(dt,t)
      if(i===10&&['lugovaya','irbit','irbitwest','yakut'].includes(s.id)){
        mobility.traffic.cars=mobility.traffic.cars.filter(c=>Math.hypot(c.x-x,c.z-z)>33)
      }
      glows.begin()
      mobility.update(x,z,t,dt,player,options)
      people.update(x,z,t,dt,player,options)
      glows.end()
    }
    view.render(t,alt,world.water)
    const blob=await new Promise(r=>scene.toBlob(r,'image/webp',.947))
    if(!blob||blob.size<1200)throw new Error('Empty frame '+s.id)
    const res=await fetch('/render/'+s.id,{method:'POST',body:blob,headers:{'x-album-token':ALBUM_TOKEN}})
    if(s.id==='ice'&&params.has('check'))check=' · '+testRiver(view,world,player,t)
    if(!res.ok)throw new Error('Cannot save '+s.id)
    if(params.has('stable'))check+=' · '+s.id+' '+shadowCheck(view,t,alt)
    if(params.has('bench')){
      const frames=Math.max(1,Math.min(180,+params.get('bench')||30))
      check+=' · '+s.id+' '+await profile(view,world,mobility,people,glows,player,options,t,frames)
    }
    await next()
  }
  status.value='Done · '+n+' views'+check
  for(const w of world.workers)w.terminate()
}
render().catch(error=>{status.value=error.message;console.error(error)})
