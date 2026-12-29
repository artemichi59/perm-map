import {forecourtAt,canopyHeight} from './forecourts'
import {Raycaster,Vector3} from 'three'
import {ground,waterAt,coords,nearby,center,clamp,inArea,bounds,closest,nearestRoad} from './geo'
import {buildingData} from './buildings'
import {highlights,spot,siteByOSM as sites} from './places'

export const formatPosition=(x,z)=>coords(x,z).map(v=>v.toFixed(5)).join(', ')
export function examine(x,z,cat,pad=1){
  const station=forecourtAt(x,z)
  if(station)return {title:station.name==='АЗС'?station.name:'АЗС '+station.name,x:station.x,z:station.z,sub:formatPosition(x,z),group:'coord',focusY:canopyHeight(station)+.81}
  const tiles=nearby(x,z,211)
  let house=null,best=pad
  for(const c of tiles)for(const b of c.b){
    if(b[1]===15)continue
    const bb=b.box||(b.box=bounds(b[5]))
    if(x<bb[0]-pad||x>bb[2]+pad||z<bb[1]-pad||z>bb[3]+pad)continue
    const d=inArea(b[5],b[6],x,z)?0:closest(b[5],x,z,true)[2]
    if(d<best){best=d;house=b}
  }
  if(house){
    const [id,k,n,h,,p,,name,ad,year]=house
    const {x:a,z:b,top,extra}=buildingData(house)
    const known=sites[id]?spot(sites[id]):cat.features.get(id)
    const title=known?.group==='spot'?known.title:ad||name||known?.title||'Здание'
    return {...known,group:known?.group||'address',generic:!known?.title&&!ad&&!name,title,x:a,z:b,ref:id,sub:[known?.group==='spot'?ad:name,n?('Этажей в модели — '+n):null,year>1300&&year<=2026?year+' г.':''].filter(t=>t&&t!==title).join(' · '),focusY:top+extra}
  }
  const area=cat.nearest(x,z,highlights,13)
  if(area)return area
  const street=nearestRoad(x,z,32,w=>w[3]&&w[0]!==9,tiles)
  const water=waterAt(x,z)
  const title=street&&(water===null||street.w[5]!==-1)?street.w[3]:water===0?'Кама':water===18.5?'Камское водохранилище':water!==null?'У воды':'Точка на карте'
  return {title,x,z,generic:!street&&water!==0&&water!==18.5,group:'coord',water:water!==null,sub:formatPosition(x,z)}
}
export function pickSite(ui,px,py){
  const {view,world,cat}=ui,c=view.canvas.getBoundingClientRect()
  const ray=new Raycaster()
  ray.setFromCamera({x:2*(px-c.x)/c.width-1,y:1-2*(py-c.y)/c.height},view.camera)
  const choices=[]
  for(const tile of world.items.values())for(const obj of tile.objects){
    if(obj.material===view.vegetation)continue
    const b=obj.geometry.boundingSphere
    if(!b||!ray.ray.intersectsSphere(b))continue
    choices.push({obj,d:view.camera.position.distanceTo(b.center)-b.radius})
  }
  let first
  for(const {obj,d} of choices.sort((a,b)=>a.d-b.d)){
    if(first&&first.distance<d)break
    const h=ray.intersectObject(obj,false)[0]
    if(h&&(!first||first.distance>h.distance))first=h
  }
  if(!first)return
  const {x,z,y}=first.point
  const p=examine(x,z,cat,clamp(first.distance*.004,1.17,7))
  p.hit={x,y,z}
  return p
}
export function positionPin(view,p,element){
  const v=new Vector3(p.x,p.y,p.z).project(view.camera)
  const visible=v.z>0&&v.z<=1&&Math.abs(v.x)<.965&&Math.abs(v.y)<.9
  if(visible){
    const x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
    element.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-100%)'
  }
  element.hidden=!visible
}
