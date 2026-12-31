import {axis,deckPoint,deckY,station,supports,span} from './kommunalny'
import {STONE,METAL,DECK,WALKWAY,STRIPE,LIGHT,UP} from './mesh'
import {ground} from './geo'

const post=0x353d43,steel=0xa8acac,concrete=0xbbb7ad,pale=0xe2e0d3
const section=(g,s)=>{const [x,z]=deckPoint(s);return g.frame(x,deckY(s),z,axis)}
function depth(s){
  let h=1.84
  for(let i=4;i<=9;i++){
    const r=Math.max(0,1-Math.abs(s-supports[i])/57)
    h=Math.max(h,2.04+4.73*r*r)
  }
  return h
}
function abutment(g,s,i,level){
  const [x,z]=deckPoint(s),height=deckY(s)
  const f=section(g,s),river=i>=4&&i<=9
  const base=Math.max(-2.7,ground(x,z)-2.1)-height
  const top=-depth(s)-.26,w=river?4.89:3.15
  if(base>=top)return
  f.box(0,(base+top)*.5,0,w,top-base,river?13.4:12.9,0x9c9a90,STONE)
  for(const t of [-1,1]){
    const dz=t*(river?6.7:6.45)
    f.cylinder(0,base,dz,w/2,top-base,0x9c9a90,STONE,level===0?12:8,w*.47)
    if(!level){
      for(let y=top-2.66;y>base;y-=2.71)f.box(t*w*.5,y,0,.042,.081,13,0x777571,STONE)
      for(const a of [-6,-2.2,2.2,6])f.box(t*w*.29,top+.16,a,1.27,.37,1.39,0x4c4b48,METAL)
    }
  }
  f.box(0,top-.56,0,w+.54,1.13,16.65,0xc6c0b3,STONE)
  if(base+height<1.67){
    f.box(0,1.02-height,0,w+.97,4.3,13.61,0x656660,STONE)
    for(const t of [-1,1])f.cylinder(0,-1.13-height,t*6.8,w*.5+.52,4.3,0x656660,STONE,10,w*.5+.46)
  }
}
function swan(f,dir){
  const p=f.frame(0,0,8.27*dir)
  p.cylinder(0,.09,0,.165,10.36,0xc7c4b9,METAL,8,.074)
  p.cylinder(0,0,0,.226,.91,0x85888a,METAL,8,.177)
  let q=[0,10.4,0]
  for(const [z,y] of [[.06,10.76],[.22,11.05],[.5,11.28],[1,11.45],[2.26,11.8]]){
    const end=[0,y,-dir*z]
    p.beam(q,end,.067,steel,METAL,6)
    q=end
  }
  p.box(0,11.84,-dir*2.58,.39,.15,.988,0x858a8c,METAL)
  p.box(0,11.761,-dir*2.58,.31,.061,.89,0xffe6b9,LIGHT)
}
// Shared stationing keeps the expansion joints, dashes, lamps and railings
// in phase across tile boundaries. The two OSM paths sit on this same deck.
export function kamaDeck(g,p,level){
  const start=Math.max(0,station(p[0],p[1])),end=Math.min(span,station(p.at(-2),p.at(-1)))
  const count=Math.ceil((end-start)/(level<2?4.1:10))
  let last=section(g,start),h=depth(start)
  for(let i=1;i<=count;i++){
    const d=start+(end-start)*i/count,f=section(g,d),z=depth(d)
    const strip=(x,y,X,Y,c,m,n)=>g.quad(last.point(0,y,x),f.point(0,y,x),f.point(0,Y,X),last.point(0,Y,X),c,m,n,m===STRIPE?[(d-(end-start)/count-12)*23/span,Math.abs(x)-5.69,(d-12)*23/span,Math.abs(X)-5.69]:null)
    const lit=(x,X,y,c,m)=>g.quad(last.point(0,y,x),f.point(0,y,x),f.point(0,y,X),last.point(0,y,X),c,m,UP,
      [(d-(end-start)/count-12)*23/span,Math.abs(x)-5.69,(d-12)*23/span,Math.abs(X)-5.69])
    strip(-10.58,-.55,10.58,-.55,0xb6b3aa,STONE,[0,-1,0])
    for(const t of [-1,1]){
      const pad=(x,y,X,Y,c,m=STONE,n)=>strip(x*t,y,X*t,Y,c,m,n)
      lit(0,7.76*t,0,0x696966,DECK)
      lit(7.54*t,10.58*t,.213,0xa6a29a,WALKWAY)
      pad(7.54,-.57,7.54,.213,concrete)
      pad(10.58,-.568,10.58,.23,pale)
      pad(10.58,-.48,10.65,-.29,0x85847d)
      pad(10.48,.19,10.63,.27,pale)
      for(const v of [.39,4.1,8.84]){
        g.quad(last.point(0,-.54,t*v),f.point(0,-.54,t*v),f.point(0,-z,t*v),last.point(0,-h,t*v),v>8?concrete:0x85837e,STONE)
      }
      g.quad(last.point(0,-h,0),f.point(0,-z,0),f.point(0,-z,t*8.84),last.point(0,-h,t*8.84),0x7c7b77,STONE,[0,-1,0])
      if(level<2){
        pad(.076,.028,.213,.028,pale,STRIPE,UP)
        pad(7.26,.027,7.39,.027,0xd4b765,STRIPE,UP)
        // W-beam next to traffic and a separate black parapet on the river.
        for(const [a,b,c,e] of [[7.84,.46,7.72,.538],[7.72,.538,7.82,.667],[7.82,.667,7.72,.76],[7.72,.76,7.82,.836]]){
          pad(a,b,c,e,steel,METAL)
        }
        for(const [y,r] of [[.42,.047],[1.21,.032],[1.402,.058]]){
          g.beam(last.point(0,y,10.455*t),f.point(0,y,10.455*t),r,post,METAL,4)
        }
        if(!level)g.beam(last.point(0,1.076,7.919*t),f.point(0,1.076,7.919*t),.067,post,METAL,6)
      }
    }
    h=z;last=f
  }
  for(let i=1;i<supports.length-1;i++){
    const s=supports[i]
    if(s<start||s>=end)continue
    abutment(g,s,i,level)
    if(level<2)section(g,s).plane(0,.033,0,.106,15.31,0x414044,METAL)
  }
  if(level>=2)return
  const every=(pitch,phase,fn)=>{
    for(let i=Math.ceil((start-phase)/pitch);i*pitch+phase<end;i++)fn(section(g,i*pitch+phase),i)
  }
  every(10,5,(f,i)=>{
    const u=10*i+5,a=section(g,u-1.675),b=section(g,u+1.675)
    for(const t of [-3.68,3.68]){
      g.quad(a.point(0,.029,t-.071),b.point(0,.029,t-.071),b.point(0,.029,t+.071),a.point(0,.029,t+.071),
        0xeee8d9,STRIPE,UP,[(u-13.675)*23/span,-2,(u-10.325)*23/span,-2])
    }
  })
  every(span/23,12,f=>{for(let t of [-1,1])swan(f,t)})
  every(2.48,0,(f,i)=>{
    for(const t of [-1,1]){
      f.box(0,.605,t*7.929,.117,.946,.115,post,METAL)
      f.box(0,.791,t*10.467,.102,1.305,.089,post,METAL)
      if(i%5===0)f.box(0,.773,t*7.691,.069,.133,.029,t<0?0xffeee3:0xff6551,LIGHT)
      if(level)continue
      // Three narrow rectangular loops in each bay.
      for(let j=0;j<4;j++){
        const a=.31+j*.62
        for(const v of [-.135,.135])f.box(a+v,.755,t*10.46,.034,.749,.042,post,METAL)
        f.box(a,1.125,t*10.46,.302,.039,.042,post,METAL)
        f.box(a,1.168,t*10.46,.031,.108,.042,post,METAL)
      }
    }
  })
}
