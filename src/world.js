import * as THREE from 'three'
import {T,cell,clamp,key,X0,X1,Z0,Z1,ground} from './geo'
import {mesh} from './render'
import {MeshBuilder} from './mesh'

function createWorkers(src,n){
  const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
  const workers=Array.from({length:n},()=>new Worker(url))
  URL.revokeObjectURL(url)
  return workers
}
export class World {
  constructor(view,cells,dem,city){
    this.view=view
    this.items=new Map()
    this.wanted=new Map()
    this.waiting=new Map()
    this.queue=[];this.incoming=[]
    this.workers=createWorkers(WORKER_SOURCE,clamp((navigator.hardwareConcurrency||6)-2,2,view.mobile?2:4))
    this.jobs=0;this.parkingRevision=0
    for(const worker of this.workers){
      worker.postMessage({init:true,cells,height:dem,bridges:city.br})
      worker.onmessage=e=>{
        worker.busy=false;const msg=e.data;this.jobs++
        if(msg.error){console.error(msg.key,msg.error);this.waiting.delete(msg.key)}
        else this.incoming.push(msg)
        this.assign()
        this.onTile?.()
      }
      worker.onerror=e=>console.error('Worker',e.message,e.lineno)
    }
    this.lastX=1e7;this.lastZ=0;this.lastTime=-1e8
    this.water=null
  }
  rescan(x,z,alt,angle,now,force=false){
    const moved=Math.hypot(x-this.lastX,z-this.lastZ)
    const turn=Math.cos(angle-this.lastAngle)<.87&&now-this.lastTime>.26
    if(!force&&!turn&&moved<37&&now-this.lastTime<1.15&&Math.abs(alt-this.lastAlt)<65)return
    this.lastAngle=angle
    this.lastX=x;this.lastZ=z;this.lastTime=now;this.lastAlt=alt
    const low=!this.view.high,ultra=this.view.quality===2,range=low?3200:ultra?6060:5070
    const sin=Math.sin(angle),cos=Math.cos(angle)
    const queue=[],wanted=new Map()
    for(let v=Math.max(Z0/T,Math.floor((z-range)/T));v<Math.min(Z1/T,(z+range)/T);v++){
      for(let u=Math.max(X0/T,Math.floor((x-range)/T));u<Math.min(X1/T,(x+range)/T);u++){
        const dx=(u+.5)*T-x,dz=(v+.5)*T-z
        const dist=Math.hypot(dx,dz)
        if(dist>range+128)continue
        const d=Math.hypot(Math.max(0,Math.abs(dx)-256),Math.max(0,Math.abs(dz)-256))
        const k=u+','+v,prev=this.items.get(k)?.level
        // Keep silhouettes all round the viewer. Beyond a turn buffer, spend
        // fine road masks and façade density in front. Separate enter/leave
        // angles keep a slow pan across a cell boundary from rebuilding it.
        const front=(sin*dx-cos*dz)/(dist||1)
        if(dist>5180&&front<.06)continue
        const rear=front<(prev===1||prev===2?-.48:-.12)
        const near=prev===0?176:113
        const mid=low?495:rear?665:prev===1?1117:935
        const far=low?1640:rear?1730:prev===2?2960:2630
        const level=d<near&&alt<430?0:d<mid?1:d<far?2:3
        const score=d*(1.43-front*.59)+dist*.14+(level===0?-100:0)
        wanted.set(k,level)
        if(prev!==level&&!this.waiting.has(k))queue.push({key:k,u,v,level,score})
      }
    }
    this.wanted=wanted
    for(const [key,item] of this.items)if(!wanted.has(key))this.unload(item)
    this.queue=queue.sort((a,b)=>a.score-b.score)
    this.assign()
    this.backdrop(x,z)
    this.lastWater=-9999
  }
  backdrop(x,z){
    const u=Math.round(x/2048),v=Math.round(z/2048)
    if(u===this.lastBX&&v===this.lastBZ)return
    this.lastBX=u;this.lastBZ=v
    const g=new MeshBuilder(20000)
    const n=128
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const xx=u*2048+(i-n/2)*160,zz=v*2048+(j-n/2)*160,k=g.n
      g.reserve(1,6)
      g.vertex(xx,ground(xx,zz)-42,zz,0,1,0,0,0,0xffffff,0)
      if(i<n&&j<n){
        const a=g.i
        a[g.count++]=k;a[g.count++]=k+n+1;a[g.count++]=k+1
        a[g.count++]=k+1;a[g.count++]=k+n+1;a[g.count++]=k+n+2
      }
    }
    if(this.base){this.view.scene.remove(this.base);this.base.geometry.dispose()}
    this.base=this.view.terrain(g.data(),null)
    this.view.scene.add(this.base)
  }
  assign(){
    if(this.incoming.length>(this.view.mobile?5:14))return
    for(const w of this.workers)if(!w.busy&&this.queue.length){
      const t=this.queue.shift()
      if(this.waiting.has(t.key))continue
      this.waiting.set(t.key,t.level)
      w.busy=true;w.postMessage(t)
    }
  }
  unload(item){
    const v=this.view
    if(item.level<3)v.invalidateShadows(item.branch.tile.bounds)
    v.visibility.remove(item.branch)
    for(const m of item.objects){
      m.geometry.dispose()
      const mat=m.sourceMaterial||m.material
      if(mat!==v.solid&&mat!==v.water&&mat!==v.vegetation&&mat!==v.ground)mat.dispose()
    }
    for(const t of [item.tex,item.lighting])if(t){t.image.close();t.dispose()}
    this.items.delete(item.key)
    if(item.level<=1)this.parkingRevision++
  }
  load(task){
    this.waiting.delete(task.key)
    if(this.wanted.get(task.key)!==task.level){
      task.map?.close();task.lights?.close();this.lastTime=-1e9;return
    }
    const v=this.view,objects=[],level=task.level
    const existing=this.items.get(task.key)
    if(existing)this.unload(existing)
    const tex=task.map?new THREE.Texture(task.map):null
    if(tex){
      tex.flipY=false;tex.anisotropy=level===0?4:1;tex.needsUpdate=true
    }
    const lighting=task.lights?new THREE.Texture(task.lights):null
    if(lighting){lighting.flipY=false;lighting.needsUpdate=true}
    const add=m=>{objects.push(m);return m}
    add(v.terrain(task.land,tex,lighting))
    if(task.water){
      const m=add(mesh(task.water,v.water,false));m.renderOrder=2
    }
    if(task.solid){
      const m=add(mesh(task.solid,v.solid,level<3))
      if(level<3)m.layers.enable(2)
    }
    if(task.plants){
      const m=add(mesh(task.plants,v.vegetation,level<=1));m.renderOrder=3
      if(level<2)m.layers.enable(2)
    }
    const branch=v.visibility.add(task.u,task.v,objects,level)
    this.items.set(task.key,{level,objects,tex,lighting,branch,key:task.key,parked:task.parked,active:task.active,spots:task.spots})
    if(level<3)v.invalidateShadows(branch.tile.bounds)
    if(level<2)this.parkingRevision++
  }
  update(now,x,z,alt,angle){
    this.rescan(x,z,alt,angle,now)
    const start=performance.now()
    let n=0
    while(this.incoming.length&&n++<10&&performance.now()-start<(this.view.mobile?2.8:6))this.load(this.incoming.shift())
    this.assign()
    if(!this.waiting.size&&!this.queue.length)this.view.visibility.compact()
    if(now-this.lastWater>.86){
      this.lastWater=now;this.water=null
      let close=640
      for(const [k,level] of this.wanted)if(level<=1){
        const [u,v]=k.split(',').map(Number)
        const c=cell(u,v)
        if(!c)continue
        for(const s of c.s)if(s[0]===1&&s[1]!==-300) {
          const d=Math.hypot(x-c.x-256,z-c.z-256)
          if(d<close){this.water=s[1]/10;close=d}
        }
      }
    }
  }
  nearReady(){
    let a=0,b=0
    for(const [k,l] of this.wanted)if(l<2){
      a++;if(this.items.has(k))b++
    }
    return b/(a||1)
  }
}
