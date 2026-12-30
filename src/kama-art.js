import {TAU} from './geo'
import {METAL,STONE,ROOF,LIGHT} from './mesh'
import {each,letters,column,dome} from './architecture'
import glyph from './letters.json'
import {quayYaw,quayHeight,artX,artZ,artYaw,pavilionY} from './river-port-plan'

const enamel=81,iron=0x3c4144,white=0xf3f2ed
export function shoreLetters(g,x,y,z,level){
  const f=g.frame(x,quayHeight,z,quayYaw)
  f.box(0,-1.85,-2.54,67.6,3.62,2.62,0x87837f,STONE)
  f.box(0,-.073,-2.38,67.7,.18,3.02,0xc0b9ac,STONE)
  f.box(0,.49,-1.3,22.07,1.05,.47,0xbab7af,STONE)
  f.box(0,1.02,-1.3,22.12,.099,.51,0xe0ddd1,STONE)
  f.box(0,.013,0,20.86,.067,.72,0x877c72,METAL)
  letters(f,0,.084,.163,'СЧАСТЬЕ НЕ ЗА ГОРАМИ',2.31,20.67,0xf62918,level===2?0:.265,enamel,.041)
  if(level>1)return
  each(17,19.71,u=>{
    f.box(u,.302,-.132,.067,.536,.086,0x87281e,METAL)
    f.beam([u,.522,-.138],[u,.042,-.86],.044,0x933926,METAL,4)
  })
  for(const s of [-1,1]){
    const w=f.frame(12.43*s,0,0)
    w.cylinder(0,0,0,.32,.091,iron,METAL)
    w.cylinder(0,.09,0,.216,.44,iron,METAL)
    w.cylinder(0,.53,0,.306,.103,0x545453,METAL)
    const side=f.frame(22.42*s,0,-1.17)
    each(14,22.78,u=>side.box(u,.606,0,.063,1.22,.058,iron,METAL))
    for(const h of [.16,1.17])side.box(0,h,0,22.87,.078,.087,iron,METAL)
    if(!level)each(113,22.79,u=>side.box(u,.647,0,.022,1,.022,iron,METAL))
  }
  if(!level)each(6,19.6,u=>{
    f.box(u,.025,1.18,.39,.042,.173,iron,METAL)
    f.plane(u,.048,1.18,.313,.113,0xf3e1c5,LIGHT)
    f.box(u,.6,-1.057,.015,.821,.025,0x827b73,STONE)
  })
}

// Intersect two projected words in solid white metal. A horizontal
// section through each letter gives intervals on the two image planes.
// Only pair adjoining strokes, so the relief stays close to its plinth.
function strokes(word,h){
  const xs=[]
  let offset=0
  for(const ch of word){
    const [width,points,,rings]=glyph[ch]
    const y=ch==='Й'?h*1.304:h
    for(const [a,b] of rings)for(let i=a,j=b-1;i<b;j=i++){
      const u=points[2*i+1],v=points[2*j+1]
      if((u>y)!==(v>y))xs.push(offset+points[2*i]+(points[2*j]-points[2*i])*(y-u)/(v-u))
    }
    offset+=width+.028
  }
  const result=[]
  xs.sort((a,b)=>a-b)
  const at=x=>6.56*(x/(offset-.028)-.5)
  for(let i=0;i<xs.length;i+=2)result.push([at(xs[i]),at(xs[i+1])])
  return result
}
const gap=([l,r],[a,b])=>Math.max(0,a-r,l-b)
function crossSection(f,t,n){
  const a=strokes('СЧАСТЬЕ',(t+.5)/n),b=strokes('СЕЙЧАС',(t+.5)/n)
  const best=(p,list)=>Math.min(...list.map(q=>gap(p,q)))
  // Place the sight lines at finite distances along the two approaches,
  // so the outer ends of each word don't close up in perspective.
  const d=14.3
  function point(i,j,k){
    const I=i*(d+j)/(d+i*j/d),J=j*(d-i)/(d+i*j/d)
    return [-(I+J)*Math.SQRT1_2,.846+(k/n-.5)*1.63,(J-I)*Math.SQRT1_2]
  }
  for(const p of a)for(const q of b){
    const distance=gap(p,q)
    if(distance>.09&&distance>best(p,b)+.001&&distance>best(q,a)+.001)continue
    const [l,r]=p,[u,v]=q
    const ring=[[l,u],[r,u],[r,v],[l,v]]
    const low=ring.map(([i,j])=>point(i,j,t)),high=ring.map(([i,j])=>point(i,j,t+1))
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      f.quad(low[i],low[j],high[j],high[i],i===1&&u>2.1&&(t<.24*n||t>.72*n)?0x55bce5:white,82)
    }
    f.quad(...low.slice().reverse(),0xc9caca,METAL)
    f.quad(...high,white,METAL)
  }
}
export function now(g,x,y,z,level){
  const f=g.frame(x,y+.797,z,artYaw)
  for(const s of [-1,1]){
    f.box(0,-.03,s*.47,9.52,.11,.099,white,METAL)
    each(8,9.07,u=>f.box(u,-.7,s*.47,.082,1.39,.086,white,METAL))
  }
  each(16,9.29,u=>f.box(u,-.037,0,.082,.084,1.19,white,METAL))
  const n=level?9:31
  for(let t=0;t<n;t++)crossSection(f,t,n)
}
export function riverRotunda(g,x,y,z,level){
  const f=g.frame(x,pavilionY,z,artYaw)
  f.cylinder(0,-1.57,0,3.87,1.62,0xb4aca1,STONE,32)
  f.cylinder(0,.05,0,3.56,.099,0xe9e1ce,STONE,32)
  for(let i=0;i<8;i++){
    const p=f.frame(0,0,0,i*TAU/8)
    if(!level)column(p,2.87,.149,0,.19,3.82,white,14)
    else p.cylinder(2.87,.149,0,.19,3.82,white,STONE,7)
  }
  f.lathe(0,3.95,0,[[0,0],[0,3.22],[.16,3.22],[.19,3.31],[.46,3.31],[.53,3.5],[.65,3.5]],white,STONE,32)
  if(!level)dome(f,0,4.6,0,3.44,1.78,0xb8bdbc,24)
  else f.lathe(0,4.6,0,[[0,3.5],[.6,3.12],[1.44,1.91],[1.78,0]],0xb8bdbc,ROOF,20)
  f.sphere(0,6.41,0,.11,.195,.11,0xb29558,METAL)
  f.sphere(0,3.72,0,.18,.229,.18,0xffdda9,LIGHT)
}

export const kamaArt=[[1221,-2354,shoreLetters,2],[artX,artZ,now,1],[227,-1925,riverRotunda,2]]
