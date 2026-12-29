import {along,ground,length,hash,rand,pick,foot} from './geo'
import {STONE,METAL,LIGHT} from './mesh'
export const lasva=w=>w[0]===3&&w[3]==='улица Ласьвинская'&&w[2]===9&&w[4][0]>-16800&&w[4][0]<-16400
// May 2019, looking west from 4 Ласьвинская. The outer bay shares the
// asphalt with the travel lane. The inner fence runs beside a tree walk.
export const movingLine=-1.235,parkingLine=1.91
function swan(g,x,z,a){
  const f=g.frame(x,ground(x,z),z,a)
  f.cylinder(0,-.42,0,.161,9.19,0x918e82,STONE,8,.093)
  f.cylinder(0,-.24,0,.177,1.02,0x38393a,METAL,8,.159)
  let last=[0,8.62,0]
  for(let i=1;i<=6;i++){
    const p=[0,8.62+Math.sin(i*.262)*1.94,2.62*(Math.cos(i*.262)-1)]
    f.beam(last,p,.046,0x6b6861,METAL,5)
    last=p
  }
  f.sphere(0,10.56,-2.78,.198,.142,.436,0x6a6d64,METAL,8,5)
  f.box(0,10.463,-2.815,.269,.046,.64,0xffedc5,LIGHT)
}
function lattice(g,p,start,end,d,level){
  const [x,z,a]=along(p,(start+end)*.5,d),w=end-start
  const f=g.frame(x,ground(x,z),z,a)
  const pt=(u,h)=>{
    const [X,,Z]=f.point(u,0,0)
    return [X,ground(X,Z)+h,Z]
  }
  const colour=d<0?0x373b38:0x554d44
  const h=d<0?.813:.75
  g.beam(pt(-w*.5,-.1),pt(-w*.5,h+.073),.051,colour,METAL,5)
  for(const v of [.24,h])g.beam(pt(-w*.5,v),pt(w*.5,v),.036,colour,METAL,4)
  if(level)return
  if(d>0){
    for(let j=0;j<4;j++)f.box((j-1.5)*w/4,.494,0,.045,.519,.053,colour,METAL)
    f.box(0,.503,0,w,.04,.049,colour,METAL)
    return
  }
  // Continuous oval wire in the black rail panels.
  for(let j=0;j<4;j++){
    let prev
    for(let k=0;k<=8;k++){
      const t=k*Math.PI/4,q=pt((j-1.5)*w/4+Math.sin(t)*w*.118,.528+.279*Math.cos(t))
      if(prev)g.beam(prev,q,.0177,colour,METAL,3)
      prev=q
    }
  }
}
export function promenade(g,w,level,index){
  const p=w[4],l=length(p)
  const off=w[1]*.5+.234
  for(let side of [-1,1])for(let start=3.6;start<l-4.4;start+=2.636){
    const [x,z]=along(p,start+1.318,side*off)
    const [,,a]=along(p,start+1.318)
    const cut=index.at(x,z,2.8,'roads',s=>s.w!==w&&s.w[0]<=5&&
      Math.abs((s.X-s.x)*Math.sin(a)-(s.Z-s.z)*Math.cos(a))>s.l*.39&&
      foot(x,z,s.x,s.z,s.X,s.Z)[2]<s.w[1]*.5+1.88)
    if(cut)continue
    lattice(g,p,start,start+2.636,off*side,level)
  }
  for(let d=12;d<l-6;d+=35.25){
    const [x,z,a]=along(p,d,w[1]*.5+.674)
    if(!index.overlaps(x,z,.47,w))swan(g,x,z,a)
  }
}
export function plantBoulevard(w,tree,level,inside,index){
  const p=w[4],r=rand(hash(p[0],p[1])),l=length(p)
  for(let d=7.42;d<l-3;d+=7+r()*1.32){
    for(const side of [-1,1]){
      const [u,v]=along(p,d,side*(side<0?5.31+r()*.39:5.44+r()*.88))
      const h=9.412+r()*4.63,w=h*(.514+r()*.201)
      if(!inside(u,v)||index?.overlaps(u,v,.52,null,w=>w[0]<5)||index?.house(u,v,.98))continue
      tree(u,v,pick([0,1,1,2,5],r),h,w,pick([0x7a9b48,0x799137,0x628539,0x8b9846,0x658643],r),r())
    }
  }
  if(level>1)return
  for(let d=3.24;d<l-4;d+=1.46){
    const [u,v]=along(p,d,4.68+r()*.51)
    if(!inside(u,v)||index?.overlaps(u,v,.69,null,w=>w[0]<=5))continue
    tree(u,v,6,1.21+r()*.957,2.43+r()*.959,pick([0x567f36,0x6c893d,0x709336],r),r(),false)
  }
}
