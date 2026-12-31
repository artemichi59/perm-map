import {paddock} from './moto-park'
import {raceSurface,courseTile,refineCourse,trackTurf} from './circuits'
import {nearPier} from './landing'
import {floodplain} from './mulyanka-plan'
import {shorePatch,riversidePlants,silt} from './mulyanka'
import {bankTile,bankTerrain,nearBank} from './kama-steps'
import {eastCampus,campusTile,campusTreeConflict} from './campus-plan'
import {campusPaving,campusTrees} from './campus'
import {bankCell,refine} from './krasavinsky'
import {patchGrid} from './terrain-detail'
import {tubeTile,refineTube,cutTube,roadTube,insideSeam} from './tunnel-plan'
import {quayTile,quayDetail,artTile,pavilionDetail} from './river-port-plan'
import {northTile,northTerrain,detailedStair} from './north-bank-plan'
import {riverGreen,clearQuay} from './north-bank'
import {stadiumPaint} from './stadium'
import {memorialPaint,memorialGarden} from './memorial'
import {bankPaint} from './kirov-bank'
import {forecourtPaint} from './forecourts'
import {plantGeometry} from './forest'
import {field,inMeadow} from './kurya'
import {lasva,plantBoulevard} from './boulevard'
import {parkPads,wheel} from './park-layout'
import {lanePaint} from './markings'
import {irbitPoint,irbitName} from './street-types'
import {civicSquares,civicArea} from './precincts'
import {crossings,passage} from './crossings'
import { divided, ground, T, hash, rand, clamp, pick, length, along, nearestRoad, waterLevel, foot, bounds, center, contains, TAU, bridgeY, roadY } from './geo'
import { UP, WOOD, METAL, STONE, LIGHT, ASPHALT, WHITE, ROOF, MeshBuilder, tint } from './mesh'

