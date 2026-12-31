import {roundCourse,courseGrade,courseArea} from './circuits.js'
import {circuitKind} from './raceway-index.js'
import {shapeFork} from './forks.js'
import {alignDeck} from './deck-layout.js'
import {crossing,chain,grade,bankZone,ramp,footing,bankFence} from './krasavinsky.js'
import {landingFloor,landingBank,landingLane,nearPier} from './landing.js'
import {floodplain,backwater} from './mulyanka-plan.js'
import {nearRiver,bankLevel} from './mulyanka.js'
import {campusTile,campusGrade,campusBuilding,campusWay,campusAccess} from './campus-plan.js'
import {tubeAt,tunnelWay,tunnelGrade,nearRailTube,underground,railTube,portalFence} from './tunnel-plan.js'
import {quayGrade,artGrade} from './river-port-plan.js'
import {riverside,northGrade} from './north-bank-plan.js'
import {stadiumProfile,stadiumTile,stadiumGrade} from './stadium-plan.js'
import {nearBank,bankGrade,bankTile,riverFloor} from './kama-steps.js'
import {schoolFront,nevskyTile} from './nevsky-plan.js'
import {crest,tailwater} from './pools.js'
import {assignProfile,gradeControls,heightAlong,chainage} from './grades.js'
import {bank,deckY,riverDeck,station} from './kommunalny.js'
import {irbitFences} from './street-types.js'
import railControls from './rail-lifts.js'
import medians from './medians.js'
import { unzlibSync, strFromU8 } from 'fflate'
export const divided=(name,p)=>name==='Якутская улица'||name==='улица Спешилова'&&p[1]<-3110
export const TAU=Math.PI*2, T=512, X0=-28672,Z0=-23040,X1=28672,Z1=18944, W=3585
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const lerpAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
export const coords=(x,z)=>[58-z/111378,56.23+x/59133]
export const locate=(lat,lon)=>[(lon-56.23)*59133,(58-lat)*111378]
export const distance=(x,z)=>Math.hypot(x,z)
export const key=(x,z)=>Math.floor(x/T)+','+Math.floor(z/T)
export const rand=(seed)=>{let i=seed|0;return ()=>{i=(Math.imul(i,1664525)+1013904223)|0;return (i>>>0)/4294967296}}
export function hash(x,z=0) {
  let a=Math.imul(x,1597334677)^Math.imul(z,3812015801)
  a=Math.imul(a^(a>>>16),0x7feb352d)
  a=Math.imul(a^(a>>>15),0x846ca68b)
  return ((a^(a>>>16))>>>0)
}
export const pick=(a,r)=>a[Math.floor(r()*a.length)]
export function bytes(s){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s)
  const r=atob(s),b=new Uint8Array(r.length)
  for(let i=0;i<r.length;i++)b[i]=r.charCodeAt(i)
  return b
}
export const unzip=s=>JSON.parse(strFromU8(unzlibSync(bytes(s))))
export function decodeHeight(s){
  const h=new Int16Array(unzlibSync(bytes(s)).buffer)
  for(let i=0;i<h.length;i+=W)for(let j=i+1;j<i+W;j++)h[j]+=h[j-1]
  return h
}
let heights
export let bridges=[],cells
// OSM footprints which describe the outer envelope of a span, including air
// beneath it. Replace both the footprint and its path with one multilevel model.
const replacedEnvelopes=new Set([160719104,160719105,1124691306,877434403,1128982018,1128982019,1130605600,1130605601,395582971,395582972,705367600,1175559276])
const replacedPaths=new Set([26581472,26581473,86124436,337986220,337986221,393134369,609457466,395582970,1116176015])
const links=new Set([95416233,117086282,880299480,880299483,1122520405,1171895342,1171895343,1173847905,1175501776])
const cache=new Map()
export function initData(data,h,br){
  cache.clear()
  cells=data;heights=h;bridges=br
  for(const b of br){
    alignDeck(b)
    b.rise=gradeControls(b)
    if(b.rise)b.line=b[4].map(n=>n*.1)
  }
}
export function cell(u,v){
  const k=u+','+v
  if(cache.has(k))return cache.get(k)
  if(!cells[k])return null
  const c=unzip(cells[k])
  c.x=u*T;c.z=v*T
  c.b=c.b.filter(b=>!replacedEnvelopes.has(b[0]))
  c.w=c.w.filter(w=>w[5]<0||!replacedPaths.has(bridges[w[5]][5]))
  for(const b of c.b) {
    if(links.has(b[0]))b[1]=15
    if(b[0]===769554511){b[2]=1;b[3]=36;b[4]=1}
    if(b[0]===169564274){b[1]=8;b[2]=1;b[3]=63;b[4]=0}
    if(b[0]===111721981||b[0]===111721986){b[1]=8;b[4]=0}
    if(b[0]===1315057121||b[0]===1315057122){b[1]=8;b[4]=0}
    if(b[0]===1064838971)b[1]=12 // РусГидро, Соликамская, 329
    if(b[0]===144385848){b[1]=12;b[3]=177;b[7]='Аэрокосмический факультет ПНИПУ'}
    if(b[0]===148441148)b[3]=151
    if(b[0]===26381592){b[2]=5;b[3]=243}
    if(b[0]===89808490){b[1]=12;b[3]=210}
    if(b[0]===117086281)b[3]=354
    if(b[0]===93418036){b[2]=5;b[3]=176}
    if(b[0]===93417884)b[3]=102
    if(b[0]===93418032||b[0]===93418034)b[3]=151
    if(b[0]===136743145)b[3]=213
    if(b[0]===26381561)b[3]=202
    if(b[0]===81081083)b[3]=142
    if(b[0]===1208105499){b[1]=8;b[4]=0;b[7]='Мотопарк «Светлая гора»'}
    b[5]=b[5].map(x=>x*.1)
    if(campusTile(c))campusBuilding(b)
    if(b[6])b[6]=b[6].map(h=>h.map(x=>x*.1))
  }
  for(const s of c.s){
    if(s[0]===4||s[0]===6)courseArea(s)
    s[2]=s[2].map(x=>x*.1)
    if(s[3])s[3]=s[3].map(h=>h.map(x=>x*.1))
    if(floodplain(u,v))backwater(s,contains)
  }
  for(const w of c.w) {
    if(w[0]===3){
      w[0]=circuitKind(w[4])
      if(w[0]>=18){w[1]=w[0]===19?79:63;w[2]=0}
    }
    alignDeck(w)
    assignProfile(w)
    w[1]*=.1;w[4]=w[4].map(x=>x*.1)
    if(w[0]===18||w[0]===19)w[4]=roundCourse(w[4])
    if(w[0]===1)shapeFork(w)
    if(campusTile(c))campusWay(w)
    if(w[2]&4||u===-9&&(v===-2||v===-1)||(u===1||u===2)&&v===-5)tunnelWay(w)
    if(w[5]>=0&&bridges[w[5]][5]===492372144){
      for(let j=0;j<w[4].length;j+=2)w[4][j+1]=-12711.3-(w[4][j]-5641.4)*32.5/386.6
    }
    if(w[3]==='улица Ласьвинская'&&w[2]===9&&w[4][0]>-16800&&w[4][0]<-16400)w[1]=6.396
    if(w[3]==='Петропавловская улица'&&w[2]===33&&w[4][0]>=-224&&w[4][0]<164&&w[4][1]<-1191){
      // Keep the auxiliary curb lane separate from the three traffic lanes.
      w[1]=10.25;w[2]=25
    }
  }
  if(u===-9&&v===-2||(u===1||u===2)&&v===-5)c.w=c.w.filter(w=>!portalFence(w))
  if(u===-12&&v===0)landingLane(c)
  if(u===-21&&v<=-3&&v>=-7)c.w=c.w.filter(bankFence)
  // North interchange median is carried by the two parapets overhead.
  if(u===-21&&v===-8)c.w=c.w.filter(w=>w[0]!==9||Math.abs(w[4][0]+10307.2)>.04||Math.abs(w[4][1]+3729.5)>.04)
  if(campusTile(c))campusAccess(c)
  if(bankTile(c))c.w=c.w.filter(w=>w[0]!==10||Math.hypot(w[4][0]+16352,w[4][1]-299)>73)
  if(nevskyTile(c))schoolFront(c)
  if(stadiumTile(c))stadiumProfile(c)
  if(u===-24&&v===-12)c.w.push(...irbitFences)
  for(const [strip,yak,p] of medians[k]||[])c.w.push([17,.7,0,0,p,-1,strip,yak])
  for(const n of c.n){n[1]*=.1;n[2]*=.1}
  c.d=bytes(c.d)
  if(cache.size>156)cache.delete(cache.keys().next().value)
  cache.set(k,c)
  return c
}
export function nearby(x,z,r=512){
  const a=[]
  for(let v=Math.floor((z-r)/T);v<=Math.floor((z+r)/T);v++)for(let u=Math.floor((x-r)/T);u<=Math.floor((x+r)/T);u++){
    const c=cell(u,v)
    if(c)a.push(c)
  }
  return a
}
// Matching the two triangles of the terrain mesh prevents floating cars and feet.
export function ground(x,z){
  const u=clamp((x-X0)/16,0,3583.99999),v=clamp((z-Z0)/16,0,2623.99999)
  const i=(v|0)*W+(u|0),s=u-(u|0),t=v-(v|0)
  let y=.05*(s+t<=1?heights[i]*(1-s-t)+heights[i+1]*s+heights[i+W]*t:heights[i+W+1]*(s+t-1)+heights[i+1]*(1-t)+heights[i+W]*(1-s))
  if(x> -10487&&x< -10188&&z> -4759&&z< -4504)return courseGrade(x,z,y)
  if(bankZone(x,z))return ramp(x,z,y)
  if(nearRiver(x,z)){
    const h=bankLevel(x,z,y)
    return nearPier(x,z)?landingBank(x,z,h):h
  }
  if(x> -2343&&x< -2282&&z> -1022&&z< -931)return campusGrade(x,z,y)
  const tube=tubeAt(x,z)
  if(tube)return tunnelGrade(tube,x,z,y)
  if(x> -16781&&x< -16454&&z>47&&z<386)y=stadiumGrade(x,z,y)
  if(x>1160&&x<1282&&z> -2440&&z< -2306)return quayGrade(x,z,y)
  if(x>217&&x<237&&z> -1935&&z< -1915)return artGrade(x,z,y)
  if(riverside(x,z))return northGrade(x,z,y)
  if(nearBank(x,z))return riverFloor(x,z,bankGrade(x,z,y))
  if(x>5450&&x<6530&&z> -12858&&z< -12422)return tailwater(x,z,y)
  return x> -638&&x< -174&&z< -1657&&z> -1835?bank(x,z,y):y
}
export function waterLevel(s,x,z){
  if(s[1]!==-300)return s[1]*.1
  return ground(x,z)+.16
}
export function contains(p,x,z) {
  let c=false
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
    const a=p[i],b=p[i+1],d=p[j],e=p[j+1]
    if((b>z)!==(e>z) && x<(d-a)*(z-b)/(e-b)+a)c=!c
  }
  return c
}
export function inArea(p,h,x,z){
  return contains(p,x,z)&&(!h||!h.some(ring=>contains(ring,x,z)))
}
export function waterAt(x,z) {
  if(footing(x,z,0)||landingFloor(x,z)!==null)return null
  const c=cell(Math.floor(x/T),Math.floor(z/T))
  if(c)for(const s of c.s)if(s[0]===1 && inArea(s[2],s[3],x,z))return waterLevel(s,x,z)
  return null
}
export function bounds(p){
  let x=1e8,z=1e8,X=-1e8,Z=-1e8
  for(let i=0;i<p.length;i+=2){x=Math.min(x,p[i]);z=Math.min(z,p[i+1]);X=Math.max(X,p[i]);Z=Math.max(Z,p[i+1])}
  return [x,z,X,Z]
}
export function center(p){const [x,z,X,Z]=bounds(p);return [(x+X)/2,(z+Z)/2]}
export function foot(x,z,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))
  const a=ax+dx*t,b=az+dz*t
  return [a,b,Math.hypot(x-a,z-b),Math.atan2(dz,dx),t]
}
export function closest(path,x,z,closed=false) {
  let best=[0,0,Infinity,0]
  for(let i=closed?0:2,j=closed?path.length-2:0;i<path.length;j=i,i+=2){
    const f=foot(x,z,path[j],path[j+1],path[i],path[i+1])
    if(f[2]<best[2])best=f
  }
  return best
}
export function nearestRoad(x,z,r=140,allow=w=>w[0]<=5||w[0]===14,areas=nearby(x,z,r+220)){
  let best=null,min=r
  for(const c of areas)for(const w of c.w){
    if(!allow(w)||w[2]&4)continue
    const p=w[4]
    if(Math.abs(p[0]-x)>min+240||Math.abs(p[1]-z)>min+240)continue
    const f=closest(p,x,z)
    if(f[2]<min){min=f[2];best={x:f[0],z:f[1],d:min,a:f[3],w}}
  }
  return best
}
export function length(p){
  let n=0
  for(let i=2;i<p.length;i+=2)n+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
  return n
}
export function along(p,d,s=0){
  for(let i=2;i<p.length;i+=2){
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],l=Math.hypot(dx,dz)||.0001
    if(d<=l||i===p.length-2)return [p[i-2]+(dx*d-dz*s)/l,p[i-1]+(dz*d+dx*s)/l,Math.atan2(dz,dx)]
    d-=l
  }
  return [p[0],p[1],0]
}
// Both running rails and vehicle bogies query the same vertical alignment.
const railZones=new Map()
for(const c of railControls){
  const [x,z,,flat,ramp]=c,r=flat+ramp
  for(let i=Math.floor((x-r)/256);i<=Math.floor((x+r)/256);i++)for(let j=Math.floor((z-r)/256);j<=Math.floor((z+r)/256);j++){
    const key=i+j*1024
    if(!railZones.has(key))railZones.set(key,[])
    railZones.get(key).push(c)
  }
}
export function railBed(x,z,y=ground(x,z)){
  if(nearRailTube(x,z))return underground(railTube,x,z,0)??y
  const zone=railZones.get(Math.floor(x/256)+Math.floor(z/256)*1024)
  if(!zone)return y
  let h=y
  for(let i=0;i<zone.length;i++){
    const c=zone[i]
    if(c[2]<=h)continue
    const d=Math.hypot(x-c[0],z-c[1])-c[3]
    if(d<=0)h=c[2]
    else if(d<c[4]){
      const u=d/c[4]
      h=Math.max(h,mix(c[2],y,u*u*(3-2*u)))
    }
  }
  return h
}
export function bridgeY(j,x,z) {
  const b=bridges[j]
  if(!b)return ground(x,z)
  if(crest(b[5]))return crest(b[5])
  if(b.rise)return heightAlong(b.rise,chainage(b.line,x,z))
  if(crossing(b[5]))return grade(chain(x,z))+(b[0]===5?.192:0)
  if(riverDeck(b[5]))return deckY(station(x,z))+(b[0]===5?.213:0)
  if(b[0]===7&&(b[5]===26478036||b[5]===167494000||b[5]===25482017||b[5]===188505942))return railBed(x,z)
  if(!b.profile){
    const p=b[4],ax=p[0]/10,az=p[1]/10,dx=p.at(-2)/10-ax,dz=p.at(-1)/10-az
    const len=Math.hypot(dx,dz),y0=ground(ax,az),y1=ground(ax+dx,az+dz)
    const main=len>750
    const peak=main?(az<-14000?40:23):Math.min(5.8,len*.027)+(y0+y1)*.5
    b.profile={ax,az,dx,dz,y0,y1,dy:Math.max(.12,peak-(y0+y1)*.5)}
  }
  const {ax,az,dx,dz,y0,y1,dy}=b.profile
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))
  const curve=mix(y0,y1,t)+4*dy*t*(1-t)+.15
  return b[0]===7?Math.max(curve,railBed(x,z)):curve
}
export function roadY(w,x,z){
  if(w.tube)return w.tube.base+(w[0]===5?.151:0)
  if(w[5]>=0)return bridgeY(w[5],x,z)
  if(!w.rise)return w[0]===7?railBed(x,z):ground(x,z)
  const d=chainage(w[4],x,z),r=w.rise
  if(d<r[0]-.01||d>r[r.length-2]+.01)return ground(x,z)
  return Math.max(ground(x,z),heightAlong(r,d))
}
