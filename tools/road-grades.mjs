// Vertical profiles for road and pedestrian overpasses. Rail bridges are
// handled in grades.mjs. Elevate the complete width of the crossing, then
// travel along the street graph (never across a track) to ease the approaches.
import {initData,nearby,unzip,ground,along,length,center,closest,decodeHeight,bridgeY,roadY,clamp} from '../src/geo.js'
import {crossing} from '../src/krasavinsky.js'
import {crest} from '../src/pools.js'
import {roadCrossings,easeCrests,linkWalks,landings} from './road-crossings.mjs'
import {riverDeck} from '../src/kommunalny.js'
import {wayKey} from '../src/grades.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import controls from '../src/road-lifts.js'
global.window=global
for(const file of ['city','cells','height'])await import('../public/'+file+'.js')
const city=unzip(CITY)
initData(CELLS,decodeHeight(HEIGHT),city.br)
const spans=[],tests=[],roadTests=[],tiles=new Map(),round=n=>Math.round(n*100)/100||0
const road=k=>k<=6||k===14
const special=b=>riverDeck(b[5])||crossing(b[5])||crest(b[5])
for(const [bi,b] of city.br.entries()){
  if(!road(b[0]))continue
  const p=b[4].map(x=>x/10),l=length(p),[x,z]=center(p),half=b[1]*.05
  const local=nearby(x,z,l*.5+360)
  const rails=local.flatMap(c=>c.w).filter(w=>(w[0]===7||w[0]===8)&&w[5]<0&&!(w[2]&4)&&closest(w[4],x,z)[2]<l*.5+half+8)
  let min=l,max=0,top=-Infinity
  for(let i=0;i<=Math.ceil(l*2);i++){
    const d=l*i/Math.ceil(l*2)
    for(const off of [-half,0,half]){
      const [u,v,a]=along(p,d,off)
      for(const r of rails){
        const [X,Z,g,theta]=closest(r[4],u,v)
        if(g>2.55||Math.abs(Math.sin(theta-a))<.28)continue
        // 6.56 m messenger wire, suspension and deck slab. Leave additional
        // clearance for discretisation at the outermost rail on either side.
        const h=roadY(r,X,Z)+(r[0]===7?8.23:7.98)
        top=Math.max(h,top)
        min=Math.min(min,d);max=Math.max(max,d)
        tests.push([bi,u,v,h])
      }
    }
  }
  if(special(b))continue
  const sections=b[0]<=4?roadCrossings(bi,p,half,local,roadTests):[]
  if(top!==-Infinity)sections.push({min,max,top})
  if(!sections.length)continue
  for(const h of sections)spans.push({bi,b,p,l,x,z,min:Math.max(0,h.min-4),max:Math.min(l,h.max+4),top:h.top+.34,a:along(p,l/2)[2],road:b[0]<=4})
  for(const c of local)tiles.set(c.x+','+c.z,c)
}
// Opposite carriageways and their pavements must agree on the common datum.
for(const a of spans)for(const b of spans)if(b.road&&a!==b&&Math.abs(Math.sin(a.a-b.a))<.16&&
    closest(b.p,a.x,a.z)[2]<19&&Math.abs(a.top-b.top)<3.2){
  a.top=b.top=Math.max(a.top,b.top)
  a.road=true
}
const nodes=new Map(),ways=[],get=(x,z,kind)=>{
  const key=Math.round(x*10)+','+Math.round(z*10)+','+kind
  if(!nodes.has(key))nodes.set(key,{x,z,bed:ground(x,z),h:-Infinity,next:[]})
  return nodes.get(key)
}
const affected=new Map(),used=new Set()
for(const s of spans){
  if(!affected.has(s.bi))affected.set(s.bi,[])
  affected.get(s.bi).push(s)
}
for(const c of tiles.values())for(const w of c.w){
  const [k,,,,path,bi]=w
  if(!road(k)||w[2]&4)continue
  const b=city.br[bi],info=affected.get(bi)
  if(b&&(used.has(bi)||special(b)))continue
  if(b)used.add(bi)
  const p=b?b[4].map(n=>n/10):path
  if(b&&!info&&length(p)>480)continue
  const steps=[],kind=k<5?0:1
  let d=0,prev=get(p[0],p[1],kind)
  steps.push({node:prev,d})
  for(let i=2;i<p.length;i+=2){
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],len=Math.hypot(dx,dz)
    if(len<.01)continue
    const count=Math.ceil(len/(kind?2.25:4.25)),gap=len/count
    for(let j=1;j<=count;j++){
      const x=p[i-2]+dx*j/count,z=p[i-1]+dz*j/count
      const node=j===count?get(x,z,kind):{x,z,bed:ground(x,z),h:-Infinity,next:[]}
      prev.next.push([node,gap]);node.next.push([prev,gap])
      d+=gap;steps.push({node,d});prev=node
    }
  }
  if(d<.02)continue
  const way={b,bi,k,p,info,steps,d,width:w[1]}
  if(info)for(const s of info)s.way=way
  ways.push(way)
}
// Multi-source shortest paths starting on every elevated plateau. Distance
// follows junctions and slip roads, including approaches in neighbouring cells.
for(const s of spans){
  if(!s.way)continue
  const range=s.road?145:19,queue=[],seen=new Map(),samples=s.way.steps
  const push=(node,d)=>{
    if(d>range||seen.has(node)&&seen.get(node)<=d+.001)return
    seen.set(node,d)
    const t=clamp(d/range),u=t*t*(3-2*t)
    node.h=Math.max(node.h,s.top+(node.bed+.024-s.top)*u)
    queue.push([node,d])
  }
  for(const {node,d} of samples)if(d>=s.min-2.14&&d<=s.max+2.14)push(node,0)
  if(!queue.length)push(samples[Math.floor(samples.length*.5)].node,0)
  for(let i=0;i<queue.length;i++){
    const [node,d]=queue[i]
    if(d>seen.get(node))continue
    for(const [next,len] of node.next)push(next,d+len)
  }
}
easeCrests(ways)
linkWalks(ways)
landings(ways)
const decks={},ramps={}
for(const {b,p,k,steps,info} of ways){
  const live=t=>t.node.h>t.node.bed+.045
  let start=steps.findIndex(live)
  if(start<0&&!info)continue
  let end=steps.findLastIndex(live)
  start=b?0:Math.max(0,start-1)
  end=b?steps.length-1:Math.min(steps.length-1,end+1)
  const curve=[]
  for(let i=start;i<=end;i++){
    const {node:n,d}=steps[i]
    const y=Math.max(n.bed+(b?.082:.012),n.h)
    curve.push(round(d),round(y))
  }
  if(b)decks[b[5]]=curve
  else ramps[wayKey(k,p.map(x=>Math.round(x*10)))]=curve
}
const result=[decks,ramps]
console.log(spans.length,'crossings,',Object.keys(decks).length,'decks,',Object.keys(ramps).length,'graded approaches')
if(process.argv.includes('--check')){
  assert.ok(JSON.stringify(result)===JSON.stringify(controls),'Rebuild using node tools/road-grades.mjs')
  let min=Infinity
  for(const [i,x,z,h] of tests){
    const reserve=bridgeY(i,x,z)-h
    if(reserve<-.01)throw Error('Low deck at '+[i,x,z,round(reserve)])
    min=Math.min(min,reserve)
  }
  console.log(tests.length,'railway clearance checks. Extra reserve',round(min),'m')
  min=Infinity
  const low=new Map()
  for(const [i,x,z,h,r,u,v] of roadTests){
    const clearance=bridgeY(i,x,z)-.85-Math.max(h-6.56,roadY(r,u,v))
    if(clearance<5.69)low.set(i,Math.min(low.get(i)??Infinity,round(clearance)))
    min=Math.min(min,clearance)
  }
  console.log(roadTests.length,'street clearance checks. Minimum clear distance',round(min),'m')
  assert.equal(low.size,0,'Check these spans '+JSON.stringify([...low]))
}else{
  writeFileSync('src/road-lifts.js','// Bridge and approach profiles in metres. Generated by tools/road-grades.mjs.\nexport default '+JSON.stringify(result)+'\n')
}
