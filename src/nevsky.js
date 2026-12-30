import {ground,TAU,rand} from './geo'
import {STONE,METAL,BRICK,WOOD,GLASS,ROOF,LIGHT,tint} from './mesh'
import {windowBay} from './kurya'
import {print} from './paint'
import {each} from './architecture'

const white=0xecebe4,iron=0x313841,glass=0x394754,concrete=0x9a9792,ochre=0xd4b790
// The classroom block has projecting end bays on the side facing the fountain.
// Coordinates follow the eight corners of the mapped outline.
export function faculty(g,b,d,level){
  const [u,y,a]=facultyDoor,f=g.frame(u,d.base,y,a)
  const r=rand(d.id)
  for(const [x,w,front] of [[-36.75,13.3,8.2],[0,60.2,0],[36.45,12.7,7.5]]){
    const z=(front-18.85)/2,l=front+18.85
    f.box(x,8.31,z,w,18.33,l,ochre,BRICK)
    f.box(x,-.39,z,w+.11,1.91,l+.12,0x6d6761,STONE)
    f.box(x,17.55,z,w+.62,.21,l+.65,white,STONE)
    f.box(x,17.68,z,w+.78,.11,l+.78,0x626366,ROOF)
    if(level<2)each(Math.round(w/12),w-8,u=>f.box(x+u,17.93,z-2.4,2.46,.59,1.7,concrete,STONE))
  }
  function bays(u,w,n,isFront=false){
    for(let i=0;i<4;i++)each(n,w-3.86,(x,j)=>{
      if(isFront&&!i&&Math.abs(x)<6.5)return
      const y=2.08+i*3.56
      windowBay(u,x,y,2.38,2.01,level,3,r()<.19)
      if(level===0){
        if(!i)each(13,2.38,t=>u.box(x+t,y,.197,.022,2.08,.024,iron,METAL))
        if(i&&r()<.16){
          const a=u.frame(x+.57,y-1.39,.22)
          a.box(0,0,0,.82,.48,.38,white,METAL)
          a.face(-.125,0,.206,.382,.368,0x676966,METAL)
          for(let k=-3;k<=3;k++)a.face(-.125,k*.051,.211,.365,.016,white)
        }
      }
      if(i===3&&j%3===1){
        u.box(x,16.197,.054,1.36,.69,.19,0x866e55,BRICK)
        u.face(x,16.19,.156,1.215,.58,0x312c2b)
      }
    })
    u.box(0,14.944,.102,w,.235,.312,0xd6cfc0,STONE)
    if(level===0){
      each(Math.ceil(w/2.16)+1,w,x=>u.box(x,18.07,.04,.043,.86,.06,iron,METAL))
      for(const h of [17.99,18.47])u.box(0,h,.04,w,.05,.05,iron,METAL)
    }
  }
  bays(f,60.2,16,true)
  bays(f.frame(-.35,0,-18.85,Math.PI),86.1,23)
  for(const [s,w,v] of [[-1,13.3,8.2],[1,12.7,7.5]]){
    bays(f.frame(s*(30.1+w/2),0,v),w,3)
    bays(f.frame(s*(30.1+w),0,(v-18.85)/2,-s*Math.PI/2),v+18.85,7)
    bays(f.frame(s*30.1,0,v*.5,s*Math.PI/2),v,2)
    f.box(s*30.46,8.62,v+.13,.186,17.27,.21,0x848382,METAL)
  }
  f.box(0,1.769,.15,12.94,4.38,.401,white,STONE)
  f.box(0,3.992,1.523,13.83,.391,3.72,0xebe7e0,STONE)
  f.box(0,4.205,1.574,13.94,.098,3.826,iron,METAL)
  for(const s of [-1,1]){
    f.box(5.897*s,1.63,2.941,.589,4.4,.6,white,STONE)
    f.box(1.177*s,1.74,.425,2.31,2.98,.18,0x663f2b,WOOD)
    windowBay(f.frame(s*4.77,0,.391),0,2.05,2.2,1.961,level)
    for(const u of [-1,1]){
      const x=1.177*s+.555*u
      f.face(x,2.067,.522,.877,1.74,glass,GLASS)
      f.box(x-u*.39,1.388,.58,.039,.56,.09,concrete,METAL)
    }
    if(level<2)f.box(2.6*s,3.791,2.2,.943,.05,.265,white,LIGHT)
  }
  f.box(-3.001,2.076,.377,1.042,.797,.102,0x223d64,METAL)
  print(f,-3.001,2.187,.439,'ПНИПУ',.18,.89,white)
  print(f,-3.001,1.93,.439,'АКФ',.128,.78,white)
  for(let j=0;j<2;j++)f.box(0,-.216-j*.153,1.728+.176*j,11.44+j*.66,1,3.426+.35*j,concrete,STONE)
  if(level===0){
    f.cylinder(-9,17.67,-5,.042,6.4,iron,METAL,5)
    f.box(-9,23.13,-5,1.95,.063,.062,iron,METAL)
    each(8,1.74,x=>f.box(-9+x,23.13,-5,.045,.045,.8-x*.2,iron,METAL))
  }
}

