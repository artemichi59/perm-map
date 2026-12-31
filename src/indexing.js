import {nearSpan,floor as krasavinskyFloor} from './krasavinsky'
import {stadiumStep} from './stadium-plan'
import {facultySteps} from './nevsky-plan'
import {nearEntry,entryFloor} from './bravo-plan'
import {openCanopy,stationsAt} from './forecourts'
import {landingFloor,nearPier} from './landing'
import {campusOpening} from './campus-plan'
import {portalID,throughPortal} from './zakam-plan'
import {parkFences} from './park-layout'
import {plazaGround,civicArea} from './precincts'
import {tubeAt,underground} from './tunnel-plan'
import {passage} from './crossings'
import {bridges,bounds,inArea,closest,foot,nearestRoad,nearby,ground,waterAt,roadY,clamp} from './geo'
// 40-m buckets for local queries. Buildings, road segments and lines share the same metric space.
const step=40
const key=(i,j)=>i+j*4096
export class StreetIndex{
  constructor(tiles,box=null){
    this.map=new Map();this.tiles=tiles
    this.structures=[];this.lines=[]
    const push=(a,obj,k)=>{
      if(box&&(a[0]>box[2]||a[1]>box[3]||a[2]<box[0]||a[3]<box[1]))return
      const dx=k==='roads'?obj.w[1]/2:0
      for(let i=Math.floor((a[0]-dx)/step);i<=Math.floor((a[2]+dx)/step);i++)for(let j=Math.floor((a[1]-dx)/step);j<=Math.floor((a[3]+dx)/step);j++){
        const id=key(i,j)
        if(!this.map.has(id))this.map.set(id,{houses:[],roads:[],walls:[],water:[]})
        this.map.get(id)[k].push(obj)
      }
    }
    if(!box||box[0]<1142&&box[2]>944&&box[1]<-415&&box[3]>-567){
      for(const [i,p] of parkFences.entries()){
        // Flight, approach and ground contact use the same geometry. Only real
        // buildings join the list of accessible rooftops and addresses.
        const pad=[-2000000000-i,9,1,[64,36,32,26,61,42][i],0,p,0,0,0,0]
        pad.box=bounds(p)
        push(pad.box,pad,'houses')
      }
    }
    for(const c of tiles){
      for(const q of stationsAt(c.x,c.z)){
        if(q.x<c.x||q.z<c.z||q.x>=c.x+512||q.z>=c.z+512)continue
        for(const pad of q.obstacles)push(pad.box,pad,'houses')
      }
      for(const b of c.b){
        if(b[1]===15||openCanopy(b[0]))continue
        const bb=b.box||(b.box=bounds(b[5]))
        if(box&&(bb[0]>box[2]||bb[1]>box[3]||bb[2]<box[0]||bb[3]<box[1]))continue
        this.structures.push(b);push(bb,b,'houses')
      }
      for(const s of c.s)if(s[0]===1)push(bounds(s[2]),s,'water')
      for(const w of c.w){
        if(w[0]>=12&&w[0]!==14&&w[0]!==17&&w[0]!==18&&w[0]!==19||w[2]&4&&!w.tube)continue
        const p=w[4],kind=w[0]===17||w[0]>8&&w[0]<12?'walls':'roads'
        if(kind==='walls'&&w[0]!==17&&civicArea((p[0]+p.at(-2))*.5,(p[1]+p.at(-1))*.5))continue
        let x=p[0],z=p[1],d=0
        for(let i=2;i<p.length;i+=2){
          const X=p[i],Z=p[i+1],l=Math.hypot(X-x,Z-z)
          if(l<.01)continue
          const item={x,z,X,Z,w,d,l,index:i}
          const bb=[Math.min(x,X),Math.min(z,Z),Math.max(x,X),Math.max(z,Z)]
          push(bb,item,kind)
          if(!box||bb[0]<=box[2]&&bb[1]<=box[3]&&bb[2]>=box[0]&&bb[3]>=box[1])this.lines.push(item)
          x=X;z=Z;d+=l
        }
      }
    }
  }
  at(x,z,r,k,fn){
    const i0=Math.floor((x-r)/step),j0=Math.floor((z-r)/step)
    const i1=Math.floor((x+r)/step),j1=Math.floor((z+r)/step)
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const bucket=this.map.get(key(i,j))
      if(bucket)for(const el of bucket[k])if(fn(el))return el
    }
    return null
  }
  house(x,z,r=0,skip=null,y=null){
    return this.at(x,z,r,'houses',b=>{
      if(b===skip)return false
      const a=b.box
      if(x<a[0]-r||x>a[2]+r||z<a[1]-r||z>a[3]+r)return false
      if(x< -2245&&x> -2761&&z< -785&&z> -1045&&campusOpening(b[0],x,z,r,y))return false
      if(b[0]===portalID&&(y===null||y<21.29)&&throughPortal(x,z,r))return false
      if(inArea(b[5],b[6],x,z))return true
      if(!r)return false
      if(closest(b[5],x,z,true)[2]<r)return true
      return !!b[6]&&b[6].some(h=>closest(h,x,z,true)[2]<r)
    })
  }
  water(x,z){return landingFloor(x,z)!==null?null:this.at(x,z,0,'water',s=>inArea(s[2],s[3],x,z))}
  closest(x,z,r=25,allow=w=>w[0]<5,k='roads'){
    let min=r,best
    this.at(x,z,r,k,s=>{
      if(!allow(s.w))return
      const [a,b,d,angle,t]=foot(x,z,s.x,s.z,s.X,s.Z)
      if(d<min){min=d;best={x:a,z:b,d,a:angle,w:s.w,dist:s.d+s.l*t,t,s}}
    })
    return best
  }
  overlaps(x,z,pad=0,ignore=null,allow=w=>w[0]<5){
    return this.at(x,z,pad,'roads',s=>s.w!==ignore&&allow(s.w)&&foot(x,z,s.x,s.z,s.X,s.Z)[2]<s.w[1]*.5+pad-.1)
  }
  // Clearance from a moving tram or train, measured from the track centre.
  // A grade-separated path is usable even where its plan intersects a track.
  track(x,z,y,pad=0){
    return this.at(x,z,2.6+pad,'roads',s=>{
      const w=s.w
      if(w[0]!==7&&w[0]!==8)return false
      const [a,b,d]=foot(x,z,s.x,s.z,s.X,s.Z)
      return d<(w[0]===8?2.025:2.409)+pad&&Math.abs(roadY(w,a,b)-y)<2.49
    })
  }
  surface(x,z,ref=null,bridge=true,walk=true){
    let y=ground(x,z)
    if(!bridge)return y
    if(nearSpan(x,z)){
      const deck=krasavinskyFloor(x,z,ref,walk)
      if(deck!==null)return deck
    }
    if(ref!==null&&ref<y-1.1){
      const t=tubeAt(x,z)
      if(t){
        const floor=underground(t,x,z,ref)
        if(floor!==null)return floor
      }
    }
    let lip=null
    this.at(x,z,1,'roads',s=>{
      const w=s.w
      if(w[5]<0&&!w.rise||w[0]===7||!walk&&w[0]>4)return
      const f=foot(x,z,s.x,s.z,s.X,s.Z)
      const edge=w.rise||bridges[w[5]]?.rise?w[0]<=4?.4:.13:w[0]<4?2.4:.18
      if(f[2]>w[1]*.5+edge)return
      const alt=roadY(w,x,z)
      if(alt<=y||ref!==null&&alt>=ref+1.65&&alt>=y+.98)return
      // Do not extend the flat top of a ramp or stair landing a whole
      // half-width over the next segment. Only keep the rounded end as
      // a fallback for the small outside wedge of a bend.
      if((w.rise||bridges[w[5]]?.rise)&&(f[4]===0&&s.index===2||f[4]===1&&s.index===w[4].length-2)&&
         Math.abs((x-f[0])*(s.X-s.x)+(z-f[1])*(s.Z-s.z))>.105*s.l){
        lip=Math.max(lip??alt,alt)
        return
      }
      y=alt
    })
    if(lip!==null&&y===ground(x,z))y=lip
    if(walk&&nearPier(x,z))return landingFloor(x,z)??y
    if(walk&&x> -16731&&x< -16711&&z> -196&&z< -175)return facultySteps(x,z,y,ground(-16718.6,-190.05))
    if(walk&&x> -16589&&x< -16565&&z>151&&z<173)return stadiumStep(x,z,y)
    if(walk&&nearEntry(x,z))return entryFloor(x,z,y)
    return walk?Math.max(plazaGround(x,z,y),passage(x,z,ref)??y):y
  }
}
export class LocalGrid{
  constructor(){this.x=-1e6;this.z=0}
  get(x,z){
    if(Math.hypot(x-this.x,z-this.z)>202){
      this.x=x;this.z=z
      this.index=new StreetIndex(nearby(x,z,780),[x-535,z-535,x+535,z+535])
    }
    return this.index
  }
}
