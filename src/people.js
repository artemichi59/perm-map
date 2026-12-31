import {neighborhood} from './street-types'
import {BodyGrid,personBody,walkBlocked,touches} from './contact'
import {plazaGround} from './precincts'
import {crossings,passage} from './crossings'
import {phase as signalPhase} from './roads'
import {Batches} from './batches'
import {MeshBuilder,STONE,METAL,WOOD,UP,PLAIN,GLASS,tint} from './mesh'
import {bridges,divided,clamp,rand,hash,pick,TAU,mix,nearby,ground,roadY,along,length,waterAt,lerpAngle,closest} from './geo'

const dye=60,skin=61,cloth=62,umbrella=63,coat=64,summer=65
const shirts=[0xf3eddb,0x625443,0x396680,0x545a69,0xd9bc8b,0x334352,0xd76043,0xe5ab34,0x2e796a,0x88a3ad,0x61415c,0x9d9a91,0x386079,0x456749,0x963d34,0xdcb09b,0xc7b7ab,0x2e3a43,0x7e4555,0x48545c]
const dark=0x272629,white=0xf1ebdf
export function person(id,q){
  const g=new MeshBuilder(),f=g.frame(0,0,0)
  const r=rand(hash(972,id))
  const female=id%2===1
  const tone=pick([0xf1ba95,0xe8b18e,0xc39477,0xe5b399,0xf1c09b,0xc28a65,0xe7b196,0xf1caad],r)
  const hair=pick([0x3b2720,0x332b28,0x90683f,0xbca284,0x2e241f,0xc3975f,0x6a432a,0x8b7c6d],r)
  const pants=pick([0x566a7a,0x363d45,0x33333a,0x536879,0x6d675b,0x1a2e41,0x34332d,0x897361],r)
  const shoes=pick([0x252728,0x282c32,0x504335,0xc6c4b7,0x94745e,0x1d2122],r)
  const long=id%4!==1
  const n=q?6:10,a=q?4:7
  // Skeleton encoded in mesh material bits, joints move on the GPU in both colour and shadow passes.
  const code=(joint,mat)=>joint*256+mat
  if(q===2){
    f.cylinder(0,.8,0,.162,.695,white,code(0,dye),5,.196)
    f.cylinder(0,1.5,0,.107,.27,tone,code(12,skin),6)
    f.cylinder(0,1.714,0,.121,.102,hair,code(12,cloth),6,.071)
    for(let j=0;j<2;j++){
      f.cylinder(0,.071,(j?1:-1)*.086,.064,.526,pants,code(j+3,cloth),4,.076)
      f.cylinder(0,.473,(j?1:-1)*.084,.079,.45,pants,code(j+1,cloth),4,.099)
    }
    return g.data()
  }
  const shoulder=female?.168:.193,hip=female?.161:.169
  f.lathe(0,0,0,[[.81,.122],[.881,.15],[1.02,.134],[1.16,.117],[1.346,.144],[1.43,.154],[1.474,.139],[1.509,.097],[1.536,.055]],white,code(0,dye),n,shoulder/.14)
  f.lathe(0,0,0,[[.812,.117],[.846,.141],[.966,.134],[.995,.096]],pants,code(0,cloth),n,hip/.133)
  f.cylinder(0,1.47,0,.065,.157,tone,code(0,skin),n)
  f.sphere(.018,1.659,0,.117,.145,.106,tone,code(12,skin),n,a)
  f.sphere(-.012,1.735,0,.131,.105,.117,hair,code(12,cloth),n,a)
  if(female){
    f.sphere(-.083,1.612,0,.071,.166,.125,hair,code(12,cloth),n,a)
    if(id%3===0)f.sphere(-.141,1.699,0,.069,.077,.067,hair,code(12,cloth))
  }
  if(!q){
    f.sphere(.124,1.648,0,.025,.034,.023,tone,code(12,skin),7,4)
    f.box(.117,1.601,0,.018,.009,.048,0x844e43,code(12,cloth))
    for(let s of [-1,1]){
      f.sphere(-.009,1.65,.107*s,.023,.034,.014,tone,code(12,skin),6,4)
      f.sphere(.122,1.68,s*.045,.012,.011,.009,0x352e2b,code(12,cloth),6,4)
      f.box(.122,1.707,.046*s,.014,.009,.049,hair,code(12,cloth))
      if(id%4===2)f.box(.13,1.678,.053*s,.026,.053,.085,0x252427,code(12,cloth))
    }
    if(id%4===0){
      f.sphere(-.016,1.761,0,.139,.086,.13,white,code(12,dye))
      f.box(.143,1.739,0,.135,.018,.182,white,code(12,dye))
    }
    if(id%3===1){
      f.sphere(-.156,1.238,0,.109,.229,.17,0x604337,code(0,cloth))
      f.sphere(-.227,1.209,0,.071,.143,.129,0x735748,code(0,cloth))
      for(let s of [-1,1])f.beam([-.056,1.474,s*.122],[.104,1.202,s*.111],.023,0x423631,code(0,cloth),5)
    }
    if(id%3===2)f.box(.112,1.267,0,.026,.439,.019,0x5f5d5a,code(0,cloth))
    f.cylinder(0,1.369,0,.167,.12,0xffffff,code(0,coat),9,.154)
    f.sphere(.002,1.757,0,.141,.121,.143,0x363e49,code(12,coat))
    f.cylinder(.079,1.23,.093,.011,.89,0x423b33,code(0,umbrella),6)
    f.lathe(.079,1.931,.093,[[0,.541],[.127,.456],[.216,.24],[.259,.018]],white,code(0,umbrella),10)
  }
  for(let j=0;j<2;j++){
    const s=j===0?1:-1,z=.091*s
    const leg=code(1+j,cloth),shin=code(3+j,cloth),foot=code(5+j,cloth)
    f.cylinder(0,.455,z,.075,.452,pants,leg,n,.093)
    f.cylinder(.004,.104,z,.049,.386,pants,shin,n,.069)
    if(!q){
      f.sphere(0,.49,z,.078,.079,.073,pants,shin,8,4)
      f.sphere(.046,.081,z,.137,.07,.064,shoes,foot,10,5)
      f.box(.042,.032,z,.234,.035,.11,0xd8d6cf,foot)
    }else f.box(.047,.071,z,.224,.113,.121,shoes,foot)
    const zz=(shoulder+.026)*s
    f.beam([0,1.143,zz+s*.032],[0,1.414,zz],.049,white,code(j+7,dye),n,.068)
    f.sphere(0,1.411,zz-s*.009,.073,.078,.071,white,code(j+7,dye),n,a)
    f.cylinder(0,.9,zz+s*.028,.039,.269,long?white:tone,code(j+9,long?dye:skin),n,.051)
    f.sphere(0,.866,zz+s*.027,.048,.076,.043,tone,code(j+9,skin),n,q?3:5)
    if(!q){
      if(s===1&&id%5===3)f.box(.006,.835,zz,.055,.134,.093,0x212833,code(j+9,cloth))
      if(s===-1&&id%4===0){
        f.box(0,.591,zz-.074,.282,.338,.145,0xaf8155,code(j+9,cloth))
        f.beam([.121,.73,zz-.075],[0,.876,zz],.012,0x593d32,code(j+9,cloth))
        f.beam([-.121,.73,zz-.075],[0,.876,zz],.012,0x593d32,code(j+9,cloth))
      }
    }
  }
  return g.data()
}
const walks=[
  // Hand-directed activity at the embankment, theatre foyers, river station and park approaches.
  [[1122,-2296,1214,-2340,1273,-2370,1368,-2419],24],
  [[1151,-2291,1216,-2323,1305,-2366],19],
  [[1215,-2345,1229,-2346,1235,-2354],4],
  [[949,-1737,963,-1744,977,-1751],7],
  [[976,-1703,962,-1732,958,-1743],8],
  [[930,-1711,954,-1725,978,-1737,998,-1749],10],
  [[208,-1837,220,-1809,237,-1775,255,-1740],18],
  [[-22807,-3454,-22802,-3435,-22797,-3410,-22793,-3392],9],
  [[-22797,-3409,-22786,-3408,-22782,-3404],5],
  [[-16445,244,-16432,231,-16419,219,-16391,193],12],
  [[-16426,222,-16434,213,-16456,190],6],
  [[562,-1100,575,-1081,589,-1055],9],
  [[-746,-961,-690,-979,-638,-992,-590,-1009,-546,-1021],19],
  [[-780,-901,-797,-947],9]
]
function segmentList(p,count,seed,walkers,offset=0,w=null){
  const l=length(p)
  if(l<3.9)return
  const r=rand(seed)
  for(let j=0;j<count;j++){
    const v=r(),speed=v>.9?2.68+r()*.97:v<.095?0:1.07+r()*.74
    const t=(j+r()*.88)/count
    const id=Math.floor(r()*10)
    walkers.push({p,w,l,start:t*l,offset:offset+(r()-.5)*(w?.95:2.89),speed,dir:r()<.5?-1:1,rate:r(),id,
      scale:(.86+r()*.156)*(r()<.053?.73:1),shirt:pick(shirts,r),tag:hash(seed,j)})
  }
}
export class People{
  constructor(view,world,grid,traffic){
    this.traffic=traffic;this.people=new BodyGrid();this.states=new Map()
    this.view=view;this.world=world;this.grid=grid;this.batch=new Batches(view)
    this.x=Infinity;this.z=Infinity;this.count=0
  }
  gather(x,z){
    this.x=x;this.z=z
    const walkers=this.walkers=[]
    const crosswalks=this.crosswalks=[]
    const local=nearby(x,z,620)
    for(const tile of local){
      for(const [k,X,Z] of tile.n)if(k===3||k===2)crosswalks.push({x:X,z:Z,k})
      if(!tile.b.length&&tile.w.length<10)continue
      for(const w of tile.w){
        const [k,width,flags,name,p,bridge]=w
        if(divided(name,p)||name==='улица Ласьвинская'&&flags===9)continue
        if(k!==1&&k!==2&&k!==3&&k!==5&&k!==6&&k!==14||flags&4&&(!w.tube||k!==5))continue
        if((Math.abs(p[0]-x)>555||Math.abs(p[1]-z)>555))continue
        const seed=hash(p[0]*10,p[1]*10+k)^hash(p.at(-2)*10,p.at(-1)*10)
        const r=rand(seed)
        const spacing=neighborhood(w)?213:k===6?162:k===14?10:k===5?42:k===1?46:k===2?62:129
        const count=Math.min(13,Math.floor(length(p)/spacing+r()))
        if(!count)continue
        let shift=0
        if(k<=3){
          // Graded viaducts have their own mapped footways. Offsetting
          // pedestrians from a car lane here puts them outside the parapet.
          if(!name||flags&2&&width<5||w.rise||bridges[bridge]?.rise)continue
          const side=flags&1?1:r()<.5?1:-1
          shift=side*(width*.5+(neighborhood(w)?.969:k===3?1.44:1.69))
        }
        segmentList(p,count,seed,walkers,shift,w)
      }
    }
    for(const c of crossings){
      if(Math.hypot(c.a[0]-x,c.a[1]-z)>470)continue
      for(let i=0;i<c.ends[0].length;i++){
        const path=[...c.ends[0][i],...c.a,...c.b,...c.ends[1][1-i]]
        segmentList(path,4,hash(path[0],path[1]),walkers,0,[5,2,0,0,path,-1,'deck'])
      }
    }
    for(const [path,n] of walks)if(Math.hypot(path[0]-x,path[1]-z)<530)segmentList(path,n,hash(path[0],path[1]),walkers)
    const keep=new Map()
    for(const w of walkers)if(this.states.has(w.tag))keep.set(w.tag,this.states.get(w.tag))
    this.states=keep
  }
  put(x,y,z,a,id,color,scale,speed,phase,rate,dist){
    if(dist&&this.view.actor&&!this.view.actor(x,y+1,z,1.81,dist<95?2.51:0))return
    const q=dist>91?2:dist>27?1:0
    const variant=q===2?id%4:id
    const key=q*12+variant
    const batch=this.batch
    let m=batch.entries.get(key)
    if(!m)m=batch.init(key,person(variant,q),q===2?384:142,q<2,true)
    if(batch.add(m,x,y,z,a,color,0,0,scale,phase,speed,rate))this.count++
  }
  // Keep the previous frame's reservations until everyone has moved. This
  // prevents two walkers approaching head-on from stepping through each other.
  occupied(q,old,pad=.025){
    const t=this.traffic
    return t.gates.hits(q,pad+.93)||t.player&&touches(q,t.player,pad+.1)||t.moving.hits(q,pad+.23)||t.parked.hits(q,pad+.05)||
      this.people.hits(q,pad,old)||t.peds.hits(q,pad,old)
  }
  crossingFree(q,road,time){
    const {x,z}=q
    const light=this.crosswalks.find(s=>s.k===3&&(s.x-x)**2+(s.z-z)**2<17**2)
    if(light&&signalPhase(Math.atan2(road.Z-road.z,road.X-road.x),time)!==0)return false
    const danger=b=>{
      if(!b.half||Math.abs(b.y-q.y)>2.29)return false
      const dx=q.x-b.x,dz=q.z-b.z
      const d=dx*b.C+dz*b.S
      return d>0&&d<b.half+2+(b.v||0)*2.17&&Math.abs(dz*b.C-dx*b.S)<b.radius+3.89
    }
    return !(this.traffic.player&&danger(this.traffic.player)||this.traffic.moving.near(x,z,39,danger))
  }
  walk(walker,index,x,z,y,radius,time,dt){
    const {p,l,w,offset,id,rate,scale,shirt,tag}=walker
    const deck=w?.[6]==='deck',bridge=w&&(w[5]>=0||w.rise||w.tube)
    const surface=(u,v)=>deck?passage(u,v)??ground(u,v):bridge?roadY(w,u,v):plazaGround(u,v,ground(u,v))
    const staticHit=q=>deck?passage(q.x,q.z,null,-.25)===null:!bridge&&walkBlocked(index,q.x,q.z,q.y,.248)
    const street=(u,v)=>index.overlaps(u,v,-.095,null,r=>r[0]<=3&&!(r[2]&2))
    let s=this.states.get(tag)
    if(!s){
      // Don't recheck nine rejected spawn points on every frame.
      if(time<walker.retry)return
      // Search along the path for a usable start, including the sidewalk at
      // the end of a car park. Preserve that choice across cell transitions.
      for(let i=0;i<9;i++){
        const u=(walker.start+i*3.91)%l,[a,b,h]=along(p,u,offset)
        if((a-x)**2+(b-z)**2>(radius+45)**2){walker.retry=time+.15;return}
        const q=personBody(a,surface(a,b),b,.282*scale)
        if(staticHit(q)||this.occupied(q,null)||!deck&&!bridge&&(street(a,b)||index.track(a,b,q.y,.73)))continue
        s={u,dir:walker.dir,rate:0,cycle:rate*TAU,pause:0,a:h+(walker.dir<0?Math.PI:0),body:q,passing:0,inRoad:false}
        this.states.set(tag,s)
        break
      }
      if(!s){walker.retry=time+.52+rate*.56;return}
    }
    const prev=s.body
    const distance2=(x-prev.x)**2+(z-prev.z)**2
    if(distance2>(radius+45)**2)return
    if(distance2>72**2&&!s.inRoad&&!s.onRail&&this.view.actor&&!this.view.actor(prev.x,prev.y+1,prev.z,6,2.6)){
      s.credit=(s.credit||0)+dt
      if(s.credit<.123+rate*.064){this.people.put(prev);return}
    }else if(s.credit)s.credit+=dt
    if(s.credit){dt=Math.min(.185,s.credit);s.credit=0}
    const raw=walker.speed
    // Give the player room to pull out, including in reverse. Retain the
    // path coordinate while yielding so returning to it is a walk, not a snap.
    const car=this.traffic.player
    let yielded=0
    if(car?.k===12&&!s.onRail&&Math.abs(car.y-prev.y)<2.35){
      const dx=prev.x-car.x,dz=prev.z-car.z
      const direction=Math.abs(car.v)>.35?Math.sign(car.v):car.intent
      const forward=direction*(dx*car.C+dz*car.S),side=dz*car.C-dx*car.S
      const safe=car.radius+prev.radius+.45
      if(direction&&forward>.05&&forward<car.half+Math.min(13,2.83+Math.abs(car.v)*1.32)&&Math.abs(side)<safe){
        const sign=Math.sign(side)||s.dir
        const ds=Math.min(dt*2.3,.24,safe-Math.abs(side))
        const a=prev.x-car.S*sign*ds,b=prev.z+car.C*sign*ds
        const q=s.temp??personBody(0,0,0,prev.radius)
        q.x=a;q.z=b;q.y=surface(a,b)
        if(!staticHit(q)&&Math.abs(q.y-prev.y)<.35&&!this.occupied(q,prev)&&
          (deck||!index.track(a,b,q.y,.73))&&(deck||bridge||s.inRoad||!street(a,b))&&
          (!bridge||deck||index.overlaps(a,b,-.34,null,r=>r===w))){
          s.temp=prev;s.body=q;yielded=ds
          s.a=lerpAngle(s.a,Math.atan2(car.C*sign,-car.S*sign),1-Math.exp(-dt*14))
          s.rate=0;s.pause=.62;s.stuck=0
        }
      }
    }
    s.pause=Math.max(0,s.pause-dt)
    s.rate+=clamp((s.pause?0:raw)-s.rate,-dt*4.93,dt*2.42)
    const end=s.u+s.dir*s.rate*dt
    if(end<.03||end>l-.03){
      s.dir*=-1;s.pause=.43+rate*1.45;s.rate=0;s.u=clamp(end,.04,l-.04)
    }
    let moved=yielded
    if(!yielded&&s.rate>.001){
      const [X,Z,angle]=along(p,end,offset)
      const tangent=angle+(s.dir<0?Math.PI:0)
      const q=s.temp??personBody(0,0,0,prev.radius)
      let fixed=false,wait=false
      const forward=Math.min(s.rate*dt,.39),step=walker.speed>2?.43:.31
      for(let i=0;i<3;i++){
        const target=i===0?0:i===1?.81:-.81
        const lateral=s.passing+clamp(target-s.passing,-dt*(i?1.59:.59),dt*(i?1.59:.59))
        const ax=X-Math.sin(tangent)*lateral,az=Z+Math.cos(tangent)*lateral
        const dx=ax-prev.x,dz=az-prev.z,r=Math.hypot(dx,dz)
        const t=Math.min(1,forward*(i?1.37:1.09)/(r||1))
        q.x=prev.x+dx*t;q.z=prev.z+dz*t;q.y=surface(q.x,q.z)
        if(staticHit(q)||Math.abs(q.y-prev.y)>.41){fixed=true;continue}
        if(this.occupied(q,prev))continue
        const rail=!deck&&index.track(q.x,q.z,q.y,.73)
        if(rail){
          // Never use a track bed as a virtual sidewalk. A mapped crossing
          // can traverse it once the whole approach is clear.
          const parallel=Math.abs(Math.cos(tangent)*(rail.X-rail.x)+Math.sin(tangent)*(rail.Z-rail.z))>rail.l*.84
          if(parallel||w&&w[0]<=3){fixed=true;continue}
          if(!s.onRail&&this.traffic.rail.approach.hits(q,1.25)){wait=true;break}
        }
        const road=!bridge&&!deck&&street(q.x,q.z)
        if(road&&!s.inRoad&&!s.onRail){
          if(w&&w[0]<=3&&!this.crosswalks.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<6.1)){fixed=true;continue}
          if(!this.crossingFree(q,road,time)){wait=true;break}
        }
        // No jump at a vertex when the outside offset changes direction.
        if(r<step||t>.819)s.u=end
        s.a=lerpAngle(s.a,Math.atan2(dz,dx),1-Math.exp(-dt*10.95))
        s.passing=lateral;s.onRail=!!rail;s.inRoad=!!road
        s.temp=prev;s.body=q;moved=t*r;s.stuck=0
        break
      }
      if(!moved){
        s.stuck=(s.stuck||0)+dt
        if((fixed||s.stuck>.91+rate*1.68)&&!wait){
          s.dir*=-1;s.pause=.33+rate*.27;s.rate=0;s.stuck=0;s.passing=0
        }
      }
    }
    const q=this.people.put(s.body)
    const d=Math.hypot(q.x-x,q.z-z)
    if(d>radius||(d<.4&&Math.abs(q.y-y)<2.1))return
    const speed=moved/Math.max(.001,dt)
    s.cycle+=moved*(raw>2?3.06:3.875/scale)
    this.put(q.x,q.y+.015,q.z,s.a,id,shirt,scale,clamp(speed*.772,0,1.8),s.cycle,rate,Math.hypot(d,q.y-y))
  }
  update(x,z,time,dt,player,options={}){
    const y=this.view.camera.position.y
    const pop=options.people??1
    this.batch.begin();this.count=0
    this.people.clear()
    if(Math.hypot(x-this.x,z-this.z)>109)this.gather(x,z)
    const index=this.grid.get(x,z)
    if(pop&&y-ground(x,z)<357){
      const radius=this.view.high?341:218
      const threshold=this.view.light==='night'?.41:1-(this.view.u?.rain?.value||0)*.56
      for(const walker of this.walkers)if((walker.tag%10000)/10000<=threshold*pop)this.walk(walker,index,x,z,y,radius,time,dt)
      for(const c of this.world.items.values())if(c.level<=1&&c.active)for(const [k,px,pz,a,w,h,tram,roof] of c.active){
        const dist=Math.hypot(px-x,pz-z)
        if(dist>radius||k===3)continue
        const seed=hash(px,pz)
        const r=rand(seed)
        const n=k===4?Math.floor(r()*6):k===1?6:4
        for(let j=0;j<n;j++){
          if(r()>threshold*pop)continue
          const pace=r(),t=time*(.35+.2*pace)+j*7.2
          const u=k===4?(j-2)*1.02:k===1?Math.sin(t)*w*.29:(j-1.5)*w*.19
          const v=k===4?(roof===false?r()*.37-.1:.84+r()*.63):k===1?Math.sin(t*.51+pace*TAU)*h*.331:h*.32
          const X=px+Math.cos(a)*u-Math.sin(a)*v,Z=pz+Math.sin(a)*u+Math.cos(a)*v
          const dir=k===4?a+Math.PI*.5+pace-.5:k===1?a+Math.atan2(.318*Math.cos(t*.51+pace*TAU),Math.cos(t)):a-Math.PI*.5
          const scale=k===2&&j<2?.686:.875+pace*.116
          const cc=k===1?(j%2?0x4087bf:0xd95b38):pick(shirts,r)
          const variant=Math.floor(r()*10),q=personBody(X,ground(X,Z)+(tram?.136:.052),Z,.286*scale)
          const traffic=this.traffic
          if(index.track(X,Z,q.y,tram?.26:.73)||k===4&&index.overlaps(X,Z,.19,null,w=>w[0]<=3)||traffic.player&&touches(q,traffic.player,.05)||traffic.parked.hits(q)||traffic.moving.hits(q)||this.people.hits(q)||walkBlocked(index,X,Z,q.y,.13))continue
          this.people.put(q)
          this.put(X,q.y,Z,dir,variant,cc,scale,k===1?1.75:0,t*(k===1?14:1.6),pace,dist)
        }
      }
    }
    const prev=this.traffic.peds
    this.traffic.peds=this.people;this.people=prev
    if(player?.avatar){
      const p=player.avatar
      this.put(p.x,p.y,p.z,p.a,2,0xe08436,.98,p.speed,p.phase,.42,0)
    }
    this.batch.end()
  }
}