function path(ctx,p,close=false) {
  ctx.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
  if(close)ctx.closePath()
}
function polygon(ctx,p,holes){
  ctx.beginPath()
  path(ctx,p,true)
  if(holes) for(const h of holes)path(ctx,h,true)
}
function stroke(ctx,p,w,color) {
  ctx.beginPath();path(ctx,p);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
}
function dot(ctx,x,z,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,z,r,0,TAU);ctx.fill()
}
function clipped(p,x,z){
  for(let i=0;i<p.length;i+=2){
    if(p[i]>=x-44&&p[i]<=x+T+44&&p[i+1]>=z-44&&p[i+1]<=z+T+44)return false
  }
  const b=bounds(p)
  return b[0]>x+T+44||b[1]>z+T+44||b[2]<x-44||b[3]<z-44
}
const paved='#01f701',road='#fa0000',concrete='#707301'
const styles={1:'#220000',2:'#d11400',3:paved,4:'#07080b',5:'#16018e',6:'#2901cf',7:'#0800ff',8:'#03030c',9:'#000001',10:'#030302',11:'#653006',12:'#010101',13:'#0f00cc',14:'#050400',15:paved,16:'#e41600',17:'#020202',18:'#0e0021'}
const order=[10,11,17,12,14,3,9,16,7,4,5,6,18,8,2,1,13,15]
// Local paved forecourts missing from the area features. Dimensions in the façade frame.
export const squares=[
  ...civicSquares,...parkPads,
  [-145.01,-1589.04,-.306,-15.3,-1.78,49.4,11.86],
  [-145.01,-1589.04,-.306,4.245,12,9.611,28.93],
  [-22744,-3422,.21,-47,9,40,80],[-22744,-3422,.21,-24.5,-20,38,33],
  [-16393.5,253,2.39,0,46.1,41,16.8],[-16393.5,253,2.39,0,82,22.2,43.4,1],
  [937,-1780,-.479,0,51,47,42],[937,-1780,-.479,0,85,13,39],
  [1195.4,1017,1.542,0,54,39,42],
  [284.25,-1834,-.472,-42,0,5.5,26],[284.25,-1834,-.472,0,26,90,20],
  [1271.2,-2307,-.486,-18,19.83,44.3,16.7],
  [2455,-2149,-.47,4,16,25,16],[2718,-2309,-.48,-2,65,40,15]
]
import {estatePaths,estate,localEstate} from './zakam-plan'
import {nevskyTile,teterevPool} from './nevsky-plan'
import {squarePaint,waterline} from './nevsky'
import {shoppingCourt} from './bravo'
import {bayPaint} from './parking'
function pavements(ctx,occ,x,z){
  for(const [u,v,a,m,n,w,h,walk] of squares){
    if(Math.abs(u-x-256)>442||Math.abs(v-z-256)>442)continue
    for(const cx of [ctx,occ]){
      cx.save();cx.translate(u,v);cx.rotate(a);cx.translate(m,n)
      cx.fillStyle=cx===occ?'#fff':walk?'#059903':paved
      cx.fillRect(-w/2,-h/2,w,h)
      if(cx===ctx){
        cx.strokeStyle='#7c8203';cx.lineWidth=.54
        cx.strokeRect(2-w/2,2-h/2,w-4,h-4)
        cx.lineWidth=.19
        for(let i=1;i<=4;i++)cx.strokeRect(-w/2+i*w/5,-h/2,0.02,h)
      }else{
        cx.lineWidth=4;cx.strokeStyle='#fff';cx.strokeRect(-w/2,-h/2,w,h)
      }
      cx.restore()
    }
  }
}
function surfaces(ctx,occ,x,z,streets,level){
  const light=new OffscreenCanvas(256,256)
  const lamps=light.getContext('2d')
  lamps.fillStyle='#000';lamps.fillRect(0,0,256,256)
  lamps.scale(.5,.5);lamps.translate(-x,-z)
  lamps.globalCompositeOperation='lighter'
  for(const [cx,cz,r,t] of streets.pools){
    const alpha=r<9?.29:r<11?.48:.73
    const tone=t===1?'0,247,0':t===2?'0,0,255':'255,0,0'
    const g=lamps.createRadialGradient(cx,cz,0,cx,cz,r)
    g.addColorStop(0,'rgba('+tone+','+alpha+')')
    g.addColorStop(.39,'rgba('+tone+','+alpha*.611+')')
    g.addColorStop(1,'rgba('+tone+',0)')
    dot(lamps,cx,cz,r,g)
  }
  streets.lighting=light.transferToImageBitmap()
  for(const [kind,cx,cz,a,w,h] of streets.plans){
    for(const c of [ctx,occ]){
      c.save()
      c.translate(cx,cz);c.rotate(a)
      if(kind===3){
        c.fillStyle=c===occ?'#fff':'#7b4903'
        c.fillRect(-1.61,-h*.5,w+2,h)
      }else if(c===occ){
        c.fillStyle='#fff'
        c.fillRect(-w*.5-.3,-h*.5-.3,w+.6,h+.6)
      }else if(kind===1){
        c.strokeStyle='#e0dfdc';c.lineWidth=.292
        c.fillStyle=w>32?'#010308':'#2923b4'
        c.fillRect(-w*.5,-h*.5,w,h)
        c.strokeRect(-w*.44,-h*.44,w*.88,h*.88)
        c.beginPath()
        c.arc(0,0,Math.min(w,h)*.152,0,TAU);c.stroke()
        stroke(c,[0,-h*.44,0,h*.44],.28,'#e0dfdc')
        for(const s of [-1,1])c.strokeRect(w*.44*s,-h*.225,-s*w*.17,h*.45)
      }else if(kind===2){
        c.fillStyle='#1402c9';c.fillRect(-w*.5,-h*.5,w,h)
      }else if(level===0){
        c.lineWidth=.19;c.strokeStyle='#d2c8ba'
        c.strokeRect(-w*.5,-h*.5,w,h)
      }
      c.restore()
    }
  }
  bayPaint(ctx,occ,streets.bays,level)
  for(const [cx,cz,a] of streets.parked){
    ctx.save();ctx.translate(cx,cz);ctx.rotate(a)
    ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#00000061';ctx.fillRect(-2.41,-1.06,4.82,2.12)
    ctx.restore()
    dot(occ,cx,cz,2.75,'#fff')
  }
  for(const [px,pz] of streets.active.map(item=>item.slice(1,3)))dot(occ,px,pz,4.12,'#fff')
}
export function terrainMesh(c,level,m){
  const {x,z}=c
  const shore=z===-2048&&(x===-1024||x===-512)
  const spillway=z===-12800&&x>=5120&&x<=6144
  const coast=bankTile(c),north=northTile(c),quay=quayTile(c)
  const delta=floodplain(x/T,z/T)
  const grid=(coast||north)&&level<2?4:spillway?(level<2?4:level===2?8:16):level===3&&!delta?32:shore&&level<2?4:16
  const points=T/grid
  m.reserve((points+1)**2*4,points*points*6)
  const tube=level<2?tubeTile(c):null
  const course=level<2&&courseTile(c)
  const lawns=courseTile(c)||c.s.some(s=>s[0]===18)
  const detail=course?refineCourse:tube?(x,z)=>refineTube(tube,x,z):north&&level<2?detailedStair:quay&&level<2?quayDetail:artTile(c)&&level<2?pavilionDetail:delta?shorePatch:bankCell(c)&&level<2?refine:null,patches=[]
  const vertex=(xx,zz,y=ground(xx,zz),edge=false)=>{
    if(!edge&&north&&level<2)y=northTerrain(xx,zz,y)
    if(coast&&nearBank(xx,zz))y=bankTerrain(xx,zz,y)
    const step=course?1.62:9
    const dx=ground(xx-step,zz)-ground(xx+step,zz),dz=ground(xx,zz-step)-ground(xx,zz+step)
    const r=Math.hypot(dx,dz,2*step)
    m.vertex(xx,y,zz,dx/r,2*step/r,dz/r,(xx-x)/T,(zz-z)/T,lawns?0xffffff-(trackTurf(xx,zz)<<16):0xffffff,0)
  }
  for(let j=0;j<=points;j++)for(let i=0;i<=points;i++){
    const k=m.n
    vertex(x+i*grid,z+j*grid)
    if(i<points&&j<points){
      if(detail&&detail(x+(i+.5)*grid,z+(j+.5)*grid)){
        patches.push([x+i*grid,z+j*grid,k]);continue
      }
      const b=m.i
      b[m.count++]=k;b[m.count++]=k+points+1;b[m.count++]=k+1
      b[m.count++]=k+1;b[m.count++]=k+points+1;b[m.count++]=k+points+2
    }
  }
  if(patches.length)patchGrid(m,vertex,patches,grid,points,detail,course?9:tube?18:quay?22:artTile(c)?10:delta?(level<2?4:2):6,tube?(x,z)=>cutTube(tube,x,z):null)
  // Skirts mask transitions between differently tessellated terrain rings.
  for(let j=0;j<4;j++)for(let i=0;i<points;i++){
    const u=x+(j%2?j===1?T:0:i*grid),v=z+(j%2?i*grid:j===2?T:0)
    const a=u+(j%2?0:grid),b=v+(j%2?grid:0)
    // A vertical skirt at the cell line would hang across a through tunnel.
    if(tube&&insideSeam(tube,(u+a)/2,(v+b)/2))continue
    m.reserve(4,6);m.indices(m.n)
    vertex(u,v);vertex(a,b);vertex(a,b,ground(a,b)-15);vertex(u,v,ground(u,v)-15)
  }
  return {tube,spillway,coast,north,quay}
}
// Keep the occupancy stencil beneath approaches, but only paint their
// ground contacts. Otherwise every flyover leaves a second road below it.
function pavingRuns(list,w){
  if(!w.rise){list.push(w);return}
  const p=w[4],cut=w[0]>4?.7:1.35
  let section=[]
  const flush=()=>{
    if(section.length>2){
      const piece=w.slice()
      piece[4]=section
      list.push(piece)
    }
    section=[]
  }
  for(let i=2;i<p.length;i+=2){
    const a=p[i-2],b=p[i-1],dx=p[i]-a,dz=p[i+1]-b,n=Math.ceil(Math.hypot(dx,dz)/2)
    for(let j=i===2?0:1;j<=n&&n;j++){
      const x=a+dx*j/n,z=b+dz*j/n
      if(roadY(w,x,z)-ground(x,z)<cut)section.push(x,z)
      else flush()
    }
  }
  flush()
}
export function makeGround(c,local,level,m,water,trees,streets,index){
  const {x,z}=c
  const size=[1536,640,192,0][level]
  const {tube,spillway,coast,north,quay}=terrainMesh(c,level,m)
  for(const s of c.s)if(s[0]===1||s[0]===13){
    const [kind,y,p,holes]=s
    const cy=kind===13?(teterevPool(p)?waterline():((x,z)=>ground(x,z)+.18)):y===-300?((x,z)=>ground(x,z)+.3):y/10
    water.polygon(p,holes,cy,0xffffff,kind===13?1:spillway&&y===0?2:0)
  }
  if(!size)return null
  const canvas=new OffscreenCanvas(size,size)
  const ctx=canvas.getContext('2d')
  const testSize=256
  const stencil=new OffscreenCanvas(testSize,testSize)
  const occ=stencil.getContext('2d',{willReadFrequently:true})
  ctx.fillStyle='#000000';ctx.fillRect(0,0,size,size)
  ctx.scale(size/T,size/T);ctx.translate(-x,-z)
  occ.scale(testSize/T,testSize/T);occ.translate(-x,-z)
  occ.lineJoin=ctx.lineJoin=occ.lineCap=ctx.lineCap='round'
  const a=c.s.slice().sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0]))
  for(const [k,h,p,holes] of a){
    polygon(ctx,p,holes)
    ctx.fillStyle=styles[k];ctx.fill('evenodd')
    if(k<9||k===13||k===15||k===16||k===18){
      polygon(occ,p,holes)
      occ.fillStyle='#fff';occ.fill('evenodd')
      occ.strokeStyle='#fff';occ.lineWidth=3;occ.stroke()
    }
    if(k===4&&level<2){
      ctx.lineWidth=.31;ctx.strokeStyle='#dad9d9';ctx.stroke()
    }
  }
  const mulyanka=floodplain(x/T,z/T)
  if(mulyanka)silt(c,ctx)
  const byStation=x<-11898&&x+T>-12520&&z<-5313&&z+T>-5587
  if(byStation){
    polygon(ctx,field)
    ctx.fillStyle='#060010';ctx.fill()
  }
  pavements(ctx,occ,x,z)
  if(x===-12288&&z===-6144){
    ctx.save();ctx.translate(-11938,-5776);ctx.rotate(-.1691)
    ctx.fillStyle='#62810a';ctx.fillRect(-46,1.84,62,2.589)
    ctx.fillStyle='#43600d';ctx.fillRect(-19,3.81,5.03,9.12)
    ctx.fillStyle='#557a06';ctx.fillRect(-19.92,-11.83,8.63,9.8)
    ctx.fillStyle='#940a02';ctx.fillRect(-243,-5.6,184.42,1.416)
    ctx.restore()
    stroke(occ,[...irbitPoint(-41.2,4.68),...irbitPoint(14.2,4.68)],11.74,'#fff')
    stroke(occ,[...irbitPoint(-46,-4.89),...irbitPoint(12,-4.89)],12.86,'#fff')
  }
  const roads=[],buildings=[]
  for(const tile of local){
    for(const w of tile.w){
      if(!(w[2]&6)&&![9,10,11,15].includes(w[0])&&!clipped(w[4],x,z))roads.push(w)
    }
    for(const b of tile.b)if(!clipped(b[5],x,z))buildings.push(b)
  }
  const byType=Array.from({length:20},()=>[])
  for(const w of roads){
    pavingRuns(byType[w[0]],w)
    if(w[0]===7)stroke(occ,w[4],roadY(w,w[4][0],w[4][1])-ground(w[4][0],w[4][1])>.5?21:9.65,'#fff')
    stroke(occ,w[4],w[1]+(w[6]&&w[0]<5?2.16:divided(w[3],w[4])?16:w[0]===17?11:w[0]<4?5.2:2.3),'#fff')
  }
  // Different surface weights blend naturally at T-junctions and angled crossroads.
  for(const k of [12,6,5,14,16,4,3,2,1,13,7,8])for(const [,w,,name,p,,profile] of byType[k]){
    if(k===12){stroke(ctx,p,w+1.4,'#090f16');stroke(ctx,p,w,'#063c61')}
    else if(k===5||k===14||k===16)stroke(ctx,p,w,k===14||k===16?paved:'#14930c')
    else if(k===6)stroke(ctx,p,w,'#0200ad')
    else if(k===7||k===8){
      const embed=k===8&&p[1]<-1160&&p[1]>-1360&&p[0]>-230&&p[0]<190
      stroke(ctx,p,embed?4.23:w+.63,embed?'#886508':k===8?'#791904':'#531928')
    }
    else if(k<=4&&profile)stroke(ctx,p,w+.68,'#24003a')
    else if(k<4&&divided(name,p))stroke(ctx,p,w+(name==='Якутская улица'?2.62:1.2),'#4200b1')
    else if(k<4)stroke(ctx,p,w+(k===3?2.9:4.1),k===3?'#149707':paved)
    else if(k===4)stroke(ctx,p,w+.75,'#706104')
  }
  if(x===-10752&&z===-5120)paddock(ctx,occ)
  if(byType[18].length||byType[19].length)raceSurface(ctx,occ,level,byType,stroke)
  for(const [,,,,p,,strip] of byType[17])stroke(ctx,p,Math.max(2.5,strip+1.7),'#fa0000')
  for(const k of [4,3,2,1,13])for(const [,w,,name,p,,profile] of byType[k]){
    if(profile){
      if(profile&1){
        stroke(ctx,p,w-.34,'#3500d3')
        if(level<2)for(let t of [-.91,.91]){
          const off=[]
          for(let i=0;i<p.length;i+=2){
            const j=Math.max(0,i-2),l=Math.min(i+2,p.length-2)
            const a=Math.atan2(p[l+1]-p[j+1],p[l]-p[j])
            off.push(p[i]-Math.sin(a)*t,p[i+1]+Math.cos(a)*t)
          }
          stroke(ctx,off,.594,'#6500ce')
        }
      }else stroke(ctx,p,w-.065,'#ee000a')
      continue
    }
    if(level<2&&k<4&&!divided(name,p))stroke(ctx,p,w+.41,'#c6bd68')
    if(name==='улица Ласьвинская'&&w===6.396){
      stroke(ctx,p,w,'#ee5800')
      continue
    }
    stroke(ctx,p,w,k===4?'#ca1204':road)
  }
  estatePaths(ctx,occ,x,z)
  if(level<2)lanePaint(m,c,byType,local,index)
  shoppingCourt(ctx,occ,x,z,level)
  if(streets)surfaces(ctx,occ,x,z,streets,level)
  if(nevskyTile(c))squarePaint(ctx,occ,level)
  if(coast){bankPaint(ctx,occ);memorialPaint(ctx,occ)}
  if(x===-16896&&z===0)stadiumPaint(ctx,occ)
  const campus=campusTile(c)
  if(campus)campusPaving(ctx,occ)
  if(north)clearQuay(occ)
  if(tube){
    for(const u of [0,tube.L])dot(occ,...tube.point(u,0),tube.half+5,'#fff')
    if(tube===roadTube){
      stroke(occ,[...tube.point(-6,0),...tube.point(tube.L+6,0)],32,'#fff')
      // The road mask has round caps which otherwise print on the hill.
      ctx.save();ctx.translate(tube.x,tube.z);ctx.rotate(tube.a)
      ctx.fillStyle='#000000'
      for(const u of [0,tube.L-6.55])ctx.fillRect(u,-12.8,6.55,25.6)
      // Merge the southern carriageway into the single exit lane.
      ctx.translate(tube.L,0)
      ctx.fillStyle=road;polygon(ctx,[0,1.63,0,9.19,10,8.54,29.2,5.12,29.2,1.28,10,1.46]);ctx.fill()
      ctx.restore()
    }
  }
  if(artTile(c)){
    dot(occ,225.6,-1943,6.7,'#fff');dot(occ,227,-1925,5,'#fff')
    dot(ctx,227,-1925,4.66,'#d3ce65')
  }
  forecourtPaint(ctx,occ,x,z,streets)
  // A compact occlusion layer supplies contact shadows even beyond the directional maps.
  ctx.globalCompositeOperation='destination-out'
  for(const b of buildings){
    const p=b[5],holes=b[6]
    polygon(occ,p,holes)
    occ.fillStyle='#fff';occ.fill('evenodd')
    occ.strokeStyle='#fff';occ.lineWidth=4.9;occ.stroke()
    polygon(ctx,p,holes)
    ctx.fillStyle='rgba(0,0,0,.18)';ctx.fill('evenodd')
    ctx.strokeStyle='rgba(0,0,0,.105)'
    ctx.lineWidth=Math.min(12,b[3]*.047+2);ctx.stroke()
    ctx.strokeStyle='rgba(0,0,0,.17)';ctx.lineWidth=2.2;ctx.stroke()
    if(level===0){ctx.lineWidth=.67;ctx.strokeStyle='rgba(0,0,0,.21)';ctx.stroke()}
  }
  for(const [k,nx,nz] of c.n)if(k===6)dot(occ,nx,nz,3.35,'#fff')
  for(const pass of crossings){
    if(Math.abs(pass.a[0]-x-256)>340||Math.abs(pass.a[1]-z-256)>340)continue
    stroke(occ,[...pass.a,...pass.b],17,'#fff')
    for(let i=0;i<2;i++)for(const toe of pass.ends[i])stroke(occ,[...toe,...(i?pass.b:pass.a)],15,'#fff')
  }
  if(x<1150&&x+T>1082&&z<-430&&z+T>-457){
    occ.save();occ.translate(wheel.x,wheel.z);occ.rotate(wheel.yaw)
    occ.fillStyle='#fff';occ.fillRect(-25,-7.1,50,14.2);occ.restore()
  }
  for(const tile of local)for(const w of tile.w)if(w[5]>=0&&!clipped(w[4],x,z))stroke(occ,w[4],Math.max(10.72,w[1]+6),'#fff')
  const blocks=occ.getImageData(0,0,testSize,testSize).data
  const canGrow=(u,v)=>blocks[4*(Math.floor((u-x)*.5)+Math.floor((v-z)*.5)*testSize)+3]<68
  function tree(X,Z,k,h,w,col,phase,shadow=true){
    if(nearPier(X,Z)&&(h>2.5||Z>132))return
    if(campus&&campusTreeConflict(X,Z,w*.45))return
    if(X< -16820&&X> -17030&&Z>180&&Z<520){
      const [u,v]=localEstate(X,Z)
      if(Math.abs(u-206.4)<12.6&&v> -73.5&&v< -43)return
    }
    if(byStation&&h>1.96&&inMeadow(X,Z))return
    const y=ground(X,Z)
    if(shadow){
      dot(ctx,X,Z,h*.42,'rgba(0,0,0,.086)')
      if(level<2){
        dot(ctx,X,Z,h*.26,'rgba(0,0,0,.124)')
        dot(ctx,X,Z,h*.11,'rgba(0,0,0,.12)')
      }
    }
    plantGeometry(trees,X,y-.12,Z,k,h,w,col,phase,level)
  }
  if(streets)for(const [cx,cz,a,w,d] of streets.flowers){
    const r=rand(hash(cx,cz))
    const col=pick([0xe55240,0xefb82f,0xeeecc4,0xef8caa,0xce383a,0xb287e4],r)
    for(let i=0;i<Math.min(level===0?196:45,w*d*1.19);i++){
      const px=(r()-.5)*w,pz=(r()-.5)*d
      const X=cx+Math.cos(a)*px-Math.sin(a)*pz,Z=cz+Math.sin(a)*px+Math.cos(a)*pz
      tree(X,Z,7,.512+r()*.27,1.263,pick([0x507e35,0x657d41,0x434e25],r),r(),false)
      tree(X,Z,6,.53+r()*.34,.638+r()*.583,col,r(),false)
    }
  }
  const palette=[0x99a953,0x9da45a,0x8c9954,0x739049,0x809554,0x77934b,0x859447,0x819a65,0x939f5d]
  if(x===-16896&&z===0)memorialGarden(tree,level)
  if(mulyanka)riversidePlants(c,level,tree,canGrow,rand(hash(x,z)^15201))
  if(eastCampus(c))campusTrees(tree)
  if(north)riverGreen(c,tree,index,level)
  const pinePal=[0x53805e,0x598064,0x638762,0x688663]
  // Mature lindens frame the three entrances. Keep sightlines along all
  // three paths, with smaller shrubs against the recessed wings.
  const gardens=x>=-17408&&x<=-16384&&z>=-512&&z<=512
  if(gardens){
    const r=rand(19542)
    for(const side of [-1,1]){
      for(const [u,v,h] of [[17.81,-12.1,14.61],[15.49,-21.9,12.1],[13.79,-6.2,7.86],[23,-20,13.811],[33,-14.9,12.68],[44,-18,14.33],[51.45,-13.84,9.51],[67.56,-16.6,13.16],[80,-18.7,11.8],[21,20.7,12.83],[34.36,18,11.36],[46,24.5,14.4],[57.34,12.5,8.9]]){
        const [u1,v1]=estate(side*(u+r()*.65),v+r()*1.54)
        if(u1<x||v1<z||u1>=x+T||v1>=z+T)continue
        tree(u1,v1,side<0?1:0,h,h*.716,pick(palette,r),r())
        if(level<2&&u>12)tree(u1-1.4,v1+.91,6,1.46,2.89,0x67853c,r(),false)
      }
    }
  }
  const alley=byType[3].filter(lasva)
  for(const w of alley)plantBoulevard(w,tree,level,(u,v)=>u>=x&&u<x+T&&v>=z&&v<z+T,index)
  const forestRoad=byType[1].filter(w=>w[3]==='Якутская улица')
  const inMedian=(u,v)=>forestRoad.length&&forestRoad.some(w=>{
    const p=w[4]
    for(let i=2;i<p.length;i+=2)if(foot(u,v,p[i-2],p[i-1],p[i],p[i+1])[2]<10.4)return true
    return false
  })
  for(const [k,nx,nz,name,h] of c.n)if(k===6&&!civicArea(nx,nz)&&!inMedian(nx,nz)&&passage(nx,nz,null,4)===null){
    const r=rand(hash(nx*10,nz*10)),f=h||7+r()*7
    tree(nx,nz,Math.floor(r()*3),f,f*(.65+r()*.22),pick(palette,r),r())

  }
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const pack=c.d[j*32+(i>>1)]
    const v=(i&1)?pack&15:pack>>4
    const r=rand(hash(x+i*8,z+j*8))
    const inGorky=x+i*8>923&&x+i*8<1260&&z+j*8>-693&&z+j*8<-395&&
      Math.abs(x+i*8-1108+(z+j*8+532)*.534)<183&&Math.abs(z+j*8+532-(x+i*8-1108)*-.49)<128
    const forest=v>=5||inGorky
    const p=inGorky?.984:v/8+(v===0?.112:.125)
    if(r()>p*(level===2?(forest?.35:.63):1))continue
    const u=x+i*8+.3+7.4*r(),s=z+j*8+.3+7.4*r()
    if(!canGrow(u,s))continue
    const region=hash(Math.floor(u/155),Math.floor(s/155))%12
    const pine=inGorky?r()<.11:forest?r()<(region<4?.78:.23):r()<.095
    const type=pine?(r()<.46?3:4):pick([0,1,1,2,5],r)
    const h=(forest?9:5)+r()*(forest?9:7.5)+(pine?2:0)
    const w=h*(pine?.57:.78)*(.85+r()*.35)*(level===2&&forest?1.55:1)
    tree(u,s,type,h,w,pine?pick(pinePal,r):pick(palette,r),r())
    if(level===0&&r()<.23)tree(u+1.6,s-.65,6,1.5+r()*1.05,2.8+r()*1.3,pick(palette,r),r())
  }
  // The low verge runs under the power lines, well short of the tree line.
  // Positive lateral offsets are outside the paired one-way carriageways.
  if(level<2)for(const way of forestRoad){
    const p=way[4],l=length(p),r=rand(hash(p[0]*10,p[1]*10))
    const test=(u,v)=>u>=x+.1&&v>=z+.1&&u<x+T-.1&&v<z+T-.1
    const east=p[0]<p.at(-2)
    for(let d=0;d<l;d+=1.51+r()*1.45){
      if(!level)for(let j=0;j<13;j++){
        const [u,v]=along(p,d+r()*2,5.8+r()*13.6)
        const h=.26+r()*.91,hue=pick([0x97a34b,0x9b9f42,0x87934c,0x85a038,0xb5a851,0x85983a],r)
        if(!test(u,v)||index?.overlaps(u,v,1,null,w=>w[0]<=5)||index?.house(u,v,.38)||index?.water(u,v))continue
        tree(u,v,18,h,h*2.42,hue,r(),false)
      }
      for(let i=0;i<(east?4:2);i++){
        const [u,v]=along(p,d+r()*3.6,16+r()*31)
        if(!test(u,v)||!canGrow(u,v)||index?.house(u,v,1.9)||index?.overlaps(u,v,4))continue
        const col=Math.floor((u-x)*.125),row=Math.floor((v-z)*.125),crown=c.d[row*32+(col>>1)]
        if(((col&1)?crown&15:crown>>4)<(east?3:5))continue
        const type=r()<.71?4:r()<.49?1:3
        const h=type===4?16.5+r()*9:9+r()*8
        tree(u,v,type,h,h*(type===4?.325+r()*.132:.57),pick(type===1?palette:pinePal,r),r())
        if(r()<.63)tree(u-.75,v,6,1.86+r()*2.25,3.53+r()*1.13,pick(palette,r),r(),false)
      }
    }
  }
  if(byStation&&level<2){
    const r=rand(hash(x,z+292))
    for(let i=0;i<(level?490:1970);i++){
      const X=x+r()*T,Z=z+r()*T
      if(!inMeadow(X,Z)||!canGrow(X,Z))continue
      const h=.39+r()*.64
      tree(X,Z,18,h,1.68+h,pick([0xb2a344,0xb4ad5c,0x8c983d,0x9c9b4b],r),r(),false)
    }
  }
  // Boulevards have regular spaced street trees beyond the pavement.
  for(const k of [1,2,3])for(const [,w,flags,name,p,,profile] of byType[k]){
    if(profile)continue
    const l=length(p)
    if(name==='улица Ласьвинская'||!name||divided(name,p)||l<14||k===1&&w>18)continue
    const r=rand(hash(p[0]*100,p[1]*100))
    for(let d=5+r()*6;d<l;d+=10+r()*6)for(let side of [-1,1]){
      if(r()<.205)continue
      const [cx,cz]=along(p,d,side*(w*.5+3.94+r()*.98))
      if(cx<=x||cz<=z||cx>=x+T||cz>=z+T||!canGrow(cx,cz))continue
      const h=7+r()*6
      tree(cx,cz,pick([0,1,2,5],r),h,h*.73,pick(palette,r),r())
    }
  }
  if(level===0){
    // Small-scale ground cover, clumps rather than an even haze over roads.
    const r=rand(hash(x+11,z-7))
    for(let i=0;i<1230;i++){
      const px=x+r()*510+1,pz=z+r()*510+1
      if(!canGrow(px,pz))continue
      const col=pick([0x93a35b,0x647943,0x99a561,0x70904a,0x83904b],r)
      for(let j=0;j<6;j++){
        const X=px+(r()-.5)*5,Z=pz+(r()-.5)*5
        if(X<=x||Z<=z||X>=x+T||Z>=z+T||!canGrow(X,Z))continue
        tree(X,Z,18,.47+r()*.49,1.1+r()*1.27,col,r(),false)
      }
    }
  }
  return canvas.transferToImageBitmap()
}
