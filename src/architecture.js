import glyph from './letters.json'
import {METAL,STONE,GLASS,WINDOW,ROOF,WOOD,UP,WHITE,BRICK,LIGHT,GOLD,tint} from './mesh'
import {TAU} from './geo'
export const trim=0xfaf0d9,sand=0xeec680,baseStone=0x958e84,patina=0x47766f,bronze=0xc9923f,glass=0x466070
export const each=(n,w,fn)=>{for(let i=0;i<n;i++)fn(n===1?0:(i/(n-1)-.5)*w,i)}
export function letters(f,x,y,z,text,h,maxW,c,thick=.062,m=METAL,gap=.066){
  let width=0
  for(const ch of text)width+=(glyph[ch]?.[0]||.45)+gap
  const unit=Math.min(maxW/(width-gap),h)
  let u=x-(width-gap)*unit*.5
  const g=f.g,N=[-f.S,0,f.C]
  for(const ch of text){
    const letter=glyph[ch]
    if(!letter){u+=unit*(.45+gap);continue}
    const [w,nodes,tris,rings]=letter
    const pts=[]
    for(let i=0;i<nodes.length;i+=2)pts.push(f.point(u+nodes[i]*unit,y+nodes[i+1]*h,z))
    const idx=g.n
    g.reserve(pts.length,tris.length)
    for(const p of pts)g.pt(p,N,0,0,c,m)
    for(const i of tris)g.i[g.count++]=i+idx
    if(thick>.002){
      const offset=pts.map(([a,b,d])=>[a-thick*N[0],b,d-thick*N[2]])
      for(const [start,end] of rings)for(let i=start,j=end-1;i<end;j=i++){
        g.quad(pts[j],offset[j],offset[i],pts[i],tint(c,.84),m)
      }
      g.reserve(offset.length,tris.length)
      const k=g.n
      for(const p of offset)g.pt(p,[f.S,0,-f.C],0,0,tint(c,.81),m)
      for(const i of tris)g.i[g.count++]=k+i
    }
    u+=unit*(w+gap)
  }
}
export function stairs(f,w,n=7,z=0,s=.17,run=.38){
  for(let i=0;i<n;i++){
    const h=(n-i)*s
    f.box(0,h*.5-.25,z+(i+.5)*run,w+.1*i,h+.5,run+.015,0xb6aea1,STONE,0,false)
  }
}
export function column(f,x,y,z,r,h,c=trim,n=12){
  const shape=[[0,r*1.31],[.16*r,1.31*r],[.24*r,1.15*r],[.4*r,1.15*r],[.54*r,r],[h-r*.96,.82*r],[h-r*.84,.97*r],[h-r*.54,.98*r],[h-r*.25,1.3*r],[h,1.3*r]]
  f.lathe(x,y,z,shape,c,STONE,n)
  f.box(x,y+r*.12,z,r*2.9,r*.25,2.9*r,c,STONE)
  f.box(x,y+h-r*.14,z,2.98*r,r*.3,r*2.98,c,STONE)
}
export function cornice(f,w,d,y,c=trim,s=1){
  f.box(0,y-.4*s,0,w+.44*s,.36*s,d+.44*s,c,STONE)
  f.box(0,y-.16*s,0,w+.73*s,.18*s,d+.73*s,tint(c,.91),STONE)
  f.box(0,y+.05*s,0,w+1.08*s,.28*s,d+1.08*s,c,STONE)
}
export function hipped(f,w,d,y,h,c=patina){
  const x=w*.5,z=d*.5,t=Math.max(.01,x-z*.72)
  for(const s of [1,-1]){
    const a=[x,s*.0001+y,s*z],b=[-x,s*.0001+y,s*z],u=[-t,y+h,0],v=[t,y+h,0]
    if(s>0)f.quad(b,a,v,u,c,ROOF)
    else f.quad(a,b,u,v,c,ROOF)
    if(s>0)f.tri([x,y,z],[x,y,-z],v,c,ROOF)
    else f.tri([-x,y,-z],[-x,y,z],u,c,ROOF)
  }
}
export function pediment(f,w,y,z,h,fill=sand,c=trim,d=1){
  const a=w*.5
  f.tri([-a,y,z],[a,y,z],[0,y+h,z],fill,STONE)
  f.tri([a,y,z-d],[-a,y,z-d],[0,y+h,z-d],c,STONE)
  f.box(0,y,z-d/2,w+.9,.43,d+.61,c,STONE)
  for(const s of [-1,1]){
    f.quad([0,y+h,z],[s*a,y,z],[s*a,y,z-d],[0,y+h,z-d],c,STONE)
    f.beam([s*(a+.22),y-.056,z+.06],[0,y+h+.05,z+.06],.248,c,STONE,6)
    f.beam([s*(a-.76),y+.025,z+.039],[0,y+h-.33,z+.039],.092,c,STONE,4)
  }
}
export function arch(f,x,y,z,w,h,c=trim,pane=glass,door=false){
  const r=w/2,top=y+h-r
  const col=door?0x5a3e2f:pane
  f.face(x,(y+top)/2,z,w,top-y,col,door?WOOD:WINDOW)
  let p=[x-r,top,z+.01]
  for(let j=1;j<=12;j++){
    const a=TAU*.5*(1-j/12),q=[x+r*Math.cos(a),top+r*Math.sin(a),z+.01]
    f.tri(p,[x,top,z],q,col,door?WOOD:WINDOW)
    f.beam(p,q,.115,c,STONE,5)
    if(j%3===0)f.beam([x,top,z+.04],q,.042,c,METAL,4)
    p=q
  }
  for(let i=-1;i<=1;i++)f.box(x+i*r,(y+top)/2,z+.07,i===0?.067:.187,top-y,.18,c,STONE)
  f.box(x,top,z+.08,w,.117,.15,c,METAL)
  f.box(x,y,z+.06,w+.45,.18,.38,c,STONE)
  if(!door)f.box(x,y+(top-y)*.58,z+.09,w,.072,.12,c,METAL)
}
export function portico(f,w,y,z,h,count,roof=true,col=trim,d=4){
  const r=Math.min(h*.058,w/count*.171)
  each(count,w-3.5*r,x=>column(f,x,y,z,r,h,col))
  f.box(0,y+h+.53,z-d*.5,w+.32,1.07,d+1.7,col,STONE)
  f.box(0,y+h+.87,z+.8,w+.5,.17,.4,tint(col,.84),STONE)
  if(roof)pediment(f,w+1.2,y+h+1.23,z+.95,w*.146,sand,col,d+1.5)
}
export function glazing(f,x,y,z,w,h,bays,rows,frame=0xc8c7bd,cc=glass){
  f.face(x,y+h/2,z,w,h,cc,GLASS)
  const bay=w/bays
  for(let i=0;i<=bays;i++){
    f.box(x+i*bay-w/2,y+h/2,z+.062,i%4===0?.14:.073,h,.15,frame,METAL)
    if(i<bays&&i%3===1)f.face(x+(i+.5)*bay-w/2,y+h/2,z+.02,bay-.13,h-.03,tint(cc,1.18),WINDOW)
  }
  for(let i=0;i<=rows;i++)f.box(x,y+i*h/rows,z+.085,w,.096,.14,frame,METAL)
}
export function entrance(f,x,y,z,w=5,doors=3){
  const frame=0x4d5052
  f.face(x,y+1.56,z,w,3.12,0x222d32,GLASS)
  each(doors,w-w/doors,t=>{
    for(let s of [-1,1])f.box(x+t+s*(w/doors*.5-.07),y+1.5,z+.063,.093,3.02,.125,frame,METAL)
    f.box(x+t,y+1.2,z+.075,w/doors-.08,.95,.081,0x384040,GLASS)
    f.box(x+t,y+.2,z+.05,w/doors-.08,.39,.14,frame,METAL)
    f.box(x+t+.21,y+1.34,z+.16,.069,.71,.094,0xceb67a,METAL)
  })
  f.box(x,y+2.48,z+.084,w,.12,.16,frame,METAL)
  f.box(x,y+3.17,z+.09,w+.24,.23,.36,trim,STONE)
}
export function cross(f,x,y,z,r=1){
  f.box(x,y+r*1.13,z,.11*r,2.3*r,.1*r,0xf9ce5b,GOLD)
  f.box(x,y+1.42*r,z,1.37*r,.105*r,.1*r,0xf9ce5b,GOLD)
  f.box(x,y+1.91*r,z,.75*r,.093*r,.1*r,0xf9ce5b,GOLD)
  f.beam([x-.47*r,y+r*.94,z],[x+.47*r,y+.69*r,z],.064*r,0xf9ce5b,GOLD,5)
}
export function dome(f,x,y,z,r,h,c=patina,segments=32){
  const a=[[0,r*1.03],[h*.064,r*1.03],[h*.12,r]]
  for(let i=1;i<=9;i++){
    const angle=i*Math.PI/18
    a.push([(Math.sin(angle)*.88+.12)*h,r*Math.cos(angle)])
  }
  f.lathe(x,y,z,a,c,ROOF,segments)
  for(let i=0;i<segments;i+=2){
    const angle=i*TAU/segments
    let prev
    for(let j=2;j<a.length;j++){
      const [v,w]=a[j],p=[x+w*Math.cos(angle),y+v,z+w*Math.sin(angle)]
      if(prev)f.beam(prev,p,.061,tint(c,1.32),METAL,4)
      prev=p
    }
  }
}
export function clockFace(f,x,y,z,r){
  const center=f.frame(x,y,z)
  let last=[r,0,.04]
  for(let i=1;i<=36;i++){
    const a=i*TAU/36,p=[r*Math.cos(a),r*Math.sin(a),.04]
    center.tri([0,0,.02],last,p,0xffefc7,LIGHT)
    center.beam(last,p,.085,0x665746,METAL,5)
    if(i%3===0)center.beam([p[0]*.77,p[1]*.77,.092],[p[0]*.96,p[1]*.96,.092],.035,0x343235,STONE,4)
    last=p
  }
  center.beam([-.18*r,-.09*r,.12],[.68*r,.39*r,.12],.048,0x212326,METAL,4)
  center.beam([0,0,.12],[-.48*r,.28*r,.12],.068,0x212326,METAL,4)
}