import {azimuth,basin,squarePoint,radius,seating,facultyDoor} from './nevsky-plan'

export const waterline=()=>ground(...basin)+.607
const jet=78
// Fan of individually tapered feathers behind the cast-metal grouse.
function grouse(f){
  const black=0x252830,blue=0x313c46
  for(const s of [-1,1]){
    f.beam([-.14,.22,s*.16],[.06,.58,s*.16],.058,black,METAL)
    f.beam([-.14,.23,s*.16],[.23,.18,s*.17],.046,black,METAL)
    f.beam([.22,.71,s*.214],[-.59,.19,s*.364],.229,blue,METAL,8,.067)
    for(let i=0;i<5;i++)f.beam([-.12,.568,s*(.306+i*.027)],[-.74+i*.071,.219-i*.032,s*(.365+i*.02)],.057,black,METAL,5,.023)
  }
  f.sphere(0,.692,0,.489,.394,.345,black,METAL,13,8)
  f.beam([.126,.61,0],[.4,1.206,0],.321,blue,METAL,11,.18)
  f.sphere(.391,1.218,0,.199,.183,.208,black,METAL)
  f.beam([.449,1.301,0],[.509,1.56,0],.086,0x7a6d56,METAL,7,.025)
  for(const s of [-1,1]){
    f.sphere(.404,1.274,s*.181,.081,.037,.042,0x962e1e,METAL)
    f.sphere(.43,1.245,s*.194,.034,.029,.026,0x141417,METAL)
  }
  for(let j=-6;j<=6;j++){
    const a=j*.211
    const p=[-.297,.721,0],q=[-.92,.864+.464*Math.cos(a),.741*Math.sin(a)]
    f.beam(p,q,.043,j%2?black:blue,METAL,6,.119)
    f.sphere(...q,.098,.118,.115,j%2?black:blue,METAL,6,4)
  }
  f.beam([.509,1.56,0],[.545,2.84,0],.039,0xc2e5ea,jet+256,6,.063)
  for(let j=0;j<5;j++){
    const a=j*TAU/5
    f.beam([.533,2.41,0],[.58+.15*Math.cos(a),2.89+.13*Math.sin(j*9),.173*Math.sin(a)],.024,0xeafaff,jet+256,4,.013)
  }
}
// Each layer has a different rock count and offset so there are no radial seams.
function stone(f,x,y,z,w,h,r){
  const c=tint(0x66574c,.78+r()*.52),n=6
  const ring=[],cap=[]
  for(let k=0;k<n;k++){
    const a=k*TAU/n+.18*r(),q=w*(.86+r()*.26)
    ring.push([x+Math.cos(a)*q,y+.16*h*r(),z+Math.sin(a)*q])
    cap.push([x+Math.cos(a+.12)*q*.72,y+h*(.62+.27*r()),z+Math.sin(a+.12)*q*.72])
  }
  for(let k=0;k<n;k++){
    const j=(k+1)%n
    f.quad(ring[k],cap[k],cap[j],ring[j],c,STONE)
    f.tri(cap[k],[x,y+h,z],cap[j],c,STONE)
  }
}
function teterev(f,level){
  const brick=0xc45143,r=rand(144385850)
  f.lathe(0,0,0,[[-.6,6.88],[.81,6.88],[.81,6.46],[.26,6.46]],brick,BRICK,72)
  f.lathe(0,0,0,[[.792,6.96],[.92,6.96],[.92,6.36],[.738,6.36]],0xda9476,STONE,72)
  if(!level)for(let j=0;j<120;j++){
    const a=j*TAU/120,u=f.frame(0,0,0,a)
    u.box(0,.931,6.665,.333,.033,.608,tint(0xb76c52,.83+r()*.26),STONE)
    if(j%20<12)u.box(0,.783+r()*.054,6.909,.203+r()*.157,.135+r()*.083,.158,tint(0xb79a7a,.78+r()*.36),STONE,.43-r()*.86)
  }
  f.cylinder(0,.49,0,2.218,1.584,0x594941,STONE,13,.627)
  for(const [i,num,rad,sz] of [[0,22,1.657,.468],[1,19,1.24,.432],[2,13,.797,.417],[3,8,.349,.426]]){
    for(let j=0;j<num;j++){
      const a=j*TAU/num+i*.45
      stone(f,Math.cos(a)*rad,.396+i*.421,Math.sin(a)*rad,sz,.705+r()*.194,r)
    }
  }
  grouse(f.frame(0,2.29,0,-.093))
  for(let j=0;j<(level?8:18);j++){
    const u=f.frame(0,0,0,j*TAU/(level?8:18)),m=level?6:12
    const span=3.624+r()*.436,h=3.68+r()*.928
    let p=[0,1.58,1.243]
    for(let k=1;k<=m;k++){
      const t=k/m,q=[0,1.58-t*.991+h*t*(1-t),1.243+span*t]
      u.beam(p,q,.026,0xc6e7f0,jet+256*(k<=m*.375?1:2),4,.027)
      p=q
    }
    if(!level)for(let k=0;k<4;k++)u.sphere(r()*.44-.22,.634,1.139+span+r()*.2,.098,.06,.124,0xd5f6ff,jet,5,3)
  }
}

