import {northTile} from './north-bank-plan'
import {northWalk,riverLamp} from './north-bank'
import {nearBank,bankUV,bankPoint} from './kama-steps'
import {nevskyTile,basin} from './nevsky-plan'
import {nevskySquare} from './nevsky'
import {shoppingLots} from './bravo'
import {parking} from './parking'
import {lasva} from './boulevard'
import {apron,placement,stopSign} from './platforms'
import {neighborhood} from './street-types'
import {civicArea} from './precincts'
import {pairedLights} from './divider'
import {passage} from './crossings'
import {divided,hash,rand,pick,clamp,TAU,nearby,ground,waterAt,along,length,inArea,contains,closest,center,bounds,roadY} from './geo'
import {STONE,METAL,GLASS,WOOD,WINDOW,WHITE,LIGHT,RED,ROOF,GOLD,tint} from './mesh'
import {graph,print} from './paint'
import {lamp,freePole} from './infrastructure'
import {stationBuilding} from './forecourts'
import {buildingData} from './buildings'
const charcoal=0x393d3d,white=0xf1ede3,silver=0xb8babc,steel=0x707477,glass=0x405e69,teal=0x2e7d78,red=0xcd4432,blue=0x367ca8,yellow=0xf2b633,wood=0xa97546
const PI=Math.PI
const position=(x,z,a,u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v]
export function bench(f,len=2.02,detail=true){
  const planks=detail?4:1
  for(let j=0;j<planks;j++){
    f.box(0,.48,((j+.5)/planks-.5)*.504,len,.074,.476/planks,j%2?0xa47852:0xaf7750,WOOD)
    if(j<3)f.box(0,detail?.64+j*.137:.739,-.23, len,detail?.112:.397,.074,j%2?0x926140:0xa87849,WOOD)
  }
  for(let t of [-1,1]){
    f.box(t*len*.383,.201,0,.092,.528,.417,charcoal,METAL)
    f.box(t*len*.383,.661,-.256,.075,.66,.071,charcoal,METAL)
    if(detail)f.box(t*len*.383,.665,0,.058,.046,.511,charcoal,METAL)
  }
}
function bin(f){
  f.cylinder(0,-.127,0,.186,.815,0x47544e,METAL,8,.216)
  f.cylinder(0,.671,0,.228,.046,0x1b1c1a,METAL,8)
  f.cylinder(0,.481,0,.223,.12,0x717673,METAL,8)
  f.cylinder(0,.712,0,.19,.009,0x131518,METAL,8)
}
function shelter(f,name,level,tram=false){
  const col=0x343e44
  f.box(0,-.042,0,5.19,.227,2.07,0xb2afa8,STONE)
  f.box(0,2.71,0,5.42,.161,2.28,col,METAL)
  f.box(0,2.844,0,5.4,.126,2.26,0x565f62,METAL)
  for(let i=-2;i<=2;i++){
    f.box(i*1.23,1.273,-.884,.078,2.85,.071,col,METAL)
    if(i<2)f.face(i*1.23+.615,1.45,-.913,1.226,2.36,glass,GLASS)
  }
  for(let t of [1,-1])f.box(t*2.456,1.381,.765,.093,2.59,.083,col,METAL)
  f.box(0,2.445,.921,5.093,.433,.183,col,METAL)
  f.box(0,2.668,.989,5.148,.082,.156,red,METAL)
  if(name)print(f,0,2.457,1.037,name,.274,4.8,white,true)
  else print(f,0,2.46,1.034,'ОСТАНОВКА',.26,4.1,white,true)
  f.box(0,2.614,-.14,3.39,.087,.113,0xfff6df,LIGHT)
  const side=f.frame(2.471,1.445,-.035,-PI/2)
  side.box(0,0,0,1.64,2.42,.113,col,METAL)
  graph(side,0,0,.076,1.46,2.19,24+hash(f.x,f.z)%8)
  graph(side.frame(0,0,0,PI),0,0,.076,1.47,2.18,43)
  if(!level){
    bench(f.frame(-.37,.04,-.47),3.44)
    graph(f,1.778,1.54,-.794,1.042,1.261,43)
    bin(f.frame(-2.973,0,.43))
  }
  stopSign(f.frame(-3.41,0,.76,-PI/2),tram)
}
function crossing(f,type,level){
  f.cylinder(0,-.36,0,.064,3.51,steel,METAL,7)
  if(type===3){
    f.box(0,2.637,0,.394,1.13,.339,0x2e3437,METAL)
    const phase=Math.abs(Math.cos(f.a))>.707?1:0
    for(let j=0;j<3;j++){
      f.sphere(0,2.994-j*.348,.172,.128,.13,.05,[0xff331d,0xffb921,0x2bfa88][j],57+256*(j+phase*3),8,4)
      if(!level)f.box(0,3.136-j*.348,.23,.313,.036,.274,charcoal,METAL)
    }
  }else{
    f.box(0,2.669,0,.892,.892,.063,silver,METAL)
    graph(f,0,2.669,.043,.887,.887,40)
  }
}
function play(f,w,d,level){
  const r=rand(hash(f.x,f.z))
  const primary=pick([0xcf5848,0x318b98,0x476994,0xbd5032,0xcf6245],r)
  const second=pick([0xefbd45,0xdfae35,0x8ab553],r)
  const tower=f.frame(w>9?-w*.197:0,0,0)
  for(let a of [-1,1])for(let b of [-1,1])tower.cylinder(.77*a,-.36,.77*b,.074,3.53,primary,METAL,6)
  tower.box(0,1.52,0,1.83,.153,1.82,second,WOOD)
  tower.cylinder(0,3,0,1.48,.874,primary,METAL,4,.05)
  for(let t of [-1,1]){
    tower.box(0,1.972,t*.826,1.54,.58,.087,primary,WOOD)
    tower.beam([.72,1.55,t*.442],[3.19,.294,t*.442],.164,second,METAL,6)
  }
  tower.quad([.72,1.57,.42],[3.29,.21,.42],[3.29,.21,-.42],[.72,1.57,-.42],0xbac2c4,METAL)
  if(!level)for(let i=0;i<6;i++)tower.box(-1.85+i*.185,.17+i*.248,0,.38,.107,1.34,0xc07c47,WOOD)
  if(w>9){
    const swing=f.frame(w*.275,0,.03)
    for(let i of [-1,1])for(let s of [-1,1])swing.beam([i*1.71,-.26,s*1.11],[i*1.71,2.54,0],.076,primary,METAL,6)
    swing.box(0,2.48,0,3.87,.19,.19,second,METAL)
    for(let i of [-1,1]){
      swing.box(i*.776,.54,.08,.726,.121,.341,primary,METAL)
      for(let t of [-1,1])swing.beam([i*.776+t*.326,.57,.08],[i*.776+t*.326,2.44,0],.023,steel,METAL)
    }
  }
  if(d>11){
    for(let j of [-1,1])bench(f.frame(0,0,j*(d/2-.71),j>0?PI:0),1.96,!level)
    const p=f.frame(-w*.237,0,d*.286)
    p.cylinder(0,-.19,0,1.51,.51,wood,WOOD,8)
    p.cylinder(0,.314,0,1.35,.044,0xeaC583,STONE,8)
    p.cylinder(0,.23,0,.062,1.68,teal,METAL)
    p.cylinder(0,1.85,0,1.71,.76,primary,METAL,8,.074)
  }
}
function sports(f,w,d,level){
  const football=w>32
  for(let s of [-1,1]){
    const t=f.frame(s*w*.442,0,0,s*PI/2)
    if(football){
      for(let j of [-1,1]){
        t.box(2.923*j,1.125,0,.117,2.52,.118,white,METAL)
        t.beam([2.923*j,2.3,0],[2.923*j,-.1,-1.78],.051,white,METAL)
      }
      t.box(0,2.334,0,5.97,.13,.13,white,METAL)
      if(!level)for(let i=-2.86;i<=2.89;i+=.216)t.beam([i,2.31,0],[i,.04,-1.76],.01,silver,METAL,3)
    }else{
      t.cylinder(0,-.24,-.54,.083,3.91,teal,METAL)
      t.box(0,3.61,-.27,.11,.142,.59,teal,METAL)
      t.box(0,3.38,0,1.84,1.012,.081,white,METAL)
      t.face(0,3.237,.063,.728,.539,red)
      t.face(0,3.237,.075,.649,.45,white)
      t.lathe(0,2.97,.315,[[0,.27],[.053,.27]],0xf13c22,METAL,12)
    }
  }
  if(d>10){
    for(let s of [-1,1]){
      f.box(0,.436,s*d*.5,w,.076,.073,teal,METAL)
      f.box(0,1.485,s*d*.5,w,.053,.053,teal,METAL)
      for(let x=-w/2;x<w/2;x+=3)f.box(x,.72,s*d*.5,.064,1.74,.072,teal,METAL)
    }
  }
}
function orient(p){
  let a=0,l=0
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const dx=p[i]-p[j],dz=p[i+1]-p[j+1],d=dx*dx+dz*dz
    if(d>l){a=Math.atan2(dz,dx);l=d}
  }
  const S=Math.sin(a),C=Math.cos(a)
  let n=1e7,o=1e7,q=-1e7,b=-1e7
  for(let i=0;i<p.length;i+=2){
    const u=p[i]*C+p[i+1]*S,v=p[i+1]*C-p[i]*S
    n=Math.min(n,u);q=Math.max(q,u);o=Math.min(o,v);b=Math.max(b,v)
  }
  const x=C*(n+q)/2-S*(o+b)/2,z=S*(n+q)/2+C*(o+b)/2
  const w=q-n,d=b-o
  return {x,z,a:d>w?a+PI/2:a,w:Math.max(w,d),d:Math.min(w,d)}
}
import {deckPoint,deckY,span} from './kommunalny'
import {deckLights} from './krasavinsky'
import {eastCampus} from './campus-plan'
import {campusCourt} from './campus'
import {quayPoint,quayTile,artTile} from './river-port-plan'
import {stadiumSport,stadiumTile} from './stadium-plan'
export function town(c,g,local,level,index){
  const plans=[],spots=[],pools=[],flowers=[],active=[]
  const full=level===0
  const {parked,bays,lot,curb}=parking(c,index,local,g,full,active)
  shoppingLots(c,lot,plans)
  function glow(x,z,r,h,t=0){
    pools.push([x,z,r,t])
    if(h)spots.push([x,ground(x,z)+h,z,t])
  }
  deckLights(c,spots)
  if(c.x>=-1024&&c.x<0&&c.z>=-3072&&c.z<=-2048){
    for(let u=12;u<span;u+=span/23)for(const t of [-5.69,5.69]){
      const [x,z]=deckPoint(u,t)
      if(x>=c.x&&x<c.x+512&&z>=c.z&&z<c.z+512)spots.push([x,deckY(u)+11.76,z,0])
    }
  }
  if(c.x===-16384&&c.z===0)for(const s of [-1,1])for(const i of [20.38,55.67])glow(...bankPoint(s*i,-.237),15,7.45,1)
  if(quayTile(c))for(let i=-2;i<=2;i++)glow(...quayPoint(5*i,1.8),6.7,0,1)
  if(artTile(c)){
    glow(225.6,-1944,8,0,1);glow(227,-1925,9.3,3.62)
  }
  if(eastCampus(c)&&level<2)campusCourt(g,level,bench,glow)
  if(northTile(c))northWalk(c,g,level,bench,glow)
  const square=nevskyTile(c)
  if(square)nevskySquare(c,g,level,glow,bench,bin,play,active,flowers)
  for(const [k,h,p,holes] of c.s){
    if(![2,4,5,8,13].includes(k)||civicArea(...center(p)))continue
    const {x,z,a,w,d}=orient(p)
    if(square&&(k===13||k===4||k===5)&&Math.hypot(x-basin[0],z-basin[1])<47)continue
    if(!inArea(p,holes,x,z)&&k!==2)continue
    const r=rand(hash(x,z))
    const t=g.frame(x,ground(x,z),z,a)
    if(k===2){
      lot(p,holes,{x,z,a,w,d},r,plans)
      if(full&&w>13){
        const sign=t.frame(w/2,0,d/2)
        sign.cylinder(0,-.49,0,.041,3.51,steel,METAL,6)
        graph(sign,0,2.646,0,.693,.693,41)
      }
    }else if(k===4||k===5){
      if(w<5||d<4||w>156||d>118)continue
      const pitch=k===4&&w>13&&d>6.5
      if(pitch&&stadiumTile(c)&&stadiumSport(x,z)){
        active.push([1,x,z,a,w,d]);continue
      }
      if(pitch)sports(t,w,d,level)
      else play(t,w,d,level)
      plans.push([pitch?1:2,x,z,a,w,d])
      active.push([pitch?1:2,x,z,a,w,d])
    }else if(k===8&&w<54&&d<40){
      flowers.push([x,z,a,w,d])
    }else if(k===13){
      const radius=Math.min(17,Math.max(w,d)/2)
      if(radius<1.01)continue
      active.push([3,x,z,a,w,d])
      glow(x,z,radius+5,0,2)
      for(let i=0;i<p.length;i+=2){
        const j=(i+2)%p.length
        g.beam([p[i],ground(p[i],p[i+1])+.29,p[i+1]],[p[j],ground(p[j],p[j+1])+.29,p[j+1]],.25,0xab9e8c,STONE,5)
      }
    }
  }
  const shelterSites=[]
  for(const [k,x,z,name,h] of c.n){
    const y=ground(x,z),r=rand(hash(x,z))
    if(k===1){glow(x,z,9.3,4.5);continue}
    if(k===5||k===13){
      if(!full&&k===13)continue
      const path=index?.closest(x,z,10,w=>w[0]===5||w[0]===14)
      const a=path?Math.atan2(z-path.z,x-path.x)+PI*.5:0
      if(k===13)bin(g.frame(x,y,z,a))
      else bench(g.frame(x,y,z,a),1.93,full)
    }else if(k===4){
      const site=placement(index,x,z,shelterSites)
      if(!site)continue
      const {x:u,z:v,a,tram,roof}=site
      shelterSites.push([u,v])
      if(tram&&!site.kerb)apron(g,site,index,level)
      const f=g.frame(u,ground(u,v)+(tram&&!site.kerb?.093:0),v,a)
      if(roof){
        shelter(f,name,level,tram)
        glow(u,v,8,2.62,1)
      }else stopSign(f.frame(0,0,0,-PI/2),tram)
      active.push([4,u,v,a,4,2,tram,roof])
    }else if(k===2||k===3){
      const near=index.closest(x,z,13,w=>w[0]<=3||w[0]===8)
      if(!near)continue
      const {w,a}=near
      const raised=w.rise&&roadY(w,x,z)>ground(x,z)+.45
      if(raised&&k===2){
        const n=Math.max(3,Math.floor(w[1]/.94)),step=(w[1]-.12)/n
        const pos=(d,t)=>{
          const [u,v]=position(near.x,near.z,a,d,t)
          return [u,roadY(w,u,v)+.059,v]
        }
        for(let i=0;i<n;i++){
          const t=step*(i+.5-n/2)
          g.quad(pos(-1.6,t-step*.25),pos(1.6,t-step*.25),pos(1.6,t+step*.25),pos(-1.6,t+step*.25),white,WHITE,[0,1,0])
        }
      }
      if(near.w[0]!==8&&near.w[5]<0){
        for(let s of (w[2]&1?[1]:[1,-1])){
          const [px,pz]=position(near.x,near.z,a,-s*(k===3?3.5:2.29),s*(w[1]*.5+(raised?.29:.674)))
          if(index.overlaps(px,pz,.11,w))continue
          crossing(g.frame(px,roadY(w,px,pz),pz,a+s*PI*.5),k,level)
        }
      }
    }else if(k===11&&full)g.cylinder(x,y-.17,z,.078,.886,0x374349,METAL,7)
    else if(k===14){active.push([3,x,z,0,5,5]);glow(x,z,9,0,2)}
    else if(k===15)g.cylinder(x,y-.13,z,.047,6.78,silver,METAL,6)
    else if(k===9&&![Math.hypot(x+2289.8,z+979.6),Math.hypot(x-575,z+1085),Math.hypot(x-435,z+1160),Math.hypot(x-1221,z+2354),Math.hypot(x-225.6,z+1943),Math.hypot(x+16514,z-345),Math.hypot(x+16536.9,z-331.7)].some(d=>d<5)){
      const t=g.frame(x,y,z,nearbyYaw(index,x,z))
      if(name&&/войн|павш|погиб|слав|памят/i.test(name)){
        t.box(0,.256,0,3.5,.76,2.6,0x8d8177,STONE)
        t.box(0,1.916,0,1.42,2.73,.955,0x4f4c48,STONE)
        if(full)print(t,0,2.46,.492,'ПОМНИМ',.226,1.13,0xd7af69)
      }else if(name&&r()<.36){
        t.cylinder(0,-.098,0,.73,1.33,0x8f8478,STONE,8,.525)
        t.lathe(0,1.2,0,[[0,.42],[.76,.26],[1.04,.385],[1.34,.076]],0x6e5a46,METAL,10)
        t.sphere(0,2.623,0,.191,.238,.198,0x705743,METAL)
      }
    }
  }
  for(const w of c.w){
    const [k,width,flags,name,p]=w
    if(flags&6)continue
    if(k===17){pairedLights(w,(x,z)=>glow(x,z,23.5,11.9));continue}
    if(divided(name,p)||neighborhood(w))continue
    if(k<4){
      const len=length(p)
      for(let d=15;d<len;d+=k===1?38:k===2?43:57){
        const [x,z,a]=along(p,d,-width*.5+(k===1&&name?.8:1.21))
        if(w.rise&&roadY(w,x,z)>ground(x,z)+.6)continue
        glow(x,z,k<3?21.4:16.5,8.36,k===1?0:1)
        if(k===3&&!lasva(w)){
          const [u,v]=along(p,d,-width*.5-.7)
          if(freePole(index,u,v,w))lamp(g,u,ground(u,v),v,a)
        }
      }
    }
    if(k<=4&&!w.rise)curb(w)
    if(k===14||k===5&&width>=3){
      const n=length(p)
      for(let d=8;d<n;d+=26){
        const [x,z,a]=along(p,d,-width*.5-.51)
        if(!freePole(index,x,z)||riverLamp(x,z)||nearBank(x,z)&&Math.abs(bankUV(x,z)[0])<101)continue
        lamp(g,x,ground(x,z),z,a,false);glow(x,z,10,4.41)
        if(full&&hash(x,z)%4===0)bench(g.frame(x,ground(x,z),z,a).frame(2.56,0,0))
      }
    }
  }
  // Fill missing asphalt drives to apartment entrances when the nearest service road is clear.
  for(const b of c.b){
    if(stationBuilding(b[0])||[624088021,46462393,144385848,93418036,93417884,93418032,93418034].includes(b[0]))continue
    const t=buildingData(b)
    if(![2,3,4,6,7,9,12,14].includes(t.k)||t.w<15)continue
    const {x,z,a,w,d,id}=t
    const r=rand(hash(id,504))
    for(let s of [-1,1]){
      const n=Math.max(1,Math.round(w/23))
      for(let i=0;i<n;i++){
        const u=((i+.5)/n-.5)*w
        const [px,pz]=position(x,z,a,u,(d/2+1.44)*s)
        if(index.house(px,pz,.684,b)||index.water(px,pz))continue
        glow(px,pz,t.k===9||t.k===7?14:8,0,t.k===9?1:0)
        if(t.k===9)continue
        const road=index.closest(px,pz,24,v=>v[0]<5)
        if(!road||road.d<3)continue
        if(index.house((px+road.x)/2,(pz+road.z)/2,.7))continue
        const angle=Math.atan2(road.z-pz,road.x-px)
        if(Math.cos(angle-(a+s*PI*.5))<.48)continue
        plans.push([3,px,pz,angle,road.d,1.88])
        if(full&&road.d>7&&t.n>1){
          const aa=position(px,pz,angle,3.14,2.43)
          if(!index.house(...aa,1.3)&&!index.overlaps(...aa,1.3))bench(g.frame(...withY(aa),angle+PI))
          if(r()<.35){
            const q=position(px,pz,angle,3.8,-2.471)
            if(!index.house(...q,1.4)&&!index.overlaps(...q,1.25))flowers.push([...q,angle,3.62,1.58])
          }
        }
      }
    }
  }
  index.bays=bays
  return {parked,bays,plans,pools,flowers,spots,active}
}
function withY([x,z]){return [x,ground(x,z),z]}
function nearbyYaw(index,x,z){
  const w=index.closest(x,z,20,v=>v[0]<=5||v[0]===14)
  return w?Math.atan2(z-w.z,x-w.x)+PI/2:0
}
