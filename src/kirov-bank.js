import {STONE,METAL,GLASS,LIGHT,UP,tint} from './mesh'
import {each,glazing} from './architecture'
import {rand} from './geo'
import {embankment,low,landing,high,terrace,centreFlight,ends,returns,pitch,rise,slips,toe,waterStair,stepHeight} from './kama-steps'

const ivory=0xe5e3dc,iron=0x383d44,stone=0xb3aba6,grey=0xb7bbb7,cap=0xdad8cf
const frame=g=>g.frame(embankment[0],0,embankment[1],embankment[2])
const slab=(f,x,y,z,w,d,col=stone,base=low-.85)=>f.box(x,(base+y)*.5,z,w,y-base,d,col,STONE,0,false)
function parapet(f,x,z,w,d,h,base){
  slab(f,x,h,z,w,d,0xd5d7cf,base)
  f.box(x,h+.041,z,w+.085,.089,d+.085,cap,STONE)
  f.box(x,h+.103,z,w+.135,.048,d+.14,0x777d7b,METAL)
}
// Landing lengths are independent of the number of risers. The collision
// profile is evaluated from the same list, including both 90° turns.
export function stair(f,len,start,flights,w,level,rails,depth=pitch){
  let cursor=0,h=start
  const slabTo=(end,color)=>{
    if(end-cursor<.001)return
    slab(f,0,h,(end+cursor)/2,w,end-cursor,color,start===low?-1.03:low-.79)
    cursor=end
  }
  for(const [d,n] of flights){
    slabTo(d,grey)
    for(let i=0;i<n;i++){
      h-=rise;slabTo(d+(i+1)*depth,i%2?0xc1bfb6:0xbab9b4)
      if(!level)f.box(0,h+.004,cursor-.037,w-.018,.01,.071,0x918e86,STONE)
    }
  }
  slabTo(len,grey)
  if(!rails||level>1)return
  for(const s of [-1,1]){
    let prev=null
    for(const d of [0,...flights.flatMap(([a,n])=>[a,a+n*depth*.5,a+n*depth]),len]){
      if(prev&&d-prev[2]<.13)continue
      const y=stepHeight(Math.max(0,d-.04),start,flights,depth)
      const p=[s*(w*.5-.25),y+.881,d]
      f.cylinder(p[0],y-.213,d,.034,1.128,iron,METAL,5)
      if(prev)f.beam(prev,p,.045,0x7f8684,METAL,6)
      prev=p
    }
  }
}
function streetLamp(f){
  f.cylinder(0,-.18,0,.108,7.42,0x9a9fa1,METAL,7,.072)
  for(const s of [-1,1]){
    f.beam([0,6.558,0],[s*.981,7.463,0],.047,0x999c9c,METAL,5)
    f.box(s*1.154,7.483,0,.732,.102,.297,0x717677,METAL)
    f.box(s*1.154,7.416,0,.68,.047,.265,0xfff2d3,LIGHT)
  }
}
function lowRail(f,x1,x2,z,level){
  const n=Math.ceil((x2-x1)/2.43)
  for(let i=0;i<=n;i++){
    const x=x1+i*(x2-x1)/n
    f.box(x,low+.524,z,.078,1.138,.078,iron,METAL)
  }
  for(const h of [.155,1.06])f.box((x1+x2)/2,low+h,z,x2-x1,.074,.074,iron,METAL)
  if(!level)each(n*9,x2-x1,x=>f.box((x1+x2)/2+x,low+.609,z,.021,.89,.022,iron,METAL))
}
// Ballast slope below the promenade, precast panels broken at each access
// stair to the water. Lines follow the jog in the mapped water polygon.
function apron(f,level){
  for(const [a,b] of [[-102,-79.15],[-74.85,-28.15],[-23.85,23.85],[28.15,74.85],[79.15,98]]){
    const n=Math.ceil((b-a)/3.63)
    for(let i=0;i<n;i++){
      const u=a+i*(b-a)/n,v=u+(b-a)/n
      for(let j=0;j<3;j++){
        const p=(x,t)=>[x,low-(low+.498)*t,15.9+t*(toe(x)-15.9)*(1+.498/low)]
        const s=j/3,t=(j+1)/3
        f.quad(p(u,t),p(v,t),p(v,s),p(u,s),tint(0xb9b8ac,1-.043*((i*11+j*7)%4)),STONE)
        if(!level){
          f.beam(p(u,s),p(u,t),.026,0x6a6865,STONE,4)
          f.beam(p(u,t),p(v,t),.022,0x6a6865,STONE,4)
        }
      }
    }
    lowRail(f,a,b,15.71,level)
  }
  for(const x of slips){
    const {depth,flights,len}=waterStair(x)
    stair(f.frame(x,0,15.9),len,low,flights,4.309,level,false,depth)
    for(const s of [-1,1]){
      f.quad([x+s*2.14,low,15.9],[x+s*2.14,-1,15.9],[x+s*2.14,-1,toe(x+s*2.18)+.51],[x+s*2.14,-.23,toe(x+s*2.18)+.51],0x9d9c92,STONE)
    }
  }
}
export function embankmentModel(g,level){
  const f=frame(g)
  slab(f,0,high+.019,-14.33,140,2.66,grey)
  slab(f,0,terrace,-3.4,130,12.8,0xb7b5ac)
  slab(f,-2,low,11.95,200,7.9,0xbdbcb8,low-1.2)
  slab(f,0,low,5.5,50,5,0xbdbcb8,low-1.2)
  // Upper entrance level and planted islands.
  for(const [x,w] of [[-47.8,34.4],[0,43.2],[47.8,34.4]]){
    slab(f,x,high,-11.4,w,3.2,0xbab7af)
    parapet(f,x,-9.8,w,.35,high+.366,terrace-.25)
    f.box(x,terrace+.02,-3.012,w-1.84,.184,4.714,0x869051,STONE)
    for(const z of [-5.42,-.57])f.box(x,terrace+.091,z,w-1.71,.187,.173,cap,STONE)
    for(const s of [-1,1])f.box(x+s*(w-1.73)*.5,terrace+.091,-3,.176,.187,5.02,cap,STONE)
  }
  parapet(f,0,3,130,.498,terrace+.863,low-.633)
  for(const s of [-1,1]){
    stair(f.frame(s*26.1,0,-13),3.2,high,centreFlight,9,level,true)
    stair(f.frame(s*67.5,0,-13),16,high,ends,5,level,true)
    stair(f.frame(s*70,0,5.5,s*Math.PI/2),45,landing,returns,5,level,true)
    parapet(f,s*65,-5, .488,16,terrace+.863,low-.5)
    parapet(f,s*65,-11.48,.488,3.16,high+.411,terrace+.68)
    // Sloped cheek walls capped with narrow flashing.
    for(const lateral of [false,true]){
      const a=lateral?f.frame(s*70,0,8,s*Math.PI/2):f.frame(s*70,0,-13)
      const n=lateral?45:16,h=lateral?landing:high,flights=lateral?returns:ends
      for(let i=0;i<n;i++){
        const y=stepHeight(i,h,flights)+.755,Y=stepHeight(i+1,h,flights)+.755
        for(const t of [-1,1])a.quad([t*.205,low-.44,i],[t*.205,y,i],[t*.205,Y,i+1],[t*.205,low-.44,i+1],0xd4d4cf,STONE)
        a.quad([-.205,y,i],[.205,y,i],[.205,Y,i+1],[-.205,Y,i+1],cap,STONE)
        a.quad([-.24,y+.03,i],[.24,y+.03,i],[.24,Y+.03,i+1],[-.24,Y+.03,i+1],0x8c9391,METAL,UP)
        for(const t of [-1,1])a.quad([t*.24,y-.08,i],[t*.24,y+.03,i],[t*.24,Y+.03,i+1],[t*.24,Y-.08,i+1],0x78837f,METAL)
        if(i===0||i===n-1){
          const d=i?i+1:i
          a.face(0,(low-.44+(i?Y:y))/2,d,.411,(i?Y:y)-low+.89,0xd4d4cf,STONE)
        }
      }
    }
    parapet(f,s*70,5.5,.41,5.15,landing+.76,low-.44)
    for(const x of [20.38,55.67])streetLamp(f.frame(s*x,terrace,-.237))
  }
  if(level<=1){
    each(59,128,x=>f.box(x,terrace-1.768,3.258,.021,5.275,.022,0xc4c1bd,STONE))
    each(9,126,x=>f.box(x,terrace+.008,1.434,.048,.018,2.52,0x79746b,STONE))
  }
  for(const [x,w] of [[-47.8,34.4],[0,43.2],[47.8,34.4]]){
    f.box(x,terrace+.007,-7.677,w-.23,.018,1.63,0xaba399,STONE)
  }
  f.box(0,low+.001,9.171,199,.018,2.014,0xc08e72,STONE)
  f.box(0,low+.019,10.202,199,.017,.134,0x645d59,METAL)
  apron(f,level)
}
export function bankPaint(ctx,occ){
  for(const c of [ctx,occ]){
    const mask=c===occ
    c.save();c.translate(embankment[0],embankment[1]);c.rotate(embankment[2])
    c.fillStyle=mask?'white':'#01ec02'
    c.fillRect(-70,-16.74,140,24.93)
    c.fillRect(-197,8,294,7.9)
    c.fillRect(-30.9,-23,60,6.4)
    if(mask)c.fillRect(-103,-19,206,54)
    c.restore()
  }
}

