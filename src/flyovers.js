import {along,ground,length,roadY} from './geo'
import {ASPHALT,STONE,METAL,WHITE,UP} from './mesh'

// Follow the same profile used by the road graph, walking surface and rail
// gates. Preserve bends of the original way when sampling a raised approach.
const concrete=0xaeaca6,shadow=0x666467,rail=0x555d61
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
    const n=Math.ceil((end-start)/(foot?1.9:3.42))
    for(let j=1;j<=n;j++)steps.push(start+(end-start)*j/n)
    if(d>=hi)break
  }
  let old,oldY,oldH,oldD
  const lanes=Math.max(1,flags>>3)
  for(const d of steps){
    const [x,z,a]=along(p,d),y=roadY(w,x,z),h=y-ground(x,z)
    const next=along(p,Math.min(L,d+.015))[2]
    const yaw=a+Math.atan2(Math.sin(next-a),Math.cos(next-a))*.5
    const f=g.frame(x,y,z,yaw)
    if(old&&(deck||Math.max(h,oldH)>.05)){
      const road=(s,t,y,c,m)=>g.quad(old.point(0,y,s),f.point(0,y,s),f.point(0,y,t),old.point(0,y,t),c,m,UP)
      const side=(s,low,high,c,m)=>g.quad(old.point(0,low,s),f.point(0,low,s),f.point(0,high,s),old.point(0,high,s),c,m)
      road(-wd,wd,0,foot?0xaba59d:0x56585b,ASPHALT)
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
      const protectedEdge=deck||Math.max(h,oldH)>.77
      for(const dir of [-1,1]){
        const s=wd*dir
        side(s,-slab,.081,concrete,STONE)
        if(!deck){
          const toe=(f,t)=>f.point(0,-t-.53,dir*(wd+Math.min(1.82,Math.max(0,t)*.294)))
          g.quad(old.point(0,-.39,s),f.point(0,-.39,s),toe(f,h),toe(old,oldH),0x8e8677,STONE)
        }
        if(level>1)continue
        if(!foot)road(s-.34*dir,s-.48*dir,.022,0xebe8d9,WHITE)
        if(protectedEdge){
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
          }else side(r,.35,.668,0xb1b2af,METAL)
        }
      }
      if(level<2&&!foot)for(let i=1;i<lanes;i++){
        const t=width*(i/lanes-.5)
        if(!(flags&1)&&2*i===lanes){
          for(const off of [-.137,.137])road(t+off-.057,t+off+.057,.024,0xf2eada,WHITE)
        }else if(Math.floor((d+oldD)/6.8)%3===0)road(t-.065,t+.065,.024,0xe5dfd3,WHITE)
      }
    }
    old=f;oldH=h;oldY=y;oldD=d
  }
  if(!deck||level>1)return
  if(!foot)for(let d=15;d<L;d+=37){
    const [x,z,a]=along(p,d,-wd+.087)
    lamp(g,x,roadY(w,x,z),z,a)
  }
  // Move each support independently. Reject an entire candidate cap when
  // any part would be on a live railway or in the lower carriageway.
  let last=-20
  for(let d=5;d<L;d+=foot?24:31){
    for(const shift of [0,2,-2,4,-4,6,-6,8,-8,10,-10]){
      const s=d+shift
      if(s<2||s>L-2||s-last<14)continue
      const [x,z,a]=along(p,s),y=roadY(w,x,z),base=ground(x,z)-.45,h=y-slab-base
      if(h<.6)continue
      const f=g.frame(x,base,z,a)
      const hit=[-1,-.5,0,.5,1].some(t=>{
        const [u,,v]=f.point(0,0,wd*.86*t)
        return index.overlaps(u,v,1.46,w,r=>r[5]<0&&(r[0]===7||r[0]===8||r[0]<=4))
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
