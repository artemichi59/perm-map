import {STONE,GLASS,WINDOW,METAL,ROOF,LIGHT,WOOD,GOLD,UP,tint} from './mesh'
import {ground,TAU,rand,hash,clamp} from './geo'
import {each,letters} from './architecture'

export const chalk=0xe1e1d9,cream=0xe9e6dc,charcoal=0x333d48,blue=0x475e73,brass=0xc4974c
export function flag(f,x,y,z,type=0,size=1){
  const h=5.3*size
  f.cylinder(x,y,z,.05*size,h,0xbcbcc1,METAL,6)
  f.sphere(x,y+h,z,.081,.081,.081,brass,GOLD,6,4)
  const pt=(u,v)=>[x+u*size,y+h+size*(v-1.84-.08*u+Math.sin(u*2.48)*.115),z+size*.25*Math.sin(u*3.3)]
  const panel=(u,v,U,V,c)=>f.quad(pt(u,v),pt(U,v),pt(U,V),pt(u,V),c)
  for(let i=0;i<9;i++){
    const a=i*.316,b=(i+1)*.316
    if(type===1){
      panel(a,.81,b,1.8,i===4?0x2b52a6:0xf5f5f3)
      panel(a,.62,b,.81,0x2453aa)
      panel(a,0,b,.62,i===4?0x2b52a6:0xd53b35)
    }else if(type===2)panel(a,0,b,1.8,0xbc1c2d)
    else for(let j=0;j<3;j++)panel(a,j*.6,b,(j+1)*.6,[0xd33438,0x24479e,0xf8f7f3][j])
  }
  if(type)f.box(x+1.4*size,y+h-1.02*size,z-.2*size,.39*size,.42*size,.031,type===2?chalk:brass)
}
export function arms(f,x,y,z,s=1,dark=false){
  const o=f.frame(x,y,z)
  const c=dark?0x33343a:0xa12932,gold=dark?0x8e8066:0xe0b455
  o.box(0,.13*s,0,2.02*s,2.06*s,.151,c,METAL)
  o.tri([-1.01*s,-.88*s,.063],[0,-1.44*s,.063],[1.01*s,-.88*s,.063],c,METAL)
  for(let j of [-1,1]){
    o.box(j*s,.13*s,.101,.068*s,2.13*s,.056,gold,METAL)
    o.beam([j*s,-.91*s,.101],[0,-1.46*s,.101],.037*s,gold,METAL)
  }
  o.box(0,1.18*s,.081,2.09*s,.081*s,.085,gold,METAL)
  const white=dark?0xbcb6a6:0xe3e2d8
  o.sphere(.091*s,-.305*s,.15,.654*s,.343*s,.136,white,STONE,9,5)
  for(let j of [-1,1])for(let k of [-1,1])o.box((j*.406+k*.094)*s,-.69*s,.16,.156*s,.337*s,.111,white)
  o.sphere(-.546*s,-.216*s,.16,.287*s,.201*s,.15,white)
  o.sphere(-.594*s,-.018*s,.16,.086*s,.093*s,.071,white)
  o.box(.081*s,.153*s,.21,.839*s,.236*s,.235,gold,GOLD)
  o.box(0,.716*s,.216,.101*s,.664*s,.123,white)
  o.box(0,.787*s,.218,.484*s,.098*s,.127,white)
}
// Matte joints on large blocks of dressed stone.
export function joints(f,x,y,z,w,h,cols,rows,col=0xb9b7b1){
  for(let j=1;j<rows;j++)f.face(x,y+h*j/rows,z,w,.024,col)
  for(let j=1;j<cols;j++)f.face(x-w/2+w*j/cols,y+h*.5,z,.022,h,col)
}
export function steps(f,x,y,z,w,n=9,rise=.166,run=.391,rails=true){
  for(let i=0;i<n;i++){
    f.box(x,y-i*rise-1.512,z+(i+.5)*run,w,3,run+.008,i%2?0xb4b1a9:0xbab8b1,STONE)
    f.box(x,y-i*rise-.042,z+(i+1)*run,w,.047,.05,0xd2cfc7,METAL)
  }
  if(!rails)return
  const len=run*n
  for(const j of [-1,1]){
    const v=x+j*(w*.5-.35)
    for(let i=0;i<=n;i+=3)f.cylinder(v,y-rise*i-.05,z+run*i,.038,1.13,0x888a8e,METAL,6)
    for(let h of [.49,.96])f.beam([v,y+h,z],[v,y+h-n*rise,z+len],.049,0xb9bcbc,METAL,7)
  }
}
export function spruce(f,x,y,z,h,level=0){
  const r=rand(hash(x*100,z*100)),color=tint(0x45665c,.87+r()*.21)
  f.cylinder(x,y-.29,z,h*.014,h*.86,0x514437,WOOD,6,h*.003)
  // Several irregular sprays on different planes give the foliage parallax.
  const foliage=(x,y,z,w,h,k,c)=>{
    const g=f.g,pt=f.point(x,y,z),seed=r()
    g.reserve(4,6);g.indices(g.n)
    for(let j=0;j<4;j++)g.vertex(...pt,w,h,seed,j===1||j===2?1:0,j<2?0:1,c,32+k)
  }
  foliage(x,y,z,h*.61,h*1.04,3,color)
  if(!level)for(let i=0;i<14;i++){
    const a=i*2.399,t=i/14,R=h*.102*(1-t*.61)
    foliage(x+Math.cos(a)*R,y+.625*h*t,z+Math.sin(a)*R,h*(.315-.15*t),h*(.54-.33*t),3,tint(color,.75+.39*r()))
  }
}
export function slab(g,d,top,c,roof=0x74777a){
  const p=d.p,lo=d.lo-.65
  let z=0
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)z+=p[j]*p[i+1]-p[i]*p[j+1]
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const dx=p[i]-p[j],dz=p[i+1]-p[j+1],l=Math.hypot(dx,dz)
    if(l<.01)continue
    g.quad([p[j],lo,p[j+1]],[p[i],lo,p[i+1]],[p[i],top,p[i+1]],[p[j],top,p[j+1]],c,STONE,[Math.sign(z)*dz/l,0,-Math.sign(z)*dx/l])
    g.box((p[i]+p[j])*.5,top+.045,(p[i+1]+p[j+1])*.5,l+.15,.19,.165,tint(c,.91),METAL,Math.atan2(dz,dx))
  }
  g.polygon(p,d.holes,top,roof,ROOF)
}
export function panes(f,x,y,z,w,h,n,m,level=0,base=blue,frame=charcoal,bar=.092){
  f.face(x,y+h*.5,z,w,h,base,GLASS)
  if(level>=2)return
  const dx=w/n,dy=h/m
  for(let j=0;j<=n;j++){
    const u=x-w*.5+dx*j
    f.box(u,y+h*.5,z+.05,bar,h+.088,.131,frame,METAL)
    if(j===n)break
    for(let i=0;i<m;i++){
      const seed=hash(79*j+4,i+935)
      const c=tint(base,.75+.57*(seed%50)/50)
      f.face(u+dx/2,y+(i+.5)*dy,z+.018,dx-.032,dy-.027,c,seed%23===2?WINDOW:GLASS)
      if(!level&&seed%6===0)f.face(u+dx/2,y+(i+.86)*dy,z+.031,dx-.12,.24*dy,0x8995a1,GLASS)
    }
  }
  for(let j=0;j<=m;j++)f.box(x,y+h*j/m,z+.07,w,.079,.115,frame,METAL)
}
export function frames(f,x,y,z,w,h,level=0,c=cream,glass=blue){
  f.face(x,y+h*.5,z,w,h,c,STONE)
  f.face(x,y+h*.5,z+.031,w-.2,h-.21,glass,level===0&&hash((x+z)*100,y*32)%8===1?WINDOW:GLASS)
  if(level===0){
    f.box(x,y,z+.061,w+.127,.089,.258,c,STONE)
    f.face(x,y+h*.5,z+.052,.061,h,c)
    f.face(x,y+h*.72,z+.056,w,.059,c)
  }
}
export function sign(f,x,y,z,text,h,w,c,level){
  if(level>1)return
  letters(f,x,y,z,text,h,w,c,!level?.128:.001,METAL,.058)
}
