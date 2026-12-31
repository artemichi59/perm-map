import {grade,axis,size,chain,point,piers,path,lane} from './krasavinsky'
import {STONE,DECK,WALKWAY,STRIPE,METAL,LIGHT,UP} from './mesh'
import {ground} from './geo'

const guard=0x697076,iron=0x424e58,zinc=0xbabdbc,slab=0xc1bfb6,pale=0xede9dd
function section(g,u){
  const [x,z]=point(u)
  return g.frame(x,grade(u),z,axis)
}
function pier(g,u,level){
  const f=section(g,u),y=grade(u),river=u>=308&&u<=1300
  const low=river? -2.6:ground(...point(u))-2.6,h=river?4.8:low,top=y-2.39
  if(river){
    f.box(0,(low+h)*.5-y,0,5.8,h-low,21.5,0x9c9c95,STONE)
    for(const dir of [-1,1])f.cylinder(0,low-y,dir*10.75,2.9,h-low,0x9c9c95,STONE,level?8:16)
    f.box(0,h-y-.22,0,5.96,.49,22,slab,STONE)
    if(level<2)for(const t of [-1,1]){
      for(const alt of [.6,1.27,2.16,3.02,3.91]){
        f.box(t*2.89,alt-y,0,.051,.075,21.45,0x777b78,STONE)
      }
    }
    f.box(0,.2-y,0,5.99,1.18,21.53,0x6b6e67,STONE)
  }
  for(const sign of [-1,1]){
    const v=sign*9
    if(river){
      f.box(0,(top+h)*.5-y,v,3.94,top-h,6.53,slab,STONE)
      for(const side of [-1,1])f.cylinder(0,h-y,v+side*3.27,1.97,top-h,slab,STONE,level?8:12)
    }else for(const t of [-4.22,0,4.22]){
      f.cylinder(0,h-y,v+t,1.08,top-h,0xaba9a1,STONE,level?6:10)
    }
    f.box(0,-3.02,v,river?4.43:2.67,1.44,14.01,0xbebbb2,STONE)
    if(!level)for(const z of [3.3,7.1,10.9,14.7])f.box(0,-2.233,sign*z,1.25,.42,1.32,0x333538,METAL)
  }
}
function mast(f,t,w,level){
  const p=f.frame(0,0,t*(w-1.55))
  p.cylinder(0,.13,0,.148,10.57,zinc,METAL,level?5:8,.066)
  if(!level)p.cylinder(0,.13,0,.19,.92,guard,METAL,8,.16)
  p.beam([0,10.63,0],[0,11.36,-t*1.03],.067,zinc,METAL,5)
  p.beam([0,11.36,-t*1.03],[0,11.72,-t*2.22],.056,zinc,METAL,5)
  p.box(0,11.72,-t*2.51,.36,.143,1.09,iron,METAL)
  p.box(0,11.639,-t*2.51,.33,.052,1.02,0xffedbb,LIGHT)
}
// Use a single set of stations for all four OSM lines, including pieces
// cut differently across cells. The west roadway owns each whole section.
export function krasavinskyDeck(g,p,level){
  const start=Math.max(0,chain(p.at(-2),p.at(-1))),end=Math.min(size,chain(p[0],p[1]))
  // Let the raised pavements run down to the two narrower paths on land.
  for(const u of [0,size]){
    if(u===0?start>.51:end<size-.51)continue
    const v=u===0?-7.5:size+7.5
    const f=section(g,u),a=section(g,v)
    for(const t of [-1,1]){
      const p=(s,y)=>f.point(0,y,t*(path(u,t)+s)),q=(s,y)=>a.point(0,y,t*(path(v,t)+s*.72))
      g.quad(p(-1.52,.192),q(-1.52,-.026),q(1.55,-.026),p(1.55,.192),0xb4afa7,STONE,UP)
      for(const r of [-1.52,1.55])g.quad(p(r,.192),q(r,-.026),q(r,-.095),p(r,-.09),slab,STONE)
    }
  }
  const n=Math.ceil((end-start)/(level<2?7.5:15))
  let a=start,prev=section(g,start)
  for(let i=1;i<=n;i++){
    const b=start+(end-start)*i/n,next=section(g,b)
    for(const t of [-1,1]){
      const w=path(a,t),W=path(b,t),delta=W-w
      function strip(x,y,X,Y,c,m=STONE,normal,shift=0,shift2=shift){
        const uv=m===DECK||m===WALKWAY||m===STRIPE?[(a-12)/43,x-w+4.06,(b-12)/43,X-w+4.06]:null
        g.quad(prev.point(0,y,t*x),next.point(0,y,t*(x+shift)),next.point(0,Y,t*(X+shift2)),prev.point(0,Y,t*X),c,m,normal,uv)
      }
      const band=(x,y,X,Y,c,m,n)=>strip(w+x,y,w+X,Y,c,m,n,delta)
      strip(.33,0,w-1.47,0,0x626568,DECK,UP,0,delta)
      strip(.33,-.47,w+1.55,-.47,0x868681,STONE,[0,-1,0],0,delta)
      strip(.33,-.47,.33,.15,slab)
      band(-1.52,.192,1.55,.192,0xb4afa7,WALKWAY,UP)
      band(-1.52,0,-1.52,.192,slab)
      band(1.55,-.48,1.55,.237,pale)
      band(1.42,.193,1.55,.237,slab)
      for(const v of level<2?[3.3,7.1,10.9,14.7]:[3.3,14.7]){
        strip(v,-.46,v,-2.17,0x677783,METAL)
        strip(v-.377,-2.17,v+.377,-2.17,iron,METAL,[0,-1,0])
        if(!level)strip(v+.377,-2.17,v+.377,-2.04,0x87929a,METAL)
      }
      if(level>=2)continue
      for(const side of [-1,1]){
        const x=lane(a)+5.63*side
        strip(x-.086,.024,x+.086,.024,pale,STRIPE,UP,lane(b)-lane(a))
      }
      if(level){
        strip(.83,.39,.83,.79,zinc,METAL)
        band(-1.46,.39,-1.46,.79,zinc,METAL)
        band(1.38,1.16,1.38,1.28,iron,METAL)
        band(1.38,.416,1.38,.49,iron,METAL)
        continue
      }
      for(const [x,dx,s] of [[.83,0,1],[w-1.46,delta,-1]]){
        for(const [v,y,V,Y] of [[0,.37,.116,.47],[.116,.47,0,.58],[0,.58,.116,.69],[.116,.69,0,.79]]){
          strip(x+v*s,y,x+V*s,Y,zinc,METAL,undefined,dx)
        }
      }
      for(const [h,r] of [[.416,.04],[1.28,.054]])g.beam(prev.point(0,h,t*(w+1.38)),next.point(0,h,t*(W+1.38)),r,iron,METAL,4)
      band(1.38,1.07,1.38,1.125,guard,METAL)
    }
    prev=next;a=b
  }
  for(const u of piers){
    if(u<start||u>=end)continue
    pier(g,u,level)
    if(level<2)for(const t of [-1,1])section(g,u).plane(0,.028,t*8.54,.109,15.15,0x34363a,METAL)
  }
  if(level>=2)return
  const each=(gap,phase,fn)=>{
    for(let j=Math.ceil((start-phase)/gap);j*gap+phase<end;j++){
      const u=j*gap+phase,f=section(g,u)
      for(const t of [-1,1])fn(f,u,t,path(u,t),j)
    }
  }
  each(12,6,(f,u,t,w)=>{
    const h=section(g,u-1.7),k=section(g,u+1.7)
    for(const v of [-1.85,1.85]){
      const d=t*(lane(u)+v)
      g.quad(h.point(0,.026,d-.083),k.point(0,.026,d-.083),
        k.point(0,.026,d+.083),h.point(0,.026,d+.083),pale,STRIPE,UP,[(u-13.7)/43,t*d-w+4.06,(u-10.3)/43,t*d-w+4.06])
    }
  })
  each(43,12,(f,u,t,w)=>mast(f,t,w,level))
  each(level?6:3,0,(f,u,t,w,j)=>{
    f.box(0,.418,.76*t,.104,.841,.112,guard,METAL)
    f.box(0,.48,(w-1.363)*t,.103,.83,.115,guard,METAL)
    f.box(0,.746,(w+1.38)*t,.084,1.15,.079,iron,METAL)
    if(j%4===1)f.box(0,.659,t*(w-1.62),.077,.113,.042,t<0?0xffffdf:0xe54d2a,LIGHT)
    if(level)return
    // Flat steel strips suffice between the solid parapet posts up close.
    for(let i=1;i<10;i++){
      const d=u+i*.3
      if(d>=size)break
      section(g,d).face(0,.838,t*(path(d,t)+1.38),.036,.86,iron,METAL)
    }
  })
}
