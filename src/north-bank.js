import {bankPoint,bankUV,low,embankment} from './kama-steps'
import {shoreLine,shoreStairs,upper,middle,hillSteps,quaySteps,onStairs} from './north-bank-plan'
import {stair} from './kirov-bank'
import {rand} from './geo'
import {STONE,METAL,WOOD,LIGHT} from './mesh'

const dark=0x364049,cream=0xb5b2a9,cap=0xede9e1
const owns=(c,x,z)=>x>=c.x&&z>=c.z&&x<c.x+512&&z<c.z+512
function rail(f,a,b,v,w,y,level,tall){
  const count=Math.ceil((b-a)/2.42)
  for(const h of [1.093,.17])f.beam([a,y+h,v],[b,y+h,w],h>1?.054:.032,dark,METAL,4)
  if(level>1)return
  for(let j=0;j<count;j++){
    const u=j/count
    f.box(a+(b-a)*u,y+.553,v+(w-v)*u,.082,1.13,.085,dark,METAL)
  }
  f.box(b,y+.553,w,.082,1.13,.085,dark,METAL)
  // Thin pickets are two-sided strips. They don't need a cylinder each.
  if(!level&&tall)for(let j=0;j<count*10;j++){
    const t=(j+.5)/(count*10),x=a+(b-a)*t,z=v+(w-v)*t
    f.face(x,y+.633,z,.031,.91,dark,METAL)
  }
}
function lane(f,a,b,v,w,level){
  const surface=(z0,z1,c,y)=>f.quad([a,y,v+z1],[b,y,w+z1],[b,y,w+z0],[a,y,v+z0],c,80,undefined,[a-477,z1+1.57,b-477,z0+1.57])
  surface(-4.64,-2.431,0xc69270,low+.016)
  surface(-2.437,-2.27,0x625f5c,low+.016)
  surface(-2.27,4.6,cream,low+.016)
  surface(4.12,4.68,cap,low+.067)
  f.quad([a,low+.067,v+4.68],[a,low-1.9,v+4.68],[b,low-1.9,w+4.68],[b,low+.067,w+4.68],0x968f86,STONE)
  rail(f,a,b,v+4.293,w+4.293,low,level,true)
  if(!level)for(let j=0;j<4;j++){
    const i=a+(b-a)*j/4,k=v+(w-v)*j/4
    f.box(i,low+.021,k+1.003,.041,.012,6.73,0x9ba09a,STONE)
  }
}
export function northWalk(c,g,level,bench,glow){
  const f=g.frame(embankment[0],0,embankment[1],embankment[2])
  for(const k of shoreStairs)if(owns(c,...bankPoint(k,0))){
    stair(f.frame(k,0,-16),23.4,upper,hillSteps,3.96,level,true,.4)
    stair(f.frame(k,0,13),3.946,middle,quaySteps,3.96,level,true,.34)
    for(const s of [-1,1]){
      for(const [start,end,y,Y] of [[-16,7.41,upper,middle],[12.99,16.95,middle,low]]){
        // Sloped edges between the four metre terrain grid and the treads.
        const t=k+s*1.996
        f.quad([t,y+.07,start],[t,Y+.07,end],[t,Y-1.4,end],[t,y-1.4,start],0xb7b4aa,STONE)
      }
    }
  }
  for(let a=456;a<988;a+=14){
    const b=a+14,m=a+7,v=shoreLine(a),w=shoreLine(b)
    if(!owns(c,...bankPoint(m,v)))continue
    lane(f,a,b,v,w,level)
    const mid=f.frame(m,middle,10.22)
    mid.box(0,-.641,0,14.005,1.309,5.545,0xb6b3ac,STONE)
    // Split walls at the actual stair openings, including across bay edges.
    let last=a
    for(const k of [...shoreStairs,9999]){
      if(k+2.07<a)continue
      const stop=Math.min(b,k-2.07),len=stop-last
      if(len>.01){
        const x=(last+stop)*.5
        f.box(x,middle-.726,12.854,len,1.7,.31,cream,STONE)
        // The lower path is backed by a narrow planted, stone-edged bed.
        const za=shoreLine(last)-4.624,zb=shoreLine(stop)-4.624
        f.quad([last,low+.568,za],[stop,low+.568,zb],[stop,middle-.152,12.984],[last,middle-.152,12.984],0x71864b,STONE)
        f.quad([last,low+.574,za],[last,low-.212,za],[stop,low-.212,zb],[stop,low+.574,zb],0x79959b,STONE)
        f.beam([last,low+.574,za],[stop,low+.574,zb],.069,0x51565f,METAL,4)
        f.box(x,middle+.17,12.854,len,.109,.391,cap,STONE)
        rail(f,last,stop,12.854,12.854,middle+.103,level,false)
        f.box(x,middle+.141,7.59,len,1.059,.363,0xb5b5b0,STONE)
        f.box(x,middle+.711,7.59,len,.124,.49,cap,STONE)
      }
      last=k+2.07
      if(last>=b)break
    }
    if(level>=2||onStairs(m,5))continue
    const q=f.frame(m,low,(v+w)*.5-1.57)
    if((a-456)%28===0){
      if(bench)bench(q.frame(1.91,0,0),2.48,!level)
      q.box(0,.46,0,.445,.91,.453,dark,METAL)
      q.box(0,.466,.235,.366,.778,.025,0x956345,WOOD)
    }else{
      q.cylinder(0,-.17,0,.097,5.42,dark,METAL,7,.062)
      q.box(0,5.25,.38,.273,.12,1.132,dark,METAL)
      q.box(0,5.187,.483,.25,.071,.89,0xfff5d8,LIGHT)
      if(glow)glow(...bankPoint(m,(v+w)*.5-1.57),12,5.153,1)
    }
  }
}
export function riverGreen(c,tree,index,level){
  // Riparian grove on the steep bank. Leave the stair landings and
  // accessible switchback at the north end clear.
  for(let u=456.77;u<987.5;u+=2.16){
    if(onStairs(u,3.42)||level>0)continue
    const [x,z]=bankPoint(u,shoreLine(u)-5.71)
    if(owns(c,x,z))tree(x,z,6,1.27+.144*Math.sin(u),2.44,u%3<1?0x627f39:0x527443,u%.99,false)
  }
  const r=rand(53813)
  for(let i=0;i<550;i++){
    const u=465+r()*609,v=-36+r()*40,h=6.13+9.25*r(),t=r()
    if(onStairs(u,5.84)||u>913&&v> -13||level>1&&i%2)continue
    const [x,z]=bankPoint(u,v)
    if(!owns(c,x,z)||index&&(index.house(x,z,2.92)||index.closest(x,z,1.76,w=>w[0]<7||w[0]===14)))continue
    tree(x,z,t<.244?1:t<.71?0:2,h,h*(.48+.224*t),t<.28?0x546835:t<.62?0x536f45:0x617b3f,t)
  }
}
export function clearQuay(occ){
  occ.save();occ.translate(embankment[0],embankment[1]);occ.rotate(embankment[2])
  occ.fillStyle='#fff';occ.fillRect(453.4,4.63,538.8,25.56)
  for(const u of shoreStairs)occ.fillRect(u-3.58,-18,7.16,25)
  occ.restore()
}
export function riverLamp(x,z){
  if(x< -16060||x> -15560||z< -393||z>55)return false
  const [u,v]=bankUV(x,z)
  return u>456&&u<988&&v>14&&v<28
}
