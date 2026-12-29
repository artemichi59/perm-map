import {ground,rand,hash,along,length,pick,TAU,clamp} from './geo'
import {WOOD,METAL,STONE,GLASS,BRICK,ROOF,UP,LIGHT,tint} from './mesh'
import {neighborhood,irbitName,irbitPoint} from './street-types'
const metal=0x464549
const colors=[0x776350,0x8e4439,0x46695b,0xab8156,0xb8b8ac,0x776450,0x302f36,0x317561]
export function fence(g,w,level){
  const [,,,,p,,k,id,side]=w,r=rand(id)
  const dx=p[2]-p[0],dz=p[3]-p[1],l=Math.hypot(dx,dz),yaw=Math.atan2(dz,dx)
  if(l<.25)return
  const f=g.frame(p[0],0,p[1],yaw),iron=k===22,picket=k===19,wood=k===16||picket||k===21
  const h=iron?1.84:picket?1.07:k===23?2.11:wood?1.62+r()*.28:1.86+r()*.34
  const c=tint(colors[k-16],.912+.183*r()),n=Math.ceil(l/(iron?3.15:3.24)),bay=l/n
  const gate=k!==22&&k!==23&&l>12?(id%2===0?n-2:1):-1
  const y=x=>{const [u,,v]=f.point(x,0,0);return ground(u,v)}
  const panel=(x,z,a,b,c,m)=>{
    f.quad([x,a-.19,0],[z,b-.19,0],[z,b+h,0],[x,a+h,0],c,m,[-f.S*side,0,f.C*side],[x,0,z,h+.19])
  }
  if(level>0){if(!iron)panel(0,l,y(0),y(l),c,wood?45:42);return}
  let prev=y(0)
  for(let i=0;i<=n;i++){
    const x=i*bay,Y=y(x)
    const hinge=i===gate||i===gate+1
    const width=iron?.137:hinge?.149:.101
    f.box(x,Y+h*.5,0,width,h+.312,width,iron?0x373539:hinge?metal:tint(c,.66),wood?WOOD:METAL)
    if(!i)continue
    const a=x-bay,b=x
    if(iron||picket||k===21){
      for(let dy of iron?[.18,.332,h-.232,h-.073]:[.329,h-.213])f.beam([a,prev+dy,0],[b,Y+dy,0],iron?.027:.047,iron?0x262326:tint(c,.77),iron?METAL:WOOD,4)
      const count=Math.ceil(bay/(iron?.139:picket?.165:.17))
      for(let j=0;j<count;j++){
        const u=(j+.5)/count,v=a+bay*u,H=h+(iron?-.073:r()*.117)
        const base=prev+(Y-prev)*u
        const tone=tint(c,.792+.336*r()),width=iron?.026:picket?.099:bay/count-.011
        f.face(v,base+H*.5+.063,.032,width,H-.104,tone,wood?WOOD:METAL)
        if(iron||picket)f.frame(v+width*.45,0,.034,Math.PI*.5).face(0,base+H*.5+.063,0,iron?.026:.052,H-.104,tint(tone,.77),wood?WOOD:METAL)
        if(iron&&j%3===0)for(let dy of [.264,h-.15])f.face(v,base+dy,.047,.237,.037,0x29272a,METAL)
      }
    }else{
      const col=i===gate?tint(c,1.08):c
      panel(a,b,prev,Y,col,wood?45:42)
      f.beam([a,prev+h,0],[b,Y+h,0],.042,tint(col,1.26),METAL,4)
      // Board seams and steel ribs use metric UVs. Only posts and caps need volume.
    }
    if(i===gate){
      f.box(x-bay*.5,Y+h*.5,.009,.064,h,.107,0x3a3836,METAL)
      f.box(x-bay*.5+.152,Y+h*.56,.026*side,.173,.088,.159,metal,METAL)
      f.box(x-bay+.53,Y+h*.665,.097*side,.451,.28,.158,0x334e55,METAL)
      f.box(x-bay+.53,Y+h*.712,.191*side,.252,.023,.05,0x181e21,METAL)
    }
    prev=Y
  }
}
function wire(g,p,q,sag,r=.017){
  const n=5
  let prev=p
  for(let i=1;i<=n;i++){
    const a=i/n,next=[p[0]+a*(q[0]-p[0]),p[1]+a*(q[1]-p[1])-sag*4*a*(1-a),p[2]+a*(q[2]-p[2])]
    g.beam(prev,next,r,0x2b2928,METAL,3)
    prev=next
  }
}
// Keep the insulators, arm and the two neighbouring spans in a single frame.
// A way may be split anywhere by export. Interpolate its height at artificial
// endpoints, so that there is no kink in a conductor between two towers.
const junctions=new WeakMap()
function onSpillway(x,z){
  const t=z+12711.7+(x-5641.4)*32.5/386.6
  return x>5640&&x<6040&&t>2&&t<19
}
function powerGrid(index){
  if(junctions.has(index))return junctions.get(index)
  const nodes=new Map()
  function point(x,z){
    const key=x+','+z
    let p=nodes.get(key)
    if(!p){p={x,z,y:onSpillway(x,z)?20:ground(x,z),near:[]};nodes.set(key,p)}
    return p
  }
  for(const c of index.tiles){
    for(const [k,x,z,,h] of c.n)if(k===10)point(x,z).h=h||(onSpillway(x,z)?34:24)
    for(const w of c.w)if(w[0]===15){
      let prev=null
      for(let j=0;j<w[4].length;j+=2){
        const q=point(w[4][j],w[4][j+1])
        if(prev&&prev!==q){q.near.push(prev);prev.near.push(q)}
        prev=q
      }
    }
  }
  for(const p of nodes.values()){
    let x=0,z=0
    for(const q of p.near){
      const a=2*Math.atan2(q.z-p.z,q.x-p.x)
      x+=Math.cos(a);z+=Math.sin(a)
    }
    p.a=Math.atan2(z,x)*.5
    p.top=p.y+(p.h||24)*.89
  }
  function end(p,q){
    for(let i=0;i<12&&!q.h&&q.near.length===2;i++)[p,q]=[q,q.near.find(t=>t!==p)||p]
    return q
  }
  for(const p of nodes.values())if(!p.h&&p.near.length===2){
    const [a,b]=p.near.map(q=>end(p,q))
    const l=Math.hypot(p.x-a.x,p.z-a.z),r=Math.hypot(p.x-b.x,p.z-b.z)
    if(a.h&&b.h&&l+r>0)p.top=(b.top*l+a.top*r)/(l+r)-Math.min(3.78,(l+r)*.02)*4*l*r/((l+r)**2)
  }
  junctions.set(index,point)
  return point
}
export function tower(g,x,z,index,level){
  const p=powerGrid(index)(x,z),y=p.y,H=p.h||24
  const f=g.frame(x,y,z,p.a),iron=0x696867
  if(onSpillway(x,z)){
    f.box(0,-11,0,4.96,22,4.94,0x888277,STONE)
    f.box(0,-.6,0,6.22,1.2,6.16,0xb0aea4,STONE)
  }
  const ax=(i,h)=>i*(1.82-1.55*h)
  for(let i of [-1,1])for(let j of [-1,1]){
    const leg=h=>[ax(i,h),H*h,ax(j,h)]
    f.beam(leg(-.03),leg(1),.119,iron,METAL,4,.077)
    if(!level)for(let k=0;k<7;k++){
      const b=(k+1)*.125
      f.beam(leg(k*.125),[ax(-i,b),H*b,ax(j,b)],.047,iron,METAL,3)
      f.beam(leg(k*.125),[ax(i,b),H*b,ax(-j,b)],.047,iron,METAL,3)
    }
  }
  f.box(0,H*.89,0,.43,.259,8.79,0x626465,METAL)
  for(const s of [-3.92,3.92])f.beam([0,H*.89,s],[0,H*.781,0],.103,iron,METAL,4)
  for(const s of [-3.8,0,3.8]){
    f.cylinder(0,H*.89-.63,s,.095,.66,0x374447,GLASS,5)
    if(!level)for(let i=1;i<=5;i++)f.cylinder(0,H*.89-.108*i,s,.16,.06,0x697777,GLASS,6)
  }
}
export function wires(g,w,level,index){
  const [k,width,flags,name,p]=w
  if(k===15){
    const point=powerGrid(index)
    let prev
    for(let j=0;j<p.length;j+=2){
      const v=point(p[j],p[j+1])
      if(prev){
        const l=Math.hypot(v.x-prev.x,v.z-prev.z),sag=Math.min(3.78,l*l/9250)
        const a=g.frame(prev.x,prev.top-.6,prev.z,prev.a)
        const b=g.frame(v.x,v.top-.6,v.z,v.a)
        for(const s of [-3.8,0,3.8])wire(g,a.point(0,0,s),b.point(0,0,Math.cos(v.a-prev.a)>0?s:-s),sag,.029)
      }
      prev=v
    }
    return
  }
  if(!neighborhood(w)||k===4||!(w[6]&8)&&name!==irbitName)return
  const l=length(p),n=Math.max(1,Math.round(l/37))
  if(l<12)return
  const irbit=name===irbitName
  const off=(irbit?1:p[0]<p.at(-2)?-1:1)*(width*.5+(irbit?4.89:2.16))
  let prev
  for(let i=0;i<=n;i++){
    const [x,z,a]=along(p,clamp(l*i/n,0,l),off),y=ground(x,z)
    const f=g.frame(x,y,z,a)
    if(i!==n&&!index?.overlaps(x,z,.36,w)&&!index?.house(x,z,.39)){
      const concrete=0xa9a49a
      f.cylinder(0,-.43,0,.157,8.48,concrete,STONE,6,.113)
      if(hash(x,z)%3===1)f.beam([0,6.781,0],[.6,-.206,1.225],.146,concrete,STONE,5)
      f.box(0,7.71,0,.143,.097,1.4,metal,METAL)
      for(let s of [-.55,0,.55])f.cylinder(0,7.74,s,.069,.167,0x383e41,GLASS,6)
      f.beam([0,5.24,0],[0,5.94,-1.2*Math.sign(off)],.049,metal,METAL,5)
      f.box(0,5.931,-1.38*Math.sign(off),.293,.19,.73,0x686766,METAL)
      f.box(0,5.82,-1.38*Math.sign(off),.24,.08,.68,0xffdfaf,LIGHT)
      if(!level&&irbit)f.box(0,1.67,-.23,.56,.76,.364,0xb5b1aa,METAL)
    }
    if(prev)for(let s of [-.55,0,.55])wire(g,prev.point(0,7.86,s),f.point(0,7.86,s),.57+s*.15,.018)
    prev=f
  }
}
export function irbitVerge(g,level){
  const f=g.frame(-11938,0,-5776,-.1691)
  for(let i=0;i<2;i++){
    const y=i===0?3:5.1
    let prev
    for(let j=0;j<=25;j++){
      const x=15-j*(i===0?2.32:9.6),z=i===0?2.53:-5.23
      const [u,,v]=f.point(x,0,z)
      const p=[u,ground(u,v)+.057,v]
      if(prev&&i===0)g.beam(prev,p,.083,0xc6bdac,STONE,4)
      prev=p
    }
  }
  if(level)return
  const r=rand(472611)
  // Wildflowers and twiggy verge grass in the wider strips between driveways.
  for(let i=0;i<235;i++){
    const X=r()*241-229,Z=-3.121-r()*4.7
    if(X> -20&&X< -12||X< -46&&X> -59||X< -58&&Z> -5)continue
    const [u,,v]=f.point(X,0,Z),h=.25+r()*.46,y=ground(u,v),c=pick([0x718236,0x768b41,0x9a9e4d,0x83953b],r)
    g.reserve(4,6);g.indices(g.n)
    for(let j=0;j<4;j++)g.vertex(u,y-.057,v,h*1.67,h,r()*.22,j===1||j===2?1:0,j<2?0:1,c,50)
    if(i%9===0)for(let q of [-.13,0,.16])g.sphere(u+q,y+h*.7,v,.052,.088,.052,0x735b95,0,5,3)
  }
  for(let [x,z,h] of [[-9,-12.4,13],[-34,-13.77,12],[3.5,-11,11.46],[-2,8.89,13.12],[12,9.6,11.05],[-41,8.421,9.2]]){
    const [u,,v]=f.point(x,0,z)
    g.reserve(4,6);g.indices(g.n)
    for(let j=0;j<4;j++)g.vertex(u,ground(u,v)-.07,v,h*.576,h,.392,j===1||j===2?1:0,j<2?0:1,0x88984f,33)
  }
}
