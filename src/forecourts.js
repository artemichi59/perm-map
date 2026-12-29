import {sites} from './fuel-sites'
import {bounds,ground} from './geo'

// Shared by rendering, placement, inspection and contact. A canopy has no
// walls. Only the pump islands, pylon and shop block a route across its site.
const byTile=new Map(),roofs=new Set(),mapped=new Set()
const key=(x,z)=>Math.floor(x/512)+4096*Math.floor(z/512)
function pad(x,z,w,d,a,h){
  const c=Math.cos(a),s=Math.sin(a),p=[]
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])p.push(x+(u*c*w-v*s*d)/2,z+(u*s*w+v*c*d)/2)
  const obj=[0,9,1,Math.round(h*10),0,p,null,0,0,0]
  obj.box=bounds(p)
  return obj
}
for(const [name,roofId,shopId,[x,z,w,d,a],pumps,shop,sign] of sites){
  const c=Math.cos(a),s=Math.sin(a)
  if(roofId){roofs.add(roofId);mapped.add(roofId)}
  if(shopId)mapped.add(shopId)
  const obstacles=pumps.map(u=>pad(x+c*u,z+s*u,1.05,4.42,a,5.76))
  if(!shopId&&shop.length)obstacles.push(pad(...shop,4))
  if(sign.length)obstacles.push(pad(...sign,2,.51,a,6))
  const site={name,roofId,shopId,x,z,w,d,a,c,s,pumps,shop,sign,obstacles}
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const cell=key(x,z)+i+j*4096
    if(!byTile.has(cell))byTile.set(cell,[])
    byTile.get(cell).push(site)
  }
}
const none=[]
export const stationsAt=(x,z)=>byTile.get(key(x,z))||none
export const openCanopy=id=>roofs.has(id)
export const stationBuilding=id=>mapped.has(id)
export function forecourtAt(x,z,extra=0){
  for(const q of stationsAt(x,z)){
    const dx=x-q.x,dz=z-q.z
    if(Math.abs(q.c*dx+q.s*dz)<q.w/2+extra&&Math.abs(q.c*dz-q.s*dx)<q.d/2+extra)return q
  }
}
export function forecourtPaint(ctx,occ,x,z,streets){
  for(const q of stationsAt(x,z)){
    if(Math.abs(x+256-q.x)>347||Math.abs(z+256-q.z)>347)continue
    const {w,d,shop,c,s}=q
    for(const m of [ctx,occ]){
      m.save();m.translate(q.x,q.z);m.rotate(q.a)
      m.fillStyle=m===occ?'#fff':'#e52800'
      m.beginPath()
      m.roundRect(-w/2-3.27,-d/2-6.72,w+6.54,d+13.44,3.35)
      m.fill()
      m.fillStyle=m===occ?'#fff':'#e65a00'
      m.fillRect(-w/2-.46,-d/2-2.14,w+.92,d+4.28)
      if(m===ctx){
        m.lineWidth=.22;m.strokeStyle='#bbbbbb'
        for(const u of q.pumps){
          m.beginPath()
          m.roundRect(u-.887,-2.612,1.774,5.224,.58)
          m.stroke()
          for(const v of [-1,1])for(let j=0;j<3;j++){
            m.beginPath();m.moveTo(u-.63,v*(2.85+j*.527));m.lineTo(u+.63,v*(3.24+j*.527));m.stroke()
          }
        }
        m.fillStyle='#fa4e00'
        for(const s of [-1,1])m.fillRect(-w*.5,s*(d*.5+1.63),w,.177)
      }
      if(shop.length){
        const dx=shop[0]-q.x,dz=shop[1]-q.z
        m.translate(c*dx+s*dz,c*dz-s*dx);m.rotate(shop[4]-q.a)
        m.fillRect(-shop[2]/2-1.7,-shop[3]/2-2.25,shop[2]+3.4,shop[3]+4.5)
      }
      m.restore()
    }
    if(streets)for(const u of q.pumps)streets.pools.push([q.x+c*u,q.z+s*u,8.6,1])
  }
}
export function canopyHeight(q){
  let h=ground(q.x,q.z)
  for(const u of [-q.w/2,q.w/2])for(const v of [-q.d/2,q.d/2])
    h=Math.max(h,ground(q.x+q.c*u-q.s*v,q.z+q.s*u+q.c*v))
  return h+5.07
}