export function squarePaint(ctx,occ,level){
  const tile='#00f902',edging='#916e01',track='#8c00ff',slate='#fc00ff'
  const ring=(c,r,w,color)=>{
    c.beginPath();c.arc(0,0,r,0,TAU)
    if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  for(const c of [ctx,occ]){
    c.save();c.translate(...basin);c.rotate(azimuth)
    const mask=c===occ
    c.fillStyle=mask?'white':tile
    c.fillRect(-4.74,-76.81,4.12,57.34)
    c.fillRect(-10.3,-76.77,15.73,7.72)
    c.fillRect(-55,-19,110.2,36.55)
    c.fillRect(-4.6,16,7.92,29.52)
    ring(c,mask?26:24.2,0,mask?'white':tile)
    if(mask){
      c.fillRect(-57,-21,114.4,41.72)
      c.restore();continue
    }
    if(level<2){
      for(const r of [7.85,10.5,16.33,21.91,23.7])ring(c,r,r===16.33?.72:.391,edging)
      for(let i=0;i<12;i++){
        c.rotate(TAU/12)
        c.fillStyle=edging;c.fillRect(-.175,10.46,.35,13.22)
      }
      for(const s of [-1,1])for(const h of [-1,1]){
        c.fillStyle=edging;c.fillRect(s>0?18:-54,h*15.97,36,.46)
      }
    }
    // The edges of the two play surfaces wrap the circular plaza.
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      c.beginPath();c.moveTo(21,-14.19);c.lineTo(52,-14.19);c.lineTo(52,13.99);c.lineTo(21,13.99)
      c.quadraticCurveTo(31.51,-.3,21,-14.19)
      c.closePath();c.clip();c.fillStyle=s<0?track:slate;c.fillRect(20,-15,34,31)
      c.fillStyle=s<0?slate:track;c.fillRect(20,-1.77,33,3.48)
      c.translate(39,-7.5);ring(c,5.4,0,s<0?'#4600ff':track)
      c.translate(-2,14.88);ring(c,5.54,0,s<0?slate:track)
      c.restore()
    }
    c.restore()
  }
}
const anchored=(g,x,z,a=0)=>{
  const [u,v]=squarePoint(x,z)
  return g.frame(u,ground(u,v),v,azimuth+a)
}
function seatingBay(f,level,bench,bin){
  const length=10.11
  for(const s of [-1,1]){
    bench(f.frame(s*2.346,0,0),4.43,!level)
    bin(f.frame(s*5.419,0,.32))
    const post=f.frame(s*4.87,0,0)
    for(let j=0;j<=4;j++)post.box(0,1.16,j*.554-1.108,.113,3.31,.108,iron,METAL)
    post.box(0,2.825,0,.18,.149,2.385,iron,METAL)
  }
  for(const z of [-1.095,1.095])f.box(0,2.847,z,length,.173,.15,iron,METAL)
  each(level?17:35,length,x=>f.box(x,2.991,0,level?.278:.123,.204,2.815,0x50423c,WOOD))
  if(!level)each(20,length-.33,x=>f.box(x,1.582,-1.094,.077,2.476,.084,iron,METAL))
}
function lightTree(f,level){
  f.cylinder(0,-.23,0,.111,6.46,concrete,METAL,8,.078)
  f.cylinder(0,-.15,0,.168,.924,iron,METAL,8,.127)
  for(let j=-1;j<=1;j++){
    const h=j===0?6.73:6.09
    f.beam([0,5.33,0],[j*.781,h,0],.045,iron,METAL)
    f.sphere(j*.781,h+.19,0,.263,.275,.263,white,LIGHT,9,6)
    f.cylinder(j*.781,h+.27,0,.288,.257,0x657384,METAL,10,.052)
  }
  if(!level)for(let i=0;i<5;i++){
    const b=f.frame(0,3.943,0,i*Math.PI/5)
    for(let j=0;j<12;j++){
      const p=k=>[.659*Math.cos(k*TAU/12),.896*Math.sin(k*TAU/12),0]
      b.beam(p(j),p(j+1),.011,white,LIGHT,3)
    }
  }
}
function workout(g,level){
  for(const [x,z,angle] of [[36,-7,.06],[44,7,1.57],[32,7,3.14],[46,-6,1.57]]){
    const f=anchored(g,x,z,angle)
    for(const u of [-2.24,0,2.24]){
      for(const s of [-1,1]){
        f.cylinder(u,-.38,s*.88,.069,2.99,iron,METAL,7)
        f.cylinder(u,2.343,s*.88,.083,.2,0xe68b28,METAL,7)
      }
      f.box(u,2.444,0,.073,.069,1.91,0xe68b28,METAL)
    }
    for(const s of [-1,1])f.box(0,2.436,s*.88,4.59,.087,.094,iron,METAL)
    each(6,1.84,t=>f.box(t-1.113,2.419,0,.058,.049,1.821,0xde8039,METAL))
    each(7,1.998,t=>f.box(2.238,1.22+t,0,.049,.051,1.76,0xde8039,METAL))
  }
}
function rail(g,p,level){
  const points=Math.ceil(Math.hypot(p[2]-p[0],p[3]-p[1])/2.71),a=Math.atan2(p[3]-p[1],p[2]-p[0])
  let prev
  for(let i=0;i<=points;i++){
    const x=p[0]+(p[2]-p[0])*i/points,z=p[1]+(p[3]-p[1])*i/points
    const f=g.frame(x,ground(x,z),z,a)
    f.box(0,.61,0,.106,1.734,.106,white,METAL)
    if(prev){
      for(const h of [.29,1.31])g.beam(prev.point(0,h,0),f.point(0,h,0),.04,white,METAL,4)
      if(!level)for(let j=1;j<=10;j++){
        const t=j/11
        g.box(x+(prev.x-x)*t,f.y+(prev.y-f.y)*t+.879,z+(prev.z-z)*t,.035,1.314,.037,white,METAL,a)
      }
    }
    prev=f
  }
}
export function nevskySquare(c,g,level,glow,bench,bin,play,active,flowers){
  const [x,z]=basin
  teterev(g.frame(x,ground(x,z),z,azimuth),level)
  glow(x,z,14,0,2)
  for(const a of seating)seatingBay(anchored(g,radius*Math.cos(a),radius*Math.sin(a),a+Math.PI*.5),level,bench,bin)
  for(let j=0;j<8;j++){
    const a=j*TAU/8+.034,f=anchored(g,22.32*Math.cos(a),22.32*Math.sin(a),a+Math.PI/2)
    lightTree(f,level)
    glow(f.x,f.z,11.4,6.12)
  }
  for(const w of c.w)if(w.faculty)rail(g,w[4],level)
  for(const s of [-1,1])for(const j of [0,1,2])flowers.push([...squarePoint(-2.61+s*(8+j*7),-43.47),azimuth,6.2,1.98])
  for(const v of [-7.41,7.62]){
    const f=anchored(g,-38.32,v,v>0?Math.PI:0)
    play(f,21,9,level)
    active.push([2,f.x,f.z,f.a,23,11])
  }
  workout(g,level)
  for(const u of [-38,38]){
    for(const v of [15.63,-16.18])bench(anchored(g,u,v,v>0?Math.PI:0),3.21,!level)
  }
}
