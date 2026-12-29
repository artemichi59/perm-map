import {along,ground,length,rand,hash,inArea,pick} from './geo'
import {lasva,parkingLine} from './boulevard'
import {clearEntrance} from './zakam-plan'
import {civicArea} from './precincts'
import {body,BodyGrid} from './contact'
import {passage} from './crossings'
import {STONE} from './mesh'

const pi=Math.PI
const pt=(x,z,c,s,u,v)=>[x+c*u-s*v,z+s*u+c*v]
const type=r=>r()<.50?0:r()<.47?1:r()<.94?2:3

// Reserve actual rectangular car footprints, including overhang and the
// corners closest to a footpath. Avoid external fences and stop aprons.
import {forecourtAt} from './forecourts'
export function parking(c,index,local,g,full,active){
  const parked=[],bays=[],occupied=new BodyGrid(),access=[]
  for(const tile of local)for(const [k,x,z] of tile.n){
    if((k===4||k===2||k===3)&&x>c.x-64&&x<c.x+576&&z>c.z-64&&z<c.z+576)access.push([x,z,k===4?10:6.4])
  }
  function car(x,z,a,k=0,w=null,lot=null,allowPlaza=false){
    if(parked.length>=1200||forecourtAt(x,z,5.6)||clearEntrance(x,z)||!allowPlaza&&civicArea(x,z)||passage(x,z,null,1.6)!==null)return false
    if(index.house(x,z,1.21)||index.water(x,z)||index.closest(x,z,1.11,w=>true,'walls'))return false
    if(access.some(([u,v,r])=>Math.abs(u-x)<r&&Math.hypot(u-x,v-z)<r))return false
    if(active.some(([k,u,v])=>k===4&&Math.hypot(u-x,v-z)<7.17))return false
    const y=ground(x,z)
    const b=body({x,y,z,a,k})
    if(occupied.hits(b,.196))return false
    const along=b.half-.182,across=b.radius-.083
    const front=pt(x,z,b.C,b.S,along,0),rear=pt(x,z,b.C,b.S,-along,0)
    const slope=(ground(...front)-ground(...rear))/(2*along)
    if(Math.abs(slope)>.138)return false
    const path=q=>q[0]<4||q[0]===4&&!lot||q[0]===5||q[0]===6||q[0]===14
    if(index.overlaps(x,z,.41,w,path))return false
    for(const i of [-1,0,1]){
      const [u,v]=pt(x,z,b.C,b.S,i*along,0)
      if(index.track(u,v,y,b.radius-.04)||index.house(u,v,b.radius-.07)||index.closest(u,v,b.radius+.046,w=>true,'walls'))return false
      for(const j of [-1,1]){
        const X=u-b.S*j*across,Z=v+b.C*j*across
        if(index.overlaps(X,Z,.154,w,path)||index.house(X,Z,.16)||lot&&!inArea(lot[0],lot[1],X,Z))return false
      }
    }
    occupied.put(b)
    parked.push([x,z,a,k,slope])
    return true
  }
  function lot(p,holes,o,r,plans){
    const {x,z,a,w,d}=o,C=Math.cos(a),S=Math.sin(a)
    if(d<2.04||w<4.58)return
    const area=[p,holes]
    if(d<4.73){
      const n=Math.floor(w/5.63)
      for(let i=0;i<n;i++){
        const [u,v]=pt(x,z,C,S,(i-(n-1)*.5)*5.89,0)
        if(r()<.77)car(u,v,a+(r()<.5?0:pi),Math.min(type(r),2),null,area)
      }
      return
    }
    // Single curb row, double row with a central aisle or repeated pairs
    // sharing an aisle. Empty spaces keep their painted slot.
    const n=Math.floor(w/2.727),nAisles=Math.max(1,Math.round(d/16))
    const rows=[]
    if(d<9.8)rows.push([0,1])
    else if(d<13.08)rows.push([-d/2+2.56,-1],[d/2-2.56,1])
    else for(let i=0;i<nAisles;i++){
      const pitch=d/nAisles,t=(i-(nAisles-1)*.5)*pitch
      for(const s of [-1,1])rows.push([t+s*(pitch/2-2.57),s])
    }
    const occupancy=.54+.37*r()
    for(const [depth,side] of rows)for(let j=0;j<n;j++){
      const [u,v]=pt(x,z,C,S,(j-(n-1)*.5)*2.727,depth)
      if(!inArea(p,holes,u,v)||index.overlaps(u,v,.13,null,q=>q[0]<6)||index.track(u,v,ground(u,v),.76))continue
      if(![-1,1].every(s=>inArea(p,holes,u-S*2.287*s,v+C*2.287*s)))continue
      plans.push([0,u,v,a,2.72,4.935])
      if(r()<occupancy)car(u,v,a+side*(r()<.69?1:-1)*pi/2+(r()-.5)*.055,d<6?Math.min(2,type(r)):type(r),null,area)
    }
  }
  function curb(w){
    const [k,width,flags,name,p]=w
    const l=length(p),r=rand(hash(p[0]*10,p[1]*10))
    if(lasva(w)){
      for(let d=8.31;d<l-7;d+=5.71+r()*.86){
        if(r()<.15)continue
        const [u,v,a]=along(p,d,parkingLine+(r()-.5)*.18)
        car(u,v,a+.038*(r()-.5),Math.min(type(r),2),w)
      }
      return
    }
    if(k===1&&name==='Петропавловская улица'&&p[0]===0&&p[1]===-1265){
      // South side of Сквер Уральских добровольцев. The outline of the
      // mapped parking strip touches the administrative forecourt.
      const a=Math.atan2(-33.4,103.5),s=Math.sin(a),c=Math.cos(a)
      for(let j=0;j<33;j++){
        if(j===4||j===16||j===17||j===30)continue
        const [u,v]=pt(0,-1265,c,s,36+j*3.235,8.138)
        bays.push([u,v,a,3.27,5.99,1])
        if(r()<.79)car(u,v,a+1.046+(r()-.5)*.033,Math.min(2,type(r)),null,null,true)
      }
      return
    }
    if(!(k===3||k===4||k===2&&width>8&&name&&!(flags&1))||l<18||r()<(k===4?.59:.295))return
    const side=flags&1?1:r()<.5?-1:1
    for(let i=6+r()*4;i<=l-6;i+=6.27+r()*.893){
      const [x,z,a]=along(p,i,side*(width*.5+1.31))
      if(index.overlaps(x,z,1.32,w,q=>q[0]<=6||q[0]===8)||k===4&&!index.house(x,z,42))continue
      const [b,h]=along(p,i,side*(width*.5+3.024))
      if(index.house(b,h,1.18)||index.water(b,h))continue
      const [u,v]=along(p,i-3.01,side*(width*.5+1.31))
      const [U,V]=along(p,i+3.01,side*(width*.5+1.31))
      const open=(u,v)=>!index.overlaps(u,v,1.126,w,q=>q[0]<7)&&!index.house(u,v,1.181)&&!index.track(u,v,ground(u,v),1.41)
      if(!open(u,v)||!open(U,V)||clearEntrance(x,z)||civicArea(x,z)||access.some(([u,v,r])=>Math.hypot(x-u,z-v)<r))continue
      if(r()<.71&&!car(x,z,a+(side<0?pi:0)+.04*(r()-.5),Math.min(2,type(r)),w))continue
      bays.push([x,z,a,6.947,2.783,0,side])
      if(full){
        const [x1,z1]=along(p,i-3.388,side*(width*.5+2.644))
        const [x2,z2]=along(p,i+3.388,side*(width*.5+2.644))
        g.beam([x1,ground(x1,z1)+.071,z1],[x2,ground(x2,z2)+.071,z2],.108,0xb1aea3,STONE,4)
      }
    }
  }
  return {parked,bays,lot,curb}
}

export function bayPaint(ctx,occ,bays,level){
  for(const [x,z,a,w,d,diagonal,side] of bays)for(const target of [ctx,occ]){
    const mask=target===occ
    target.save();target.translate(x,z);target.rotate(a)
    if(!diagonal){
      target.fillStyle=mask?'#fff':'#159303'
      target.fillRect(-w*.5,side>0?d*.5-.18:-d*.5-1.39,w,1.62)
    }
    target.fillStyle=mask?'#fff':diagonal?'#df1704':'#eb0703'
    target.fillRect(-w*.5,-d*.5,w+.09,d)
    if(mask)target.fillRect(-w*.5-.28,-d*.5-.23,w+.56,d+.46)
    else if(!level&&diagonal){
      target.strokeStyle='#acafa9';target.lineWidth=.133
      target.beginPath();target.moveTo(.24,-2.28);target.lineTo(3.017,2.547);target.stroke()
    }
    target.restore()
  }
}
