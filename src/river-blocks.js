import {bankPoint,embankment} from './kama-steps'
import {ground} from './geo'
import {BRICK,GLASS,METAL,ROOF,STONE,WALL,WINDOW,tint} from './mesh'
import {each,hipped,entrance,glazing} from './architecture'
const yaw=embankment[2],white=0xf0eee5,glazed=0x617480,brick=0xac5440,plinth=0x716966
const green=0x236356,dark=0x254642,iron=0x4b5356,blue=0x234881
// Кировоградская 52, 66, 68 share a staggered pair of towers. Projected
// origins are on the first street corner, with the second tower set back.
const plans={111721984:[728.44,-63.79,.031],111721985:[913.15,-85,.647],111721983:[997.63,-63.63,.017]}
function sides(g,d,base,top,fn){
  const p=d.p
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const dx=p[j]-p[i],dz=p[j+1]-p[i+1],w=Math.hypot(dx,dz)
    if(w<.025)continue
    const f=g.frame((p[i]+p[j])*.5,base,(p[i+1]+p[j+1])*.5,Math.atan2(dz,dx))
    const h=base-d.lo+.74
    f.face(0,-h*.5,0,w,h,plinth,STONE)
    fn(f,w,top-base,i)
  }
}
function loggia(f,x,w,n,H,level,c,seed,deck=.848){
  const b=f.frame(x,0,0),rise=H/n
  b.box(0,H*.5,deck*.49,w,H,deck,c,BRICK)
  if(level>1){
    b.face(0,H/2,deck+.026,w-.34,H-.21,0xe1e1dc,WALL+3+256*(seed%32),[0,0,1,n]);return
  }
  const glassZ=deck+.046
  for(let j=0;j<n;j++){
    const y=rise*j,start=y+1.073,end=y+rise-.167
    b.face(0,(start+end)*.5,glassZ,w-.28,end-start,tint(glazed,.87+.085*((j+seed)%5)),(j+seed)%3?WINDOW:GLASS)
    b.box(0,end+.061,glassZ,w+.063,.177,.218,white,STONE)
    if(!level)b.face(0,start-.109,glassZ,w-.21,.135,white,METAL)
  }
  for(let i=0;i<5;i++)b.box((i/4-.5)*(w-.27),H*.5,glassZ+.02,i%4?.077:.163,H,.077,white,METAL)
  b.box(0,H+.08,deck*.51,w+.29,.198,deck+.472,dark,METAL)
}
// A steep, seamed attic with small dormers and a low hip above it.
function attic(f,level,w,d,c){
  const rise=3.92,inset=1.67
  for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const q=f.frame(0,0,0,a),side=Math.abs(a)===Math.PI/2
    const u=(side?d:w)*.5,v=(side?w:d)*.5
    q.quad([-u,0,v],[u,0,v],[u-inset,rise,v-inset],[-u+inset,rise,v-inset],c,ROOF)
    q.box(0,.012,v,2*u,.24,.274,dark,METAL)
    if(!level)each(16,2*u-3.61,x=>q.beam([x,.07,v],[x,3.89,v-inset],.028,tint(c,1.23),METAL,4))
    if(level<2)each(3,14.4,x=>{
      const t=q.frame(x,0,v-.357)
      t.box(0,1.176,-.62,2.34,2.294,1.63,white,STONE)
      t.face(0,1.453,.21,1.75,1.441,glazed,WINDOW)
      t.box(0,1.457,.247,.09,1.52,.079,white,METAL)
      t.tri([-1.24,2.319,.197],[1.24,2.319,.197],[0,2.984,.197],white,STONE)
      for(const s of [-1,1])t.beam([0,3.031,.218],[s*1.44,2.252,.218],.1,dark,METAL)
    })
  }
  hipped(f,w-3.24,d-3.24,rise-.02,1.594,c)
  f.box(0,4.95,0,6.19,2.36,4.83,0xc67a60,BRICK)
  f.box(0,6.19,0,6.55,.21,5.19,dark,ROOF)
  if(level<2)for(const s of [-1,1]){
    f.box(s*7.41,5.22,s*5.66,1.44,2.52,1.01,brick,BRICK)
    f.box(s*7.41,6.535,s*5.66,1.59,.124,1.15,iron,METAL)
    f.cylinder(2*s,5.81,0,.033,3.6,iron,METAL,5)
  }
}
function pair(g,b,d,level){
  const [u,v,a]=plans[d.id],[x,z]=bankPoint(u,v),base=d.base,H=d.top-base,n=d.n
  const root=g.frame(x,base,z,yaw+a)
  const hue=d.id===111721984?0xb15a43:d.id===111721985?0xac503d:0xb55946
  sides(g,d,base,d.top,(f,w,h,i)=>{
    const count=Math.max(1,Math.round(w/3.44)),large=w>=17,seed=(d.id+i*13)%125
    f.face(0,h/2,0,w,h,hue,w<2.9?BRICK:WALL+2+256*seed,[0,0,count,n])
    f.box(0,h-.057,0,w+.11,.295,.378,white,STONE)
    if(w>3&&level<2)f.box(0,.111,0,w,.21,.24,0xefdcc6,STONE)
    if(large){
      for(const s of [-1,1]){
        const px=s*w*(w>=24?.286:.312)
        loggia(f,px,w>25?4.22:3.83,n,h,level,s===1?brick:0x9a4436,seed+(s+1)*2)
      }
      if(level<2){
        for(const j of [1,n-1])f.box(0,h*j/n,0,w,.142,.216,0xe5ceb9,STONE)
        for(const s of [-1,1])f.box(s*(w/2-.189),h*.5,.016,.293,h,.108,0x7e4336,BRICK)
      }
    }
  })
  g.polygon(d.p,d.holes,d.top,green,ROOF)
  for(const [i,j,w,l] of [[13,13.09,26.61,27.33],[44.897,-11.108,25.36,28.45]]){
    attic(root.frame(i,H,j),level,w,l,green)
    if(level<2){
      const q=root.frame(i,0,j-l*.5-.934,Math.PI)
      entrance(q,0,.006,0,3.41,2)
      q.box(0,3.524,.57,4.6,.304,2.41,green,METAL)
      q.box(0,-1.416,.44,4.78,2.89,2.53,plinth,STONE)
    }
  }
}
// The single intermediate footprint narrows in several steps on the Kama side.
function single(g,b,d,level){
  const H=d.top-d.base
  sides(g,d,d.base,d.top,(f,w,h,i)=>{
    const k=w<2.94?STONE:WALL+4+256*i
    f.face(0,h/2,0,w,h,0xe4dccb,k,[0,0,Math.max(1,Math.round(w/3.14)),d.n])
    if(w>=5.54&&w<9.84)loggia(f,0,w*.481,d.n,h,level,0xa46c5b,i,.651)
    f.box(0,h-.085,0,w+.114,.374,.396,white,STONE)
  })
  g.polygon(d.p,d.holes,d.top,0x707575,ROOF)
  const f=g.frame(d.x,d.base,d.z,yaw+.019)
  f.box(0,H+1.203,-4,9.527,2.641,5.33,0xd7cbbb,STONE)
  f.box(0,H+2.56,-4,9.909,.211,5.651,0x5f6b73,ROOF)
  f.cylinder(3,H+2.481,-3,.038,4.93,iron,METAL,5)
}
// Кристалл, the newer white end tower. Dark blue bands, glazed loggias
// and deep open balconies instead of a generic concrete slab.
function crystal(g,b,d,level){
  const H=d.top-d.base,n=d.n-1
  sides(g,d,d.base,d.top,(f,w,h,i)=>{
    f.face(0,h/2,0,w,h,white,STONE)
    f.box(0,h-.03,0,w+.172,.472,.592,white,STONE)
    if(w>35){
      const a=w*.188
      for(const s of [-1,0,1]){
        const t=f.frame(s*w*.336,0,0)
        t.face(0,h*.5,.026,a+.418,h,white,METAL)
        t.face(0,(h+3.73)*.5,.069,a,h-3.73,0x617487,WINDOW)
        if(level<2){
          each(8,a,x=>t.box(x,h*.5,.142,.064,h,.103,white,METAL))
          for(let j=0;j<n;j++){
            const y=3.73+j*(H-3.73)/n
            t.box(0,y+.418,.098,a,.853,.067,blue,METAL)
            t.box(0,y+1.741,.11,a,.072,.082,white,METAL)
          }
        }
      }
      for(const s of [-1,1]){
        const t=f.frame(s*w*.168,0,0),width=w*.119
        t.face(0,(h+3.73)*.5,.074,width,h-3.73,0xb6bfc6,WALL+6+i*256,[0,0,2,n])
        if(level<2)for(let j=0;j<n;j++){
          const y=3.73+j*(H-3.73)/n
          t.box(0,y,.628,width+.084,.213,1.33,white,STONE)
          t.box(0,y+.639,1.237,width,.884,.066,iron,GLASS)
          t.box(0,y+1.112,1.24,width,.073,.087,iron,METAL)
        }
      }
      if(level<2){
        entrance(f,0,.1,.24,4.52)
        f.box(0,3.354,1.24,8.1,.217,3,iron,METAL)
      }
    }else if(w>4.5){
      f.face(0,(H+3.7)*.5,.047,w-.7,H-3.7,white,WALL+7+i*256,[0,0,Math.round(w/3.35),n])
      if(w>9)for(let j=0;j<n;j++)f.box(-1.17,4.315+j*(h-3.73)/n,.136,w-3.917,.93,.117,blue,METAL)
    }
  })
  g.polygon(d.p,d.holes,d.top,0x7a8283,ROOF)
  const roof=g.frame(d.x,d.top,d.z,yaw-.046)
  roof.box(0,1.373,0,6.11,2.782,22.945,white,STONE)
  roof.box(0,2.715,0,6.54,.276,23.43,0x98a1a4,ROOF)
}

