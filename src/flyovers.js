import {along,ground,length,roadY,foot as onto} from './geo'
import {ASPHALT,STONE,METAL,WHITE,UP,DECK,STRIPE} from './mesh'

// Follow the same profile used by the road graph, walking surface and rail
// gates. Preserve bends of the original way when sampling a raised approach.
const concrete=0xaeaca6,shadow=0x666467,rail=0x555d61
// Return the same-level neighbour that cuts this edge. Trim both ends of a
// barrier panel as well as its middle, including on tight slip road curves.
// Roads beneath an overpass don't cause holes in the upper parapets.
function neighbour(index,w,x,y,z,pad,allowPath=true,a=null){
  if(!index)return null
  return index.at(x,z,pad+1.36,'roads',s=>{
    const other=s.w,k=other[0]
    if(other===w||k>6&&k!==14||!allowPath&&k>4||other[5]<0&&!other.rise)return false
    const [u,v,d,angle,t]=onto(x,z,s.x,s.z,s.X,s.Z)
    if(d>other[1]*.5+pad)return false
    // A continuation shares the end cut. Don't drop the two parapet panels
    // either side of it just because the paths turn through a tight bend.
    if(a!==null&&Math.abs(w[1]-other[1])<.02&&(w[0]<5)===(k<5)){
      const p=w[4]
      const shared=(X,Z)=>p[0]===X&&p[1]===Z||p.at(-2)===X&&p.at(-1)===Z
      if((k>4||Math.abs(Math.sin(angle-a))<.31)&&(shared(s.x,s.z)||shared(s.X,s.Z)))return false
    }
    // Parallel pavements have a longitudinal traffic barrier. Open it
    // only where there is a real transverse pedestrian crossing.
    if(k>4&&w[0]<5&&a!==null&&Math.abs(Math.sin(angle-a))<.39)return false
    if((t===0||t===1)&&d>other[1]*.5-.13&&a!==null&&Math.abs(Math.sin(angle-a))<.25)return false
    if((t===0||t===1)&&a!==null&&Math.abs(Math.sin(angle-a))<.25&&
      Math.abs((x-u)*(s.X-s.x)+(z-v)*(s.Z-s.z))>.135*s.l)return false
    return Math.abs(roadY(other,u,v)-y)<2.14
  })
}
function inside(index,w,f,prev,s,pad,paths=true){
  const [a,b,c]=prev.point(0,0,s),[x,y,z]=f.point(0,0,s)
  return neighbour(index,w,a,b,c,pad,paths,f.a)||
    neighbour(index,w,x,y,z,pad,paths,f.a)||
    neighbour(index,w,(a+x)*.5,(b+y)*.5,(c+z)*.5,pad,paths,f.a)
}
// At a tile or way boundary both halves must meet on the same cut line.
// Average the two tangents, favouring a continuation over a narrow exit.
function tangent(index,w,p,x,z,d,L){
  const a=along(p,Math.max(0,d-.012))[2],b=along(p,Math.min(L,d+.012))[2]
  if(d>.002&&L-d>.002||!index)return a+.5*Math.atan2(Math.sin(b-a),Math.cos(b-a))
  const sign=d<.002?-1:1
  let best=w[0]===5?-.12:.55,turn=0
  index.at(x,z,.14,'roads',e=>{
    const q=e.w
    if(q===w||q[0]>6||(q[0]<5)!==(w[0]<5)||q[5]<0&&!q.rise)return
    const t=Math.hypot(e.x-x,e.z-z)<.015?1:Math.hypot(e.X-x,e.Z-z)<.015?-1:0
    if(!t)return
    const angle=Math.atan2(t*sign*(e.Z-e.z),t*sign*(e.X-e.x))-a
    const score=Math.cos(angle)-.019*Math.abs(w[1]-q[1])
    if(score>best){turn=Math.atan2(Math.sin(angle),Math.cos(angle));best=score}
  })
  return a+turn*.5
}
export function overpass(g,w,level,index,lamp){
  const [kind,width,flags,,p,bi]=w,deck=bi>=0,foot=kind>=5,L=length(p)
  const lo=deck?0:w.rise[0],hi=deck?L:Math.min(L,w.rise.at(-2))
  if(hi-lo<.02)return
  const wd=width*.5+(foot?.092:.425),slab=foot?.48:.85
  const steps=[lo]
  let d=0
  for(let i=2;i<p.length;i+=2){
    d+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
    if(d<=lo+.005)continue
    const end=Math.min(hi,d),start=steps.at(-1)
    const n=Math.ceil((end-start)/(level>=2?6:foot?1.54:3.09))
    for(let j=1;j<=n;j++)steps.push(start+(end-start)*j/n)
    if(d>=hi)break
  }
  let old,oldY,oldH,oldD
  const lanes=Math.max(1,flags>>3)
  for(const d of steps){
    const [x,z]=along(p,d),y=roadY(w,x,z),h=y-ground(x,z)
    const yaw=tangent(index,w,p,x,z,d,L)
    const f=g.frame(x,y,z,yaw)
    if(old&&(deck||Math.max(h,oldH)>.05)){
      const high=deck||Math.max(h,oldH)>(foot?1.1:3.3)
      const road=(s,t,y,c,m)=>{
        const uv=deck&&!foot?[(oldD-15)/37,s+wd-1.94,(d-15)/37,t+wd-1.94]:null
        g.quad(old.point(0,y,s),f.point(0,y,s),f.point(0,y,t),old.point(0,y,t),c,
          uv?(m===ASPHALT?DECK:STRIPE):m,UP,uv)
      }
      const side=(s,low,high,c,m)=>g.quad(old.point(0,low,s),f.point(0,low,s),f.point(0,high,s),old.point(0,high,s),c,m)
      const across=foot&&neighbour(index,w,(old.x+x)*.5,(oldY+y)*.5,(old.z+z)*.5,-.29,false)
      if(!across)road(-wd,wd,foot?.036:0,foot?0xaba59d:0x56585b,ASPHALT)
      if(deck||Math.max(h,oldH)>.62)g.quad(old.point(0,-slab,wd),f.point(0,-slab,wd),f.point(0,-slab,-wd),old.point(0,-slab,-wd),shadow,STONE,[0,-1,0])
      const stair=!deck&&foot&&Math.abs(oldY-y)/(d-oldD)>.21
      if(stair&&level<2){
        // Short approach paths on pedestrian overbridges represent stair runs.
        const count=Math.ceil(Math.abs(oldY-y)/.17),n=(d-oldD)/count
        for(let i=0;i<count;i++){
          const [u,v,b]=along(p,oldD+(i+.5)*n)
          g.box(u,oldY+(y-oldY)*(i+.5)/count-.077,v,n+.018,.32,wd*2,concrete,STONE,b)
        }
      }
      if(!deck&&high&&Math.min(oldH,h)<=(foot?1.1:3.3)){
        const low=h>oldH?old:f
        low.box(0,-2.02,0,.69,3.88,2*wd,concrete,STONE)
      }
      const protectedEdge=deck||Math.max(h,oldH)>.77||stair
      for(const dir of [-1,1]){
        const s=wd*dir
        if(across)continue
        side(s,-slab,-.013,concrete,STONE)
        if(inside(index,w,f,old,s,.26))continue
        if(!high){
          const toe=(f,t)=>f.point(0,-t-.53,dir*(wd+Math.min(1.82,Math.max(0,t)*.294)))
          g.quad(old.point(0,-.39,s),f.point(0,-.39,s),toe(f,h),toe(old,oldH),0x8e8677,STONE)
        }
        if(level>1)continue
        if(!foot)road(s-.34*dir,s-.48*dir,.022,0xebe8d9,WHITE)
        if(protectedEdge&&!inside(index,w,f,old,s-.1*dir,.46)){
          const r=s-.081*dir
          g.beam(old.point(0,foot?1.16:.74,r),f.point(0,foot?1.16:.74,r),.057,rail,METAL,5)
          f.box(0,foot?.58:.38,r,.108,foot?1.21:.78,.107,rail,METAL)
          if(foot){
            g.beam(old.point(0,.25,r),f.point(0,.25,r),.038,rail,METAL,4)
            if(!level)for(let i=1;i<=4;i++){
              const t=i/5
              const p0=old.point(0,.246,r),p1=f.point(0,.246,r)
              g.box(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t+.456,p0[2]+(p1[2]-p0[2])*t,.041,.912,.041,rail,METAL,yaw)
            }
          }else{
            side(r,.35,.668,0xb1b2af,METAL)
            if(!level){
              side(r-.047*dir,.463,.537,0x737b82,METAL)
              if(Math.floor(d/12)!==Math.floor(oldD/12))f.box(0,.623,r-.083*dir,.081,.124,.056,dir>0?0xff653d:0xfffcdb,METAL)
            }
          }
        }
      }
      if(level<2&&!foot)for(let i=1;i<lanes;i++){
        const t=width*(i/lanes-.5)
        if(inside(index,w,f,old,t,-.43,false))continue
        if(!(flags&1)&&2*i===lanes){
          for(const off of [-.137,.137])road(t+off-.057,t+off+.057,.024,0xf2eada,WHITE)
        }else if(Math.floor((d+oldD)/6.8)%3===0)road(t-.065,t+.065,.024,0xe5dfd3,WHITE)
      }
    }
    old=f;oldH=h;oldY=y;oldD=d
  }
  if(level>1)return
  // On Svetlogorskaya the two carriageways share the central barrier
  // through the fork. Place one rail on the seam, clear of the exit lanes.
  if(kind===1&&width===6.2&&p[0]<p.at(-2)&&p[0]<-10800&&p[0]>-11000&&p[1]<-4500&&p[1]>-4700){
    const [u,v]=p[0]<-10950?[-10974.25,-4582.45]:[-10906.1,-4619.7]
    const [U,V]=p[0]<-10950?[-10906.1,-4619.7]:[-10831.55,-4660.15]
    let prev
    for(let j=0;j<=30;j++){
      const x=u+(U-u)*j/30,z=v+(V-v)*j/30
      const f=g.frame(x,roadY(w,x,z)+.038,z,Math.atan2(V-v,U-u))
      if(prev){
        g.quad(prev.point(0,.282,0),prev.point(0,.692,0),f.point(0,.692,0),f.point(0,.282,0),0xbcbcb5,METAL)
        g.beam(prev.point(0,.72,0),f.point(0,.72,0),.059,rail,METAL)
        for(const s of [-.35,.35])g.quad(prev.point(0,.033,s-.069),prev.point(0,.033,s+.069),f.point(0,.033,s+.069),f.point(0,.033,s-.069),0xefeada,WHITE,UP)
      }
      f.box(0,.36,0,.11,.79,.141,rail,METAL)
      prev=f
    }
  }
  if(!foot)for(let d=lo+15;d<hi;d+=37){
    const [x,z,a]=along(p,d,-wd+.087)
    const y=roadY(w,x,z)
    if((deck||y-ground(x,z)>1.3)&&!neighbour(index,w,x,y,z,.39))lamp(g,x,y,z,a)
  }
  // Move each support independently. Reject an entire candidate cap when
  // any part would be on a live railway or in the lower carriageway.
  let last=-20
  for(let d=lo+5;d<hi;d+=foot?24:31){
    for(const shift of [0,2,-2,4,-4,6,-6,8,-8,10,-10]){
      const s=d+shift
      if(s<lo+2||s>hi-2||s-last<14)continue
      const [x,z,a]=along(p,s),y=roadY(w,x,z),base=ground(x,z)-.45,h=y-slab-base
      if(h<(deck?.6:foot?1:2.8))continue
      const f=g.frame(x,base,z,a)
      const hit=[-1,-.5,0,.5,1].some(t=>{
        const [u,,v]=f.point(0,0,wd*.86*t)
        return index.overlaps(u,v,1.57,w,r=>r[5]<0&&(r[0]===7||r[0]===8||r[0]<=6&&roadY(r,u,v)<y-1.91))
      })
      if(hit)continue
      last=s
      const half=wd*.46
      for(const t of foot?[0]:[-half,half]){
        f.box(0,h*.5,t,foot?.63:1.26,h,foot?.79:1.18,0x999389,STONE)
        f.box(0,.42,t,foot?.96:1.66,.85,foot?1.16:1.68,0x797571,STONE)
      }
      f.box(0,h-.26,0,foot?.86:1.56,.55,wd*1.91,concrete,STONE)
      break
    }
  }
}
