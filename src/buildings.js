import {ground, rand, hash, pick, clamp, center, contains, inArea, bounds, TAU} from './geo'
import {UP, STONE, METAL, GLASS, WINDOW, LIGHT, WOOD, ROOF, GOLD, BRICK, BARK, WALL, GRAPHIC, tint, norm} from './mesh'
import {cottage,drawCottage} from './houses'
import {customBuilding} from './landmarks'

const concrete=[0xe5dbca,0xd6cdc0,0xccc6b9,0xe5dac8,0xd7c4ac,0xc8bdac,0xdad5cc]
const palette=[
  [0x9d8b7b,0x9e9f96,0xc2afa3,0xb6ab9c],
  [0xbd9364,0xb7ac94,0xe2ce9e,0x8ca1a0,0xba9c7c,0xc9b98e,0x9e765d,0x93a78f,0xa47653],
  [0xcd997a,0xd7b592,0xd9c7b0,0xd6997b,0xc9bca7,0xe3d8bf,0xbc8165],
  concrete,concrete,
  [0xe5bb81,0xabc3bd,0xf2dca5,0xdca590,0xbed3ca,0x9ebbc7,0xefce9d],
  [0xe7ddce,0xf0eae2,0xd6c0a8,0xe6d1b4,0xe6e2da,0xc1cbd0],
  [0xc6d4dc,0xb8c2c7,0xd7d5cb,0xe5dbcf,0xc4c9cc],
  [0xbd9a83,0xa4a5a1,0xb8b4a8,0xd0c5b0,0xc7b09e,0xabb2b4],
  [0xe7d7c3,0x999fa6,0xcab9a5,0xc9d1d4,0xd5ccc0],
  [0xf2dfb1,0xf5eddc,0xe5dfce,0xce9d8b], [0xbbc2bc,0xb3b7b9,0x9c9d94],
  [0xe1cea7,0xd3c8b8,0xdfc6b4,0xd59d7a,0xbcbec4],
  [0xad987f,0xb5aaa0,0x9e948a,0xa88b73],
  [0xe8d5b0,0xead4ba,0xe7bf8a,0xe4dbc5,0xd2b59b], [0xbeb9ae,0x918d88]
]
const roofPal=[0x6c7476,0x758083,0x606463,0x6b7478,0x867c75,0x7b7c77,0x777779]
const houseRoofs=[0x6f797a,0x865449,0x805b4f,0x537169,0x7f888a,0x625a53,0x5e7582,0x914f42]
const accents=[0xb6a48f,0x9b7665,0x926e56,0x82909b,0xc09a73,0x7f8585]
function shape(p){
  let len=0,yaw=0,area=0
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    let x=p[i]-p[j],z=p[i+1]-p[j+1],l=x*x+z*z
    if(l>len){len=l;yaw=Math.atan2(z,x)}
    area+=p[j]*p[i+1]-p[i]*p[j+1]
  }
  const C=Math.cos(yaw),S=Math.sin(yaw)
  let left=Infinity,right=-Infinity,back=Infinity,front=-Infinity
  for(let i=0;i<p.length;i+=2){
    const u=p[i]*C+p[i+1]*S,v=-p[i]*S+p[i+1]*C
    left=Math.min(left,u);right=Math.max(right,u);back=Math.min(back,v);front=Math.max(front,v)
  }
  const u=(left+right)/2,v=(back+front)/2,w=right-left,d=front-back
  return {x:u*C-v*S,z:u*S+v*C,w:Math.max(w,d),d:Math.min(w,d),a:w>=d?yaw:yaw+Math.PI/2,compact:Math.abs(area*.5/(w*d||1))}
}
export function buildingData(b){
  if(b.data)return b.data
  const [id,k,n,h,style,p,holes,name,ad,year]=b,r=rand(hash(id))
  const rect=shape(p),{x,z,w,d,a}=rect,y=ground(x,z)
  const color=pick(palette[k],r),roof=pick(style?houseRoofs:roofPal,r)
  const privateHouse=k===1||k===0
  let lo=y,hi=y
  for(let i=0;i<p.length;i+=2){
    const v=ground(p[i],p[i+1]);lo=Math.min(lo,v);hi=Math.max(hi,v)
  }
  const base=Math.max(y,hi-Math.min(1.9,h*.025))
  const top=base+h*.1
  const gable=style&&rect.compact>.805&&d>1.5&&d<29&&!holes
  const extra=gable?clamp(d*(k===1?.384:.23),1.05,privateHouse?4.35:4.8):0
  const facade=WALL+k+256*(hash(id)%128)
  return b.data={id,k,n,p,holes,x,z,w,d,a,y,lo,hi,base,top,extra,facade,rect,color,roof,privateHouse}
}
export function wallInfo(b,j,i){
  const d=buildingData(b),{k,p,base,top,n}=d
  const x=(p[i]+p[j])*.5,z=(p[i+1]+p[j+1])*.5,dx=p[j]-p[i],dz=p[j+1]-p[i+1]
  const l=Math.hypot(dx,dz),a=Math.atan2(dz,dx)
  const bays=Math.max(1,Math.round(l/(k===1?2.75:k===8?5.8:k===9?4.85:k===7?2.7:k===5?3.3:k===6?3.45:3.17)))
  return {x,z,l,a,bays,step:l/bays,floor:(top-base)/n}
}
function pitched(m,d,style) {
  const {x,z,top,w,a,extra,roof,color}=d
  const f=m.frame(x,top,z,a),u=w/2+.24,v=d.d/2+.27,r=style===1?u:Math.max(.02,u-v*.85)
  const h=extra
  const C=Math.cos(a),S=Math.sin(a),hyp=Math.hypot(v,h)
  for(let sign of [-1,1]){
    m.quad(f.point(-u,0,sign*v),f.point(u,0,sign*v),f.point(r,h,0),f.point(-r,h,0),roof,ROOF,[-S*sign*h/hyp,v/hyp,C*sign*h/hyp])
    const t=style===1?0:u-r,l=Math.hypot(h,t)
    m.tri(f.point(u*sign,0,-v),f.point(u*sign,0,v),f.point(r*sign,h,0),style===1?color:roof,style===1?STONE:ROOF,[sign*C*h/l,t/l,sign*S*h/l])
  }
}
export function buildHouse(m,b,level,index=null) {
  const d=buildingData(b),{k,n,id,p,holes,x,z,y,w,lo,base,top,extra,a,privateHouse,color,facade,roof}=d
  if(level===3&&(top-y<8||w<10))return
  if(customBuilding(m,b,d,level))return
  if(cottage(d)){drawCottage(m,b,d,level,index);return}
  if(k===11){
    m.cylinder(x,lo-.4,z,d.d*.5,top-lo+.4,color,METAL,level<=1?18:9)
    if(level===0)m.cylinder(x,top,z,d.d*.5,.95,tint(color,.83),ROOF,18,d.d*.16)
    return
  }
  const add=(path,interior)=>{
    for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
      const x1=path[i],z1=path[i+1],x2=path[j],z2=path[j+1],dx=x2-x1,dz=z2-z1
      const l=Math.hypot(dx,dz)
      if(l<.07)continue
      const N=[-dz/l,0,dx/l]
      const height=top-base
      const blank=l<(k===1?1.6:2.2)||k===15||k===0&&w<6
      const shade=blank?STONE:facade
      const bottom=k===15?top-.28:base
      const bays=interior?Math.max(1,Math.round(l/3.4)):wallInfo(b,j,i).bays
      m.quad([x1,bottom,z1],[x2,bottom,z2],[x2,top,z2],[x1,top,z1],color,shade,N,[0,0,bays,n])
      if(k!==15&&level<3){
        const foot=base+.32
        m.quad([x1+N[0]*.027,lo-.65,z1+N[2]*.027],[x2+N[0]*.027,lo-.65,z2+N[2]*.027],[x2+N[0]*.027,foot,z2+N[2]*.027],[x1+N[0]*.027,foot,z1+N[2]*.027],tint(color,.63),STONE,N)
      }
      if(l>1&&level<=1&&!interior){
        const f=m.frame((x1+x2)/2,top,(z1+z2)/2,Math.atan2(dz,dx))
        if(!extra&&k!==0&&k!==15)f.box(0,.13,0,l+.08,.33,.29,tint(color,1.035),STONE,0,false)
        if((k===5||k===14||k===10)&&l>4){
          f.box(0,-.31,.13,l+.26,.33,.4,0xefe8d3,STONE,0,false)
          f.box(0,-.63,.08,l+.14,.105,.26,0xd6d0bc,STONE,0,false)
          if(n>1)f.box(0,-height+height/n,.08,l,.18,.22,0xf1e5cb,STONE,0,false)
        }
        if(k===15)for(let end of [-1,1])f.box(end*(l/2-.15),-height/2,0,.13,height,.13,0x605c57,METAL)
      }
    }
  }
  add(p,false)
  if(holes)for(const hole of holes)add(hole,true)
  m.polygon(p,holes,top,k===15?color:roof,ROOF)
  if(extra)pitched(m,d,b[4])
  const r=rand(hash(id,17))
  if(level<2&&w>5){
    const f=m.frame(x,top,z,a)
    if(k===10){
      const radius=clamp(d.d*.27,1.15,6)
      f.cylinder(0,0,0,radius,radius*1.1,0xf3eddb,STONE,12)
      f.lathe(0,radius,0,[[0,radius],[radius*.5,radius*1.1],[radius,radius*.77],[1.55*radius,.01]],r()<.6?0xe8b54b:0x638d86,GOLD,16)
      f.box(0,radius*2.75,0,.13,1.6,.13,0xecc96e,GOLD)
      f.box(0,radius*2.82,0,1,.12,.13,0xecc96e,GOLD)
    } else if(extra||privateHouse){
      if(r()<.77)f.box(w*.15,extra*.59+.52,d.d*.13,.52,extra+1.6,.64,0x9e7864,BRICK)
    }else if(k!==15&&k!==13){
      // Lift houses, flues and vents follow the real outline, including courtyards.
      let count=clamp(Math.round(w/22),1,12)
      for(let j=0;j<count;j++){
        const tx=w*((j+.5)/count-.5),tz=(r()-.5)*d.d*.23
        const [cx,,cz]=f.point(tx,0,tz)
        if(!inArea(p,holes,cx,cz))continue
        const sz=clamp(d.d*.19,1,3.3)
        const h=n>=7?2.7:1.35
        if(n>2||r()<.48){
          f.box(tx,h*.5,tz,sz*1.38,h,sz,tint(color,.84),STONE,0,false)
          f.box(tx,h,tz,sz*1.38+.35,.17,sz+.35,tint(roof,.73),ROOF,0,false)
        }
        if(level===0||n>4)for(let u=0;u<3;u++){
          const px=tx+(r()-.5)*w/count,pz=tz+(r()-.5)*d.d*.72
          const [ax,,az]=f.point(px,0,pz)
          if(inArea(p,holes,ax,az))f.box(px,.48,pz,1.21,1.12,.74,tint(color,.91),STONE,0,false)
        }
      }
    }
  }
}
