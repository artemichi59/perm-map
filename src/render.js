import * as T from 'three'
import {Visibility,volume,inVolume} from './visibility'
import {Resolution} from './resolution'
import {Precipitation} from './precipitation'
import {conditions,Front} from './weather'
import {railAtlas} from './rail-atlas'
import {createPark} from './rides'
import {wheel} from './park-layout'
import {signage} from './signs'
import {clamp,mix} from './geo'
import * as shaders from './shaders'
import {facades,foliage,materials,texture,canvas} from './textures'
export function geometry(data){
  const geo=new T.BufferGeometry()
  const buf=new T.InterleavedBuffer(data.v,10)
  for(const [key,count,offset] of [['position',3,0],['normal',3,3],['uv',2,6],['paint',1,8],['code',1,9]]){
    geo.setAttribute(key,new T.InterleavedBufferAttribute(buf,count,offset))
  }
  geo.setIndex(new T.BufferAttribute(data.i,1))
  if(data.tree){
    geo.partition=data.tree
    const bounds=geo.boundingBox=new T.Box3(new T.Vector3().fromArray(data.tree),new T.Vector3().fromArray(data.tree,3))
    geo.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  }else geo.computeBoundingSphere()
  return geo
}
export function mesh(data,mat,shadow=true){
  const m=new T.Mesh(geometry(data),mat)
  if(shadow)m.layers.enable(1)
  return m
}
export const climates={
  dawn:{label:'Рассвет',sky:'dawn',angle:72,height:9,tint:[1.13,.92,.93],sun:[.87,.58,.38],amb:[.47,.493,.54],haze:[.925,.79,.76],fog:.00039,lamp:.24},
  day:{label:'День',sky:'blue',angle:158,height:48,tint:[.9,1.,1.04],sun:[.75,.71,.615],amb:[.56,.599,.635],haze:[.785,.854,.91],fog:.000269,lamp:0},
  gold:{label:'Золотой час',sky:'dawn',angle:276,height:14,tint:[1.07,.962,.94],sun:[1.14,.807,.48],amb:[.574,.57,.652],haze:[.87,.774,.733],fog:.000393,lamp:.035},
  sunset:{label:'Закат',sky:'sunset',angle:292,height:7,tint:[1.18,.897,.82],sun:[1.04,.536,.31],amb:[.446,.45,.535],haze:[.884,.662,.63],fog:.000412,lamp:.51},
  dusk:{label:'Сумерки',sky:'twilight',angle:315,height:10,tint:[.914,.89,1.15],sun:[.195,.154,.147],amb:[.34,.41,.555],haze:[.536,.546,.664],fog:.000386,lamp:.87},
  night:{label:'Ночь',sky:'night',angle:198,height:16,tint:[.644,.706,.95],sun:[.094,.141,.206],amb:[.154,.196,.274],haze:[.139,.19,.267],fog:.000399,lamp:1},
}
export const weathers={clear:'Ясно',cloud:'Облачно',mist:'Туман',rain:'Дождь',storm:'Гроза',snow:'Снег'}
export const seasons={summer:'Лето',autumn:'Осень',winter:'Зима'}
const V=(...v)=>new T.Vector3(...v)
const uniforms=v=>Object.fromEntries(Object.entries(v).map(([k,value])=>[k,{value}]))
function material(uniforms,fragment,vertex=shaders.vertex,opts={}){
  return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,glslVersion:T.GLSL3,side:T.DoubleSide,...opts})
}
function target(n){
  const t=new T.WebGLRenderTarget(n,n,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
  t.depthTexture=new T.DepthTexture(n,n,T.UnsignedIntType);t.depthTexture.type=T.UnsignedIntType
  t.depthTexture.compareFunction=T.LessEqualCompare
  t.depthTexture.magFilter=t.depthTexture.minFilter=T.LinearFilter
  const c=new T.OrthographicCamera(-100,100,100,-100,1,800);c.layers.set(1)
  return {t,c,m:new T.Matrix4(),origin:V(1e6,0,0),last:-500,rev:-1}
}
const blank=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1,T.RGBAFormat)
blank.needsUpdate=true
const vec3=(a)=>new T.Vector3().fromArray(a)
export class View{
  constructor(canvasEl,quality=1,mobile=matchMedia('(pointer: coarse)').matches){
    this.high=quality>0
    this.mobile=mobile;this.adaptive=mobile;this.quality=+quality
    this.resolution=new Resolution()
    this.renderer=new T.WebGLRenderer({canvas:canvasEl,antialias:true,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:false})
    const r=this.renderer
    r.info.autoReset=false
    r.setClearColor(0xaebdce,1)
    this.canvas=canvasEl
    this.camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.19,15500)
    this.camera.rotation.order='YXZ'
    this.scene=new T.Scene()
    this.visibility=new Visibility(this.scene,mesh)
    this.lens=new T.Frustum()
    this.clipMatrix=new T.Matrix4()
    this.revision=0
    this.time=0;this.frame=0
    this.skyMaps={}
    this.u=uniforms({clock:0,eye:V(),follow:new T.Vector4(0,0,0,0),rightXZ:new T.Vector2(1,0),wind:1,ultra:quality===2?1:0,sun:V(),sunColor:V(),ambient:V(),haze:V(),skyColor:V(),
      density:.0003,snow:0,frost:0,rain:0,overcast:0,autumn:0,night:0,lampTime:0,skyTint:V(),cloudTint:V(),cloudMap:blank,cloudAz:0,wet:0,flurry:0,thunder:0,strikeAz:0,skyBlend:1,oldSky:blank,oldSkyTransform:V(),flash:0,skyAz:.5,skyAlt:0,skyScale:1,
      mats:null,walls:null,plants:null,signMap:blank,railMap:blank,skyMap:null,surface:null,control:blank,nightMap:blank,hasMask:0,smNear:null,smFar:null,
      lightNear:new T.Matrix4(),lightFar:new T.Matrix4(),shadowAmount:1,texel:new T.Vector2(1/2048,1/3072),beacon:new T.Vector4(),
      reflectionMap:blank,reflectionMatrix:new T.Matrix4(),hasReflection:0,wake:new T.Vector4()})
    const near=mobile?1280:2048,far=mobile?1792:3072
    this.shadows=[target(near),target(far)]
    this.u.texel.value.set(1/near,1/far)
    this.reflection=new T.WebGLRenderTarget(640,360,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true})
    this.mirror=new T.PerspectiveCamera()
    this.mirror.layers.set(2)
    this.sky=new T.Mesh(new T.BoxGeometry(1,1,1),material(this.u,shaders.skyFrag,shaders.skyVert,{side:T.BackSide,depthWrite:false,depthFunc:T.LessEqualDepth}))
    this.sky.frustumCulled=false;this.sky.renderOrder=100
    this.sky.layers.enable(2)
    this.scene.add(this.sky)
    this.solid=material(this.u,shaders.solid)
    this.vegetation=material(this.u,shaders.solid)
    this.depth=material(this.u,shaders.depth,shaders.vertex,{colorWrite:false})
    this.water=material(this.u,shaders.water,shaders.vertex,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
    this.ground=material(this.u,shaders.terrain)
    this.weather='clear';this.season='summer';this.light='gold'
    this.front=new Front(this.u)
    this.front.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    this.resize()
  }
  async load(assets) {
    const a=this.u
    const pool=[
      signage(this.high).then(t=>a.signMap.value=t),
      texture(assets.surface,false).then(t=>{t.flipY=false;a.surface.value=t}),
      materials(assets.materials).then(t=>a.mats.value=t),
      ...Object.entries(assets.skies).map(async([k,v])=>{this.skyMaps[k]={map:await texture(v.src),el:v.el,az:v.az}})
    ]
    a.railMap.value=railAtlas()
    a.walls.value=facades(this.high?768:512)
    a.plants.value=foliage(this.high?512:384)
    await Promise.all(pool)
    this.environment(this.light,this.weather,this.season)
  }
  environment(light,weather,season,duration=0){
    const info=climates[light],u=this.u,map=this.skyMaps[info.sky],cloud=this.skyMaps.clouds
    const a=info.angle*Math.PI/180,e=info.height*Math.PI/180
    const last=u.sun.value
    u.oldSky.value=u.skyMap.value||map.map
    u.oldSkyTransform.value.set(u.skyAz.value,Math.atan2(last.x,last.z),u.skyScale.value)
    u.skyMap.value=map.map;u.skyAz.value=map.az
    u.skyScale.value=clamp(map.el/info.height,.53,1.55)
    u.cloudMap.value=cloud.map;u.cloudAz.value=cloud.az
    u.sun.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))
    u.frost.value=season==='winter'?1:0
    this.light=light;this.weather=weather;this.season=season
    this.front.set(conditions(info,light,weather,season),duration)
    this.revision++
    this.shadows.forEach(s=>s.last=-1000)
    this.u.hasReflection.value=0
  }
  resize(){
    const w=innerWidth,h=innerHeight
    this.camera.aspect=w/h
    this.camera.fov=w<h?71:59
    this.camera.updateProjectionMatrix()
    this.resolution.resetSamples()
    this.resizeBuffer()
    const k=this.mobile?Math.min(.56,Math.sqrt(164000/(w*h))):.45
    this.reflection.setSize(Math.ceil(w*k),Math.ceil(h*k))
    this.u.hasReflection.value=0
  }
  resizeBuffer(still=false){
    const w=innerWidth,h=innerHeight
    let ratio=this.resolution.ratio(w,h,devicePixelRatio,this.quality,this.mobile,this.adaptive&&!still)
    if(this.mobile&&still&&this.adaptive)ratio=Math.min(ratio,Math.sqrt(2600000/(w*h)))
    if(this.canvas.width!==Math.floor(w*ratio)||this.canvas.height!==Math.floor(h*ratio)){
      this.renderer.setDrawingBufferSize(w,h,ratio)
    }
  }
  adapt(delta){
    if(this.adaptive&&this.resolution.sample(delta))this.resizeBuffer()
  }
  capture(time,alt,level,copy){
    this.resizeBuffer(true)
    try{
      this.render(time,alt,level)
      return copy(this.canvas)
    }finally{this.resizeBuffer()}
  }
  updateLens(water){
    const eye=this.camera.position
    this.planes=volume(this.camera,this.lens,this.clipMatrix)
    this.planeY=this.season!=='winter'&&water!=null&&eye.y-water<305&&this.visibility.nearWater(this.planes,eye,water)?water:null
    const s=this.u.sun.value
    this.shadowReach=Math.min(9,1/Math.max(.1,s.y))
  }
  actor(x,y,z,r,h=0){
    if(!this.planes)return true
    if(inVolume(this.planes,x,y,z,r))return true
    if(this.planeY!=null&&inVolume(this.planes,x,2*this.planeY-y,z,r))return true
    if(!h)return false
    // Also keep a volume containing the shadow projected from this actor.
    const s=this.u.sun.value,k=this.shadowReach*h*.5
    return inVolume(this.planes,x-k*s.x,y-h*.5,z-k*s.z,r+k)
  }
  shadow(pass,center,rad,far){
    const r=this.renderer,s=this.scene,u=this.u
    const {t,c,m}=pass
    c.left=c.bottom=-rad;c.top=c.right=rad;c.near=.5;c.far=far
    c.position.copy(center).addScaledVector(u.sun.value,far*.5)
    c.lookAt(center)
    c.updateProjectionMatrix();c.updateMatrixWorld()
    m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    pass.origin.copy(center);pass.last=this.time;pass.rev=this.revision
    r.setRenderTarget(t)
    s.overrideMaterial=this.depth
    this.visibility.select(c)
    r.render(s,c)
    s.overrideMaterial=null
  }
  updateShadow(alt){
    const [a,b]=this.shadows,u=this.u
    const eye=this.camera.position
    const d=this.camera.getWorldDirection(V())
    const center=eye.clone().addScaledVector(d,Math.min(320,Math.max(26,alt*.76)))
    center.y=eye.y-alt+11
    const rad=clamp(91+alt*.64,100,445)
    const renew=a.origin.distanceTo(center)>rad*.148||this.time-a.last>1.36
    const dynamic=alt<110&&this.time-a.last>(this.mobile?.107:.068)
    if(renew||dynamic||this.time-a.last>.22&&this.revision!==a.rev)this.shadow(a,center,rad,Math.max(600,rad*3.42))
    if(b.origin.distanceTo(center)>119||this.time-b.last>2.59||this.time-b.last>.45&&b.rev!==this.revision)this.shadow(b,center,clamp(773+alt*.41,820,1760),3250)
    u.smNear.value=a.t.depthTexture;u.smFar.value=b.t.depthTexture
    u.lightNear.value=a.m;u.lightFar.value=b.m
  }
  reflect(level){
    if(this.season==='winter'||level==null||this.camera.position.y-level>305){this.u.hasReflection.value=0;return}
    if(this.frame%(this.mobile?4:3)&&this.u.hasReflection.value)return
    const r=this.renderer,s=this.scene,c=this.mirror,eye=this.camera
    c.copy(eye)
    c.layers.set(2)
    c.position.y=level*2-eye.position.y
    const vec=eye.getWorldDirection(V());vec.y*=-1
    c.up.set(0,-1,0);c.lookAt(c.position.clone().add(vec))
    c.updateMatrixWorld()
    this.u.reflectionMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    this.u.reflectionMap.value=blank
    r.setRenderTarget(this.reflection)
    this.visibility.select(c)
    r.render(s,c)
    this.u.reflectionMap.value=this.reflection.texture
    this.u.hasReflection.value=1
  }
  render(time,alt,water=null){
    const dt=clamp(time-this.time,0,.25)
    this.frame++;this.time=time
    this.front.tick(dt,time)
    const c=this.camera,u=this.u,r=this.renderer
    const d=Math.hypot(c.position.x-wheel.x,c.position.z-wheel.z)
    if(!this.park&&d<2380)this.park=createPark(this,mesh)
    if(this.park)this.park(time,d)
    r.info.reset()
    u.clock.value=time;u.eye.value.copy(c.position)
    c.near=alt>150?1:alt>30?.48:.155
    c.updateProjectionMatrix();c.updateMatrixWorld()
    if(!this.drops&&(u.rain.value>.003||u.flurry.value>.003))this.drops=new Precipitation(this)
    this.drops?.update(dt)
    this.updateShadow(alt)
    this.updateLens(water)
    this.reflect(this.planeY)
    r.setRenderTarget(null)
    this.visibility.select(c)
    r.render(this.scene,c)
  }
  terrain(data,map,lamps){
    const mat=map?material({...this.u,nightMap:{value:lamps||blank},control:{value:map},hasMask:{value:1}},shaders.terrain):this.ground
    const object=mesh(data,mat,false)
    object.renderOrder=1
    return object
  }
}