// Only an unlabelled footprint and a fence are known at the water's edge.
// Keep it a service building without guessing an operator or filling the
// retaining wall with apartment windows.
function service(g,b,d,level){
  const [x,z]=bankPoint(1116.43,7.91),floor=6.51,f=g.frame(x,floor,z,yaw+.004)
  f.box(0,-3.085,0,18.09,6.17,19.97,0x908b82,STONE)
  f.box(0,.332,0,18.49,.75,20.36,0xb8b7b1,STONE)
  f.box(0,3.437,0,17.88,5.479,19.83,0xb68b70,BRICK)
  f.box(0,6.252,0,18.53,.396,20.35,0xe2ddd0,STONE)
  f.box(0,6.485,0,18.69,.155,20.53,0x61696a,ROOF)
  f.box(-.43,1.762,-12.337,9.067,5.171,5.21,0xbfb8a7,STONE)
  f.box(-.43,4.422,-12.337,9.426,.217,5.658,iron,ROOF)
  f.box(-.43,2.131,-14.972,4.67,3.287,.231,0x52676d,METAL)
  for(const s of [-1,1]){
    const t=f.frame(0,0,0,s*Math.PI/2)
    each(4,14.9,i=>{
      t.box(i,3.168,8.977,.46,5.89,.267,0xd5cdbc,STONE)
      if(!level)t.cylinder(i+.346,.773,9.066,.066,5.457,0x6b787c,METAL,6)
    })
    for(const j of [-5,0,5]){
      if(level<2)glazing(t,j,3.328,9.008,3.511,1.9,4,2)
      else t.face(j,4.278,9.008,3.511,1.9,glazed,GLASS)
    }
    t.box(-4,7.013,2.56,2.634,1.009,1.609,iron,METAL)
    t.box(-4,7.59,2.56,2.997,.181,1.947,0xaeb2ae,METAL)
    if(!level)for(let i=0;i<4;i++)t.face(-4,6.728+.196*i,3.388,2.36,.085,0x242e30)
  }
  for(const x of [-5.97,0,5.97]){
    f.box(x,-2.983,10.012,4.138,4.856,.31,0x4c5250,STONE)
    f.box(x,-2.781,10.21,3.69,4.149,.159,0x282e31,METAL)
    if(!level)each(13,3.72,u=>f.box(x+u,-2.715,10.354,.069,4.342,.141,0x746961,METAL))
    f.box(x,3.675,9.98,3.917,2.362,.204,iron,METAL)
    if(level<2)for(let i=0;i<10;i++)f.box(x,2.675+i*.222,10.116,3.678,.085,.154,0x96a1a0,METAL)
  }
  if(level>1)return
  f.box(0,.692,10.668,18.29,.198,1.474,0xb7b5ab,STONE)
  for(const y of [1.141,1.726])f.box(0,y,11.337,18.41,.064,.06,0x7d4130,METAL)
  each(10,18.24,x=>f.box(x,1.247,11.335,.064,1.017,.066,iron,METAL))
  for(const x of [-2.46,1.64])f.box(x,2.178,-15.138,.114,3.44,.163,0xb2aaa2,METAL)
  f.box(-.4,3.93,-15.314,5.457,.165,1.354,iron,METAL)
  f.cylinder(5,6.53,0,.057,4.63,iron,METAL,6)
}
function cabinet(g,b,d,level){
  const f=g.frame(d.x,d.base,d.z,d.a),w=d.w,l=d.d
  f.box(0,-.122,0,w,6.32,l,0xbfad92,BRICK)
  f.box(0,3.134,0,w+.477,.263,l+.457,0x747c7a,ROOF)
  for(const angle of [0,Math.PI]){
    const t=f.frame(0,0,0,angle)
    for(const s of [-1,1]){
      t.box(s*w*.233,1.4,l*.5,2.649,2.819,.184,iron,METAL)
      if(!level)for(let i=0;i<6;i++)t.box(s*w*.233,2.173+i*.084,l*.5+.117,1.984,.047,.065,0x8a918e,METAL)
    }
  }
}
export function bankFence(g,p,level){
  for(let j=2;j<p.length;j+=2){
    const x=p[j-2],z=p[j-1],dx=p[j]-x,dz=p[j+1]-z,l=Math.hypot(dx,dz)
    const n=Math.ceil(l/3.49),f=g.frame(x,0,z,Math.atan2(dz,dx))
    let y=ground(x,z)
    for(let k=1;k<=n;k++){
      const next=ground(x+dx*k/n,z+dz*k/n),a=l*(k-1)/n,b=l*k/n
      f.box(a,y+1,0,.131,2.456,.129,iron,METAL)
      for(const h of [.205,2.04])f.beam([a,h+y,0],[b,h+next,0],.054,iron,METAL,4)
      if(!level)for(let i=1;i<11;i++)f.box(a+(b-a)*i/11,y+(next-y)*i/11+1.154,0,.047,2,.057,iron,METAL)
      y=next
    }
  }
}
export const bankBlocks={111721983:pair,111721984:pair,111721985:pair,1268065927:single,1260564610:crystal,169564274:service,111721981:cabinet,111721986:cabinet}
