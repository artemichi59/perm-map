import * as T from 'three'
import {MOVING} from './shadow-grid'
import {TAU,ground} from './geo'
import {MeshBuilder,GLASS,LIGHT,METAL} from './mesh'
import {wheel,swings,coaster,express,track} from './park-layout'

const pearl=0xf2f3ee,steel=0x405568,teal=0x27899c,ice=0x75e6ff,flame=0xd74133,warm=0xffc779
const lacquer=[0xd33432,0x148b9a,0xf19b27,0x568055,0x2863a9,0xca4936]
const circle=(a,r,z=0)=>[r*Math.cos(a),r*Math.sin(a),z]

function rotor(g,lod){
  const R=wheel.radius,n=wheel.n
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n,c=i%6<3?ice:warm
    g.beam(circle(a,R,-1.81),circle(a,R,1.81),.103,steel,METAL,6)
    for(const j of [-1,1]){
      const z=j*1.55,l=lod?.127:.072
      const p=circle(a,R+.04,z),q=circle(b,R+.04,z)
      g.beam(p,q,.133,pearl,METAL,6)
      g.beam(circle(a,R-1.28,z),circle(b,R-1.28,z),.108,pearl,METAL,5)
      if(i%2===0){
        const v=circle(a,1.44,j*2.72),u=circle(a,R-1.28,z)
        g.beam(v,u,.145,pearl,METAL,6,.094)
        g.beam(circle(a,1.4,j*2.858),circle(a,R-1.24,j*1.665),.079,c,LIGHT,5)
        g.beam(v,circle(b,R-1.28,z),l,pearl,METAL,4)
        g.beam(v,circle(a-TAU/n,R-1.28,z),l,pearl,METAL,4)
        g.beam(circle(a,10.8,j*2.16),circle(a+2*TAU/n,10.8,j*2.16),.066,pearl,METAL,4)
      }
      if(!lod){
        const mid=circle((a+b)/2,R-1.28,z)
        g.beam(p,mid,.055,pearl,METAL,4)
        g.beam(mid,q,.055,pearl,METAL,4)
        g.beam(p,circle(a,R-1.28,z),.06,steel,METAL)
        g.beam(circle(a,R+.16,z),circle(b,R+.16,z),.066,c,LIGHT,4)
        g.beam([0,0,z],circle(a,2.16,j*2.83),.22,steel,METAL,7)
      }
    }
    g.beam(circle(a,R+.14,-1.56),circle(b,R+.14,1.56),.064,pearl,METAL,4)
  }
  g.beam([0,0,-2.84],[0,0,2.84],1.86,pearl,METAL,24)
}
function cabin(g,lod){
  const c=0xffffff,k=54
  if(lod){
    g.box(0,-1.45,0,2.19,1.7,2.21,0x496574,GLASS)
    g.box(0,-2.4,0,2.18,.51,2.22,c,k)
    g.box(0,-.42,0,2.22,.33,2.24,pearl)
    return
  }
  g.lathe(0,0,0,[[-2.69,0],[-2.69,.83],[-2.36,1.17],[-2.11,1.19]],c,k,10,1.04)
  g.lathe(0,0,0,[[-2.11,1.17],[-1.67,1.219],[-.64,1.118]],0x547388,GLASS,10,1.04)
  g.lathe(0,0,0,[[-.64,1.21],[-.39,1.18],[-.26,.84],[-.26,0]],pearl,METAL,10,1.04)
  g.cylinder(0,-.65,0,1.2,.098,c,k,10,1.2,false)
  g.cylinder(0,-2.118,0,1.21,.07,pearl,METAL,10,1.21,false)
  for(let i=0;i<10;i++){
    const a=TAU*i/10,u=Math.cos(a),v=Math.sin(a)*1.04
    g.beam([u*1.2,-2.14,v*1.2],[u*1.14,-.59,v*1.14],.048,steel,METAL,5)
  }
  for(const j of [-1,1]){
    g.beam([0,.035,.83*j],[0,-.34,.82*j],.086,steel,METAL)
    g.box(0,-1.92,1.208*j,.83,.067,.078,warm,LIGHT)
  }
}
function chairs(g,{r,h}){
  const d=r*.56,drop=h>12?4.9:3.8
  g.lathe(0,0,0,[[0,.69],[0,d],[.47,d],[1.64,.5]],teal,METAL,18)
  for(let i=0;i<18;i++){
    const f=g.frame(0,0,0,TAU*i/18),c=lacquer[i%6]
    const b=f.frame(r-.67,-drop,-.38)
    f.beam([d,.03,0],[0,1.51,0],.09,i%2?warm:pearl,LIGHT)
    for(const j of [-1,1])f.beam([d,.21,.264*j],[r-.67,-drop,-.38+.245*j],.029,steel,METAL,4)
    b.box(0,0,0,.68,.13,.65,c,METAL)
    b.box(0,.28,-.29,.68,.5,.09,c)
    b.box(0,.28,.29,.68,.085,.084,warm,METAL)
  }
}
function vinyl(g){
  for(let i=0;i<16;i++){
    const f=g.frame(0,0,0,TAU*i/16),c=lacquer[i%6]
    f.beam([0,.5,0],[6,.25,0],.11,steel,METAL)
    f.box(5.66,.55,0,2.63,.54,1.76,c,METAL)
    f.box(5.66,1.03,-.79,2.68,.43,.22,c)
    f.box(6.95,.96,0,.14,.6,1.76,warm,LIGHT)
  }
}
function coach(g){
  g.sphere(0,.395,0,.741,.373,.655,0x86ac1b,METAL)
  g.box(0,.734,0,1.19,.21,1.03,0x568329)
  g.box(-.45,1.02,0,.16,.51,1.09,flame)
  for(const j of [-1,1])g.box(0,.95,.515*j,1.26,.397,.15,warm)
}
export function wheelAngle(t){return TAU*(t%wheel.period)/wheel.period}
export function createPark(view,mesh){
  const {x,z,yaw,axle,n,radius}=wheel
  const root=new T.Group()
  root.position.set(x,ground(x,z)+axle,z)
  root.rotation.y=-yaw
  view.scene.add(root)
  function model(builder,param){
    const g=new MeshBuilder()
    builder(g,param)
    const m=mesh(g.data(),view.solid,false)
    m.layers.enable(MOVING)
    m.layers.enable(2)
    return m
  }
  const variants=[],matrix=new T.Matrix4()
  function wheelMesh(lod){
    const rim=model(rotor,lod),g=new MeshBuilder()
    cabin(g,lod)
    const pods=new T.InstancedMesh(mesh(g.data(),view.solid).geometry,view.solid,n)
    pods.instanceMatrix.setUsage(T.DynamicDrawUsage)
    pods.layers.enable(MOVING);pods.layers.enable(2)
    pods.boundingSphere=new T.Sphere(new T.Vector3(),radius+4)
    for(let i=0;i<n;i++){
      const k=lacquer[i%6]
      pods.setColorAt(i,new T.Color((k>>16)/255,(k>>8&255)/255,(k&255)/255))
    }
    root.add(rim,pods)
    return {rim,pods}
  }
  let small=null
  function attractions(){
    const group=new T.Group(),turn=[]
    for(const s of swings){
      const m=model(chairs,s)
      m.position.set(s.x,ground(s.x,s.z)+s.h,s.z)
      turn.push(m);group.add(m)
    }
    const m=model(vinyl)
    m.position.set(express.x,ground(express.x,express.z)+.54,express.z)
    turn.push(m);group.add(m)
    const train=new T.Group(),car=model(coach)
    const line=[]
    // A distance table keeps each coupling spaced evenly around the ovals.
    let total=0
    for(let k=0;k<=256;k++){
      const p=track(k*TAU/256)
      if(k){const q=line[k-1].p;total+=Math.hypot(...p.map((v,i)=>v-q[i]))}
      line.push({p,s:total})
    }
    for(let i=0;i<7;i++)train.add(i?car.clone():car)
    train.position.set(coaster.x,ground(coaster.x,coaster.z),coaster.z)
    train.rotation.y=-coaster.yaw
    group.add(train)
    view.scene.add(group)
    return t=>{
      group.visible=t!==null
      if(!group.visible)return
      turn.forEach((m,i)=>m.rotation.y=-t*[.692,.582,.88][i])
      train.children.forEach((m,i)=>{
        const d=((t*3.89-i*1.63)%total+total)%total
        let lo=0,hi=256
        while(hi-lo>1){
          const mid=(lo+hi)>>1
          if(line[mid].s<=d)lo=mid
          else hi=mid
        }
        const a=TAU*(lo+(d-line[lo].s)/(line[hi].s-line[lo].s))/256,p=track(a),q=track(a+.008)
        m.position.fromArray(p)
        m.rotation.set(0,-Math.atan2(q[2]-p[2],q[0]-p[0]),Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2])),'YXZ')
      })
    }
  }
  return (t,range)=>{
    root.visible=range<2380
    if(!root.visible){if(small)small(null);return}
    const lod=range>522?1:0
    const {rim,pods}=variants[lod]??=wheelMesh(lod)
    if(variants[1-lod])variants[1-lod].rim.visible=variants[1-lod].pods.visible=false
    rim.visible=pods.visible=true
    const a=wheelAngle(t)
    rim.rotation.z=a
    for(let i=0;i<n;i++){
      const theta=a+i*TAU/n
      pods.setMatrixAt(i,matrix.makeTranslation(radius*Math.cos(theta),radius*Math.sin(theta),0))
    }
    pods.instanceMatrix.needsUpdate=true
    if(range<846&&!small)small=attractions()
    if(small)small(range<910?t:null)
  }
}