// The river side of the palace has one tall curtain wall framed by two
// coloured smalt panels. Use original industrial motifs and a tessera grid.
export function riverFacade(back,level){
  const frame=0xf1ede3,blue=0x465868
  back.box(0,4.51,.121,35.782,17.651,.413,0xe2dfd6,STONE)
  glazing(back,0,-.47,.339,24.512,11.861,17,6,frame,blue)
  back.box(0,-.68,.414,24.725,.428,.603,frame,STONE)
  each(12,22.921,x=>{
    back.box(x,-1.671,.407,1.714,1.477,.225,0xf1eee9,STONE)
    back.face(x,-1.671,.524,1.503,1.265,0x556467,GLASS)
  })
  for(const y of [.148,5.46,11.532,12.83])back.box(0,y,.464,24.667,.316,.853,frame,STONE)
  each(7,24.47,x=>back.box(x,5.6,.443,.181,12.543,.346,frame,STONE))
  if(level<2){
    each(31,23.3,x=>back.box(x,12.194,.425,.098,1.192,.225,frame,STONE))
    for(const h of [1.067,6.251]){
      back.box(0,h,.812,24.562,.059,.073,0x595c60,METAL)
      each(71,24.55,x=>back.box(x,h-.39,.82,.027,.822,.024,0x7b8080,METAL))
    }
  }
  for(const s of [-1,1]){
    const f=back.frame(s*15,0,.328)
    f.box(0,5.27,0,5.093,15.89,.175,0xd4c6b1,STONE)
    const colors=[0xf5dec2,0x5d7392,0xa85450,0x364267,0xc6907c,0x6995ae,0x713d54,0xd8ccbb]
    const r=rand(s+112591444)
    const w=level===0?24:11,h=level===0?73:33
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      const x=(i+.5)/w-.5,z=(j+.5)/h,y=z*3.23
      const dx=x-.06,dy=y-2.462,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
      let t=7
      if(d<.49)t=d<.21?2:d<.344?1:Math.sin(a*14)>.13?3:4
      if(d<.141)t=0
      const line=x+.335*Math.sin(y*2.05+s*.64)+.059*y
      if(y<2.16&&Math.abs(line)<.311)t=Math.abs(line)<.095?3:line<0?2:1
      if(y<1.83&&Math.abs(line+.47)<.1)t=5
      if(Math.abs(y-1.29-x*s*.84)<.195)t=Math.sin(y*20)>0?6:4
      if(y<.52)t=Math.floor(13*x+7+y*3)%2===0?1:7
      if(z<.074||z>.95||Math.abs(x)>.464)t=(i+j)%3?0:4
      const x0=(i/w-.5)*4.932,y0=-2.57+j/h*15.61
      f.face(x0+2.465/w,y0+7.805/h,.097,4.936/w,15.615/h,tint(colors[t],.789+r()*.329),STONE)
    }
  }
}
