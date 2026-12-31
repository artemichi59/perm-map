import {cornerMarkers} from './moto-park'
import {medianNose} from './forks'
import {overpass} from './flyovers'
import {shortSpan,railPortal} from './underpass'
import {krasavinskyDeck} from './krasavinsky-deck'
import {crossing} from './krasavinsky'
import {kamaDeck} from './kama-road'
import {riverDeck} from './kommunalny'
import {crest} from './pools'
import {railLandmarks} from './rail-bridges'
import {atUniversity,onKama,dzLocal} from './rail-crossing'
import {fence,wires,irbitVerge,tower} from './yards'
import {neighborhood} from './street-types'
import {civicArea} from './precincts'
import {drawCrossings} from './crossings'
import {drawDivider} from './divider'
import {divided,ground,clamp,along,length,roadY,rand,hash,pick,TAU,waterAt,center,bounds,bridges} from './geo'
import {STONE,WOOD,METAL,WHITE,ASPHALT,GLASS,WINDOW,LIGHT,BRICK,UP,GOLD,ROOF,GRAPHIC,BALLAST,BANK} from './mesh'

export function lamp(g,x,y,z,yaw,tall=true){
  const h=tall?8.3:4.15
  const f=g.frame(x,y,z,yaw)
  f.cylinder(0,-.28,0,.122,h+.28,0x565657,METAL,6,.064,false)
  f.cylinder(0,-.1,0,.187,.64,0x383a3a,METAL,7,.146)
  if(tall){
    f.beam([0,h-.6,0],[0,h+.25,1.72],.056,0x696668,METAL)
    f.box(0,h+.25,1.85,.38,.18,.91,0x4f5455,METAL)
    f.box(0,h+.151,1.85,.36,.089,.88,0xffd791,LIGHT)
  }else{
    f.cylinder(0,h,0,.3,.21,0x383435,METAL,8,.185)
    f.cylinder(0,h+.18,0,.186,.5,0xffdc9c,LIGHT,8,.26)
    f.cylinder(0,h+.68,0,.34,.27,0x35383d,METAL,8,0)
  }
}
function keepRight(f){
  const white=0xfbf8e9,blue=0x1550a2
  f.cylinder(0,-.21,0,.049,2.256,0x63686e,METAL,7)
  f.box(0,.51,0,.43,1.164,.27,white,WHITE)
  for(const h of [.22,.55,.88])f.box(0,h,0,.44,.14,.29,0xc72c2f,WHITE)
  for(const [r,d,color] of [[.406,0,0x707577],[.397,.024,white],[.36,.033,blue]]){
    const n=24
    const p=i=>[Math.cos(2*Math.PI*i/n)*r,1.855+Math.sin(2*Math.PI*i/n)*r,d+.065]
    for(let i=0;i<n;i++)f.tri([0,1.855,d+.065],p(i),p(i+1),color,WHITE)
  }
  f.quad([-.215,2,.11],[-.146,2.069,.11],[.141,1.782,.11],[.072,1.713,.11],white,WHITE)
  f.tri([-.067,1.651,.11],[.202,1.651,.11],[.202,1.92,.11],white,WHITE)
}
function deck(g,w,level) {
  const [k,width,flags,name,p,j]=w
  const l=length(p),main=length(bridges[j][4])>6700
  if(k===5&&main)return
  const wd=k===7?3.52:k===8?3.12:main&&k<4?Math.max(width+4,k===1&&name?21:14):width
  const n=Math.ceil(l/12),thick=main?2.05:Math.min(.88,width*.19)
  let old
  for(let step=0;step<=n;step++){
    const d=l*step/n,[x,z,a]=along(p,d),y=roadY(w,x,z)
    const f=g.frame(x,y,z,a)
    if(old){
      const s=wd/2
      g.quad(old.point(0,0,-s),f.point(0,0,-s),f.point(0,0,s),old.point(0,0,s),k<5?0x535559:0xa29784,ASPHALT,UP)
      g.quad(old.point(0,-thick,s),f.point(0,-thick,s),f.point(0,-thick,-s),old.point(0,-thick,-s),0x49474a,STONE,[0,-1,0])
      for(const t of [-s,s]){
        g.quad(old.point(0,-thick,t),f.point(0,-thick,t),f.point(0,.14,t),old.point(0,.14,t),0xaaa49a,STONE)
        if(level<2){
          g.beam(old.point(0,1.02,t),f.point(0,1.02,t),.065,0x595c61,METAL,4)
          g.beam(old.point(0,.41,t),f.point(0,.41,t),.045,0x565c5b,METAL,4)
          if(k<4)g.quad(old.point(0,.025,t*.91),f.point(0,.025,t*.91),f.point(0,.025,t*.91+.18),old.point(0,.025,t*.91+.18),0xe6decb,WHITE,UP)
        }
      }
    }
    old=f
  }
  if(level<2)for(let q=0;q<l;q+=3.25){
    const [x,z,a]=along(p,q),y=roadY(w,x,z),f=g.frame(x,y,z,a)
    for(const s of [-1,1])f.box(0,.5,wd*.5*s,.091,1.06,.085,0x585756,METAL)
    if(k<=3&&q%32.5===0){
      if(main||q>0)lamp(g,...f.point(0,0,-wd*.47),a)
    }
    if(k<=2&&q%9.75===0)f.plane(0,.04,0,4,.23,0xe5deca,WHITE)
  }
  if(wd>3&&k!==8&&k!==7&&l>10){
    const n=Math.max(1,Math.round(l/(main?64:35)))
    for(let j=0;j<n;j++){
      const [x,z,a]=along(p,(j+.5)*l/n),y=roadY(w,x,z)
      const s=main?-3:ground(x,z)-.35,h=y-s-thick
      if(h<.15)continue
      const f=g.frame(x,s,z,a)
      f.box(0,h*.5,0,main?4:1.45,h,wd*.66,0x958f86,STONE,0,false)
      f.box(0,h-.53,0,main?5:2.1,1.16,wd*.93,0xb3a99a,STONE,0,false)
      if(main)f.box(0,1.4,0,5.65,6,wd*.73,0x666561,STONE,0,false)
    }
  }
}
export function freePole(index,x,z,w=null){
  return !roadMouth(x,z,9)&&!index?.overlaps(x,z,.42,w,r=>r[0]<=4||r[0]===8||r[0]===7)&&!index?.house(x,z,.38)&&!index?.water(x,z)&&
    !index?.overlaps(x,z,2.61,w,r=>(r[5]>=0||r.rise)&&roadY(r,x,z)-ground(x,z)>.8)
}
function track(g,w,level,index){
  const [k,width,flags,name,p,bi]=w,len=length(p)
  const line=k===7,span=bi>=0,river=span&&onKama(bridges[bi][5])
  if(level>1)return
  const n=Math.max(1,Math.ceil(len/(level?6:3.4)))
  let prev,py
  const verge=(f,s,h)=>{
    let width=1.85+Math.min(8.63,h*1.192)
    // The lane makes a sharp turn around the north side of the short bridge.
    // Tuck the fill behind the splayed concrete wall, including the bottom seam.
    if(Math.abs(f.x-3922.2)<39&&Math.abs(f.z+10406.45)<15){
      const left=f.x<3922.2
      const north=f.point(0,0,s)[2]<f.z
      if(north&&left)width=Math.min(width,4.84)
      const t=Math.abs(f.x-3922.2)
      if(t<9.6){
        const p=f.point(0,0,s*(north&&left?4.38:6.9))
        p[0]+=(left?-1:1)*Math.max(0,(north&&left?7.12:9.6)-t)
        p[1]=ground(p[0],p[2])-.58
        return p
      }
    }
    const q=f.point(0,0,s*width)
    q[1]=Math.min(f.y-.195,ground(q[0],q[2])-.59)
    return q
  }
  for(let i=0;i<=n;i++){
    const [x,z,a]=along(p,i*len/n),y=roadY(w,x,z),f=g.frame(x,y,z,a)
    const h=y-ground(x,z)
    if(prev){
      for(const t of [-1,1]){
        const s=.76*t
        g.beam(prev.point(0,.107,s),f.point(0,.107,s),.074,0x877c6e,METAL,4)
        if(!level)g.beam(prev.point(0,.154,s),f.point(0,.154,s),.037,0xc2bdb0,METAL,4)
      }
      if(line&&!span){
        const w=1.846,lifted=Math.max(h,py)>.045
        const trackbed=lifted||!index?.overlaps(x,z,1.85,null,r=>!r.tube&&r[5]<0&&r[0]<=5)
        if(trackbed){
          const A=(i-1)*len/n,B=i*len/n
          g.quad(prev.point(0,.032,-w),f.point(0,.032,-w),f.point(0,.032,w),prev.point(0,.032,w),0x847d72,BALLAST,UP,[A,-w,B,w])
          for(const t of [-1,1]){
            const a=prev.point(0,.032,w*t),b=f.point(0,.032,w*t)
            const edge=verge(f,t,h),last=verge(prev,t,py)
            if(t>0)g.quad(b,a,last,edge,0x81805f,BANK)
            else g.quad(a,b,edge,last,0x81805f,BANK)
          }
        }
      }
      if(!level||line&&span){
        g.beam(prev.point(0,6.2,0),f.point(0,6.2,0),line?.027:.023,0x3c3936,METAL,4)
        if(line)g.beam(prev.point(0,6.56,0),f.point(0,6.56,0),.017,0x4a4541,METAL,3)
      }
    }
    prev=f;py=h
  }
  if(level)return
  if(line){
    if(span)for(let d=.4;d<len;d+=.685){
      const [x,z,a]=along(p,d),y=roadY(w,x,z)
      g.box(x,y+.041,z,.226,.126,2.59,0x574b46,WOOD,a,false)
    }
  }
  if(len<11||river||span&&atUniversity(bridges[bi][5]))return
  for(let d=Math.min(8,len/2);d<len;d+=line?43:31){
    const [x,z,a]=along(p,d),y=roadY(w,x,z),f=g.frame(x,y,z,a)
    if(Math.abs(x+2168)<37&&Math.abs(z+950)<35&&Math.abs(dzLocal(x,z)[1])<9)continue
    // Avoid the other running track even where two OSM paths share a tile.
    for(const off of (line?[3.25,-3.25,5.4,-5.4,8.72,-8.72]:[2.87,-2.87,4.33,-4.33,6.86,-6.86,9.18,-9.18,12,-12])){
      const [u,,v]=f.point(0,0,off)
      if(index?.overlaps(u,v,.69,null,r=>r[5]>=0&&r[0]<=6)||!freePole(index,u,v,w)||index?.closest(u,v,2.22,q=>q!==w&&(q[0]===7||q[0]===8)))continue
      const base=ground(u,v)-y
      f.cylinder(0,base-.23,off,.13,(line?7.72:6.87)-base,line?0x9b9993:0x727575,METAL,7,.084)
      const h=line?7.18:6.62
      f.box(0,h,off*.5,.086,.11,Math.abs(off)+.56,0x47484a,METAL)
      f.beam([0,h-1.23,off],[0,h,off*.33],.051,0x616261,METAL,4)
      f.cylinder(0,6.2,0,.034,h-6.2,0x363539,METAL,4)
      if(line)for(const i of [0,1,2])f.cylinder(0,6.657+i*.128,0,.079,.067,0x674537,METAL,5)
      break
    }
  }
}
import {roadMouth} from './tunnel-plan'
import {pontoon} from './pontoons'
import {campusFence} from './campus'
import {tunnelMeshes} from './tunnels'
import {bankFence} from './river-blocks'
import {stadiumWall} from './stadium'
import {lasva,promenade} from './boulevard'
import {clubFence} from './zakam-plan'
export function infrastructure(c,g,level,index) {
  railLandmarks(c,g,level)
  tunnelMeshes(c,g,level)
  for(const w of c.w){
    if(w[0]===18||w[0]===19){
      if(level<2)cornerMarkers(g,w,level,index)
      continue
    }
    const [k,width,flags,name,p,bi]=w
    if(flags&4)continue
    if(k===16){if(level<3)pontoon(g,w,level);continue}
    if(w.stadium){if(level<3)stadiumWall(g,w,level);continue}
    if(bi>=0){
      const id=bridges[bi][5]
      if(crest(id)){
        if(k===7)track(g,w,level,index)
        continue
      }
      if(bridges[bi].rise&&length(bridges[bi][4])<=7500)overpass(g,w,level,index,lamp)
      else if(id===shortSpan)railPortal(g,w,level)
      else if(crossing(id)){
        if(id===24963560)krasavinskyDeck(g,p,level)
      }else if(riverDeck(id)){
        if(id===167488546)kamaDeck(g,p,level)
      }else if(!atUniversity(id)&&!onKama(id))deck(g,w,level)
      if(k===7||k===8)track(g,w,level,index)
      continue
    }
    if(w.rise&&level<3)overpass(g,w,level,index,lamp)
    if(level>=2)continue
    const l=length(p)
    if(w.university){campusFence(g,w,level);continue}
    if(k===9&&Math.abs(p[0]+15525.2)<.08&&Math.abs(p[1]+437.8)<.08){bankFence(g,p,level);continue}
    if(k===9&&w[6]>=16){fence(g,w,level);continue}
    if(w.splitStart){
      const nose=medianNose(w,index)
      if(nose)keepRight(g.frame(nose.x,ground(nose.x,nose.z),nose.z,nose.yaw))
    }
    if(k===15||neighborhood(w)){wires(g,w,level,index);continue}
    if(k===17){drawDivider(g,w,level);continue}
    if(k<=3&&divided(name,p))continue
    if(k<=3){
      if(lasva(w))promenade(g,w,level,index)
      if(l>12&&k<3)for(let d=15;d<l;d+=k===1?38:43){
        const s=k===1&&name?1.05:.63
        const [x,z,a]=along(p,d,-width*.5-s)
        if(freePole(index,x,z,w)&&roadY(w,x,z)-ground(x,z)<.9)lamp(g,x,ground(x,z),z,a)
      }
      if(level===0&&width>4)for(let t of [-1,1]){
        let old=null
        for(let d=0;d<l+5;d+=5){
          const [x,z]=along(p,Math.min(d,l),width*.5*t)
          if(roadMouth(x,z,2.18)||w.rise&&roadY(w,x,z)>ground(x,z)+.15){old=null;continue}
          const cur=[x,ground(x,z)+.061,z]
          if(old){
            const blocked=u=>{
              const a=old[0]+(x-old[0])*u,b=old[2]+(z-old[2])*u
              return index.overlaps(a,b,.29,w,r=>r[0]<=4||r[0]===8)||index.bays?.some(([X,Z,yaw,width,depth])=>{
                if(Math.abs(X-a)>6||Math.abs(Z-b)>6)return false
                const c=Math.cos(yaw),s=Math.sin(yaw)
                return Math.abs((X-a)*c+(Z-b)*s)<width*.5+.32&&Math.abs((Z-b)*c-(X-a)*s)<depth*.5+.21
              })
            }
            let a=0,b=1
            if(blocked(.5)) { old=cur;continue }
            while(a<.49&&blocked(a))a+=.0833
            while(b>.51&&blocked(b))b-=.0833
            const mix=f=>old.map((v,i)=>v+(cur[i]-v)*f)
            if(b-a>.13)g.beam(mix(a),mix(b),.094,0xb8b4a8,STONE,4)
          }
          old=cur
        }
      }
    }
    if(k===7||k===8)track(g,w,level,index)
    if(k===9||k===10||k===11){
      if(w.faculty||civicArea(...center(p)))continue
      const school=k===9&&clubFence(p)
      if(level===1&&k!==10)continue
      const r=rand(hash(p[0],p[1]))
      const height=k===10?(Math.abs(p[0])<2700&&p[1]<-1250?.33:2.25):k===11?1.1:1.54
      const col=k===10?pick([0xbb9a83,0xa58974,0xa9aaa7],r):k===11?0x57733d:0x5b6662
      let prev
      for(let d=0;d<l+5;d+=5){
        if(school&&d>35&&d<85){prev=null;continue}
        const [x,z,a]=along(p,Math.min(d,l)),y=ground(x,z),f=g.frame(x,y,z,a)
        if(prev){
          if(k===9){
            for(let dy of [.41,1.39])g.beam(prev.point(0,dy,0),f.point(0,dy,0),.039,col,METAL,3)
            f.box(0,.66,0,.105,1.82,.1,col,METAL)
          }else g.quad(prev.point(0,height<.5?-4:-.29,0),f.point(0,height<.5?-4:-.29,0),f.point(0,height,0),prev.point(0,height,0),col,k===10?BRICK:STONE)
        }
        prev=f
      }
    }
  }
  if(c.x===-12288&&c.z===-6144&&level<2)irbitVerge(g,level)
  drawCrossings(c,g,level)
  if(level>1)return
  for(const [k,x,z,name,h] of c.n){
    const y=ground(x,z)
    if(k===1&&level===0&&freePole(index,x,z))lamp(g,x,y,z,0,false)
    if(k===8||k===7){
      const H=clamp(h||(k===7?28:44),5,185)
      if(k===8){
        for(let i=0;i<6;i++)g.cylinder(x,y-1+H*i/6,z,2.46-.21*i,H/6+1,i%2===0?0xaa5741:0xe9e5dd,STONE,10,2.25-.21*i)
      }else g.cylinder(x,y-1,z,.68,H+1,0x777880,METAL,6,.18)
      g.cylinder(x,y+H,z,.22,.58,0xff3b20,LIGHT,5)
    }
    if(k===10)tower(g,x,z,index,level)
  }
}
