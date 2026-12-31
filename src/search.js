import {tr,countPlaces} from './i18n.js'
import {districts,districtNames,neighbourhoods,highlights,spot,siteByOSM} from './places'
import {inArea,bounds,locate,X0,X1,Z0,Z1,clamp,nearestRoad,ground,nearby,closest} from './geo'
export const typeLabels=['Место','Микрорайон','Достопримечательность','Парк и отдых','Транспорт','Учреждение','Магазин или кафе','У воды','Объект','Улица']
export function normal(s){
  return String(s).toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9/]+/g,' ').trim()
}
function clean(s){
  return (' '+normal(s)+' ').replace(/ (?:пермь г|г пермь|город пермь|пермь город|пермь|пермский край|улица|ул|бульвар|дом|проспект|микрорайон|мкр|переулок|пер|пр т|просп|площадь|пл|проезд|тр т|шоссе|ш|д|р н|рн|район|поселок|село|город) (?=.)/gu,' ').replace(/ (?:ул|улица|проспект|переулок|шоссе|микрорайон|район) $/,' ').replace(/ (\d+) ([а-я])(?= |$)/g,' $1$2').replace(/ (\d+)\s*(?:корпус|к)\s*(\d+)/g,' $1к$2').trim()
}
const foldNum=n=>normal(n).replace(/\s/g,'').replace(/корпус/,'к')
const streetName=n=>clean(n).replace(/^имени /,'')
const inside=(x,z)=>x>X0&&x<X1&&z>Z0&&z<Z1
const rankDefault={spot:600,area:560,district:505,address:415,street:421,other:360,coord:700}
function row(title,x,z,group,other){
  return {title,x,z,group,...other}
}
function prepare(p){
  p.key=normal(p.title)
  p.short=clean(p.title)||p.key
  p.extra=normal(p.aliases||'')
  p.words=p.key+' '+p.extra
  return p
}
const riverViews={111721984:[-15812.68,-118.42,25,-.1611,-.005],1268065927:[-15738.1,-207.41,27,-.3433,.019],
  111721985:[-15634.22,-287.84,27,-.6511,.065],111721983:[-15622.48,-324.06,27,-.0951,.054],1260564610:[-15439.76,-521.58,26,-1.4503,.13]}
export class Catalogue {
  constructor(city){
    this.city=city
    this.polys=city.d.map(([_,polys])=>polys.map(([p,h])=>({bb:bounds(p),p,h})))
    for(const p of highlights)p.district=this.districtAt(p.x,p.z)
    this.core=[...districts,...neighbourhoods,...highlights].map(prepare)
    this.lookup=new Map(this.core.map(p=>[p.id,p]))
    this.others=[]
    this.addresses=new Map()
    this.roads=new Map()
    this.features=new Map()
    const named=new Set()
    for(const [title,x,z,type,id] of city.p){
      if(id===45897469||id===1316055153)continue
      const key=normal(title)
      const spatial=key+':'+Math.round(x/175)+':'+Math.round(z/175)
      if(named.has(spatial))continue
      const p=prepare(row(title,x,z,type===9?'street':'other',{type,id:'o'+this.others.length,ref:id}))
      if(title==='М. М. Сперанскому'){p.aliases='Михаил Сперанский бюст ПГНИУ';p.pose=[-2282.04,-981.09,2.416,-1.758,-.043];prepare(p)}
      if(id===624088021){p.aliases='ПГНИУ ПГУ корпус 5 Дзержинского 2';p.pose=[-2274.66,-983.3,4.561,-1.777,.044];prepare(p)}
      if(title==='Катюша'&&x===-16514){p.aliases='Тыл фронту мемориал Вечный огонь обелиск';p.pose=[-16518.01,319.65,4.95,2.5718,-.097];prepare(p)}
      if(id===-19483111){p.aliases='Прикамье стадион Закамск спортивный комплекс';p.pose=[-16584.26,341.8,58,-.0745,-.396];prepare(p)}
      if(id===144385850){p.aliases='Фонтан Тетерев';p.pose=[-16785,-112,4.5,.81,-.077];prepare(p)}
      if(id===720417705){p.aliases='ротонда на набережной камы';p.pose=[222.5,-1940.5,11,2.86,-.268];prepare(p)}
      if(title==='Счастье сейчас'){p.pose=[213.51,-1950.637,4.561,2.1342,0];p.walkFromPath=true}
      if(id===-4218981)p.pose=[-16793,-99,54,.736,-.85]
      if(title==='Аэрокосмический факультет ПНИПУ'){p.aliases='АКФ ПНИПУ Ласьвинская 18';p.pose=[-16760,-150,11,.793,-.07];prepare(p)}
      named.add(spatial)
      this.lookup.set(p.id,p)
      this.others.push(p)
      if(type===9)this.roads.set(key,p)
      if(id)this.features.set(id,p)
    }
    const pier=prepare(row('Причал на Мулянке',-5776,143,'other',{id:'mulyanka',ref:1446810502,type:2,
      aliases:'Мулянка понтон сап 2-я Мулянская 17',pose:[-5805.8,174.1,24,.9218,-.536]}))
    this.lookup.set(pier.id,pier);this.features.set(pier.ref,pier);this.others.push(pier)
    const addresses=city.a.concat([['Ласьвинская улица','18',-16717,-192,144385848]])
    for(const [street,number,x,z,id] of addresses){
      const a=normal(street)
      let entry=this.addresses.get(a)
      if(!entry){
        entry={key:a,short:streetName(street),rows:[],street}
        this.addresses.set(a,entry)
      }
      const p=row(street+', '+number,x,z,'address',{street,number,ref:id,id:'b'+id,numberKey:foldNum(number)})
      if(id===144385848)p.pose=[-16760,-150,11,.793,-.07]
      if(riverViews[id])p.pose=riverViews[id]
      const view=spot(siteByOSM[id])
      if(view&&Math.hypot(view.x-x,view.z-z)<97)p.pose=view.pose
      entry.rows.push(p);this.lookup.set(p.id,p)
      if(!this.features.has(id))this.features.set(id,p)
    }
    // A street's average position can land far from an irregular road. Anchor it to a real house.
    for(const [key,street] of this.addresses){
      const p=this.roads.get(key)
      if(!p||!street.rows.length)continue
      let best=1e12,x=p.x,z=p.z
      for(const b of street.rows){
        const d=(b.x-x)**2+(b.z-z)**2
        if(d<best){best=d;p.x=b.x;p.z=b.z}
      }
    }
  }
  districtAt(x,z){
    for(let i=0;i<this.polys.length;i++)for(const {bb,p,h} of this.polys[i]){
      if(x>=bb[0]&&x<=bb[2]&&z>=bb[1]&&z<=bb[3]&&inArea(p,h,x,z))return i
    }
    return -1
  }
  nearest(x,z,list=neighbourhoods,maxD=3400,filter=null){
    let d=maxD*maxD,out
    for(const p of list){
      const r=(p.x-x)**2+(p.z-z)**2
      if(r<d&&(!filter||filter(p))){out=p;d=r}
    }
    return out
  }
  region(x,z){
    const d=this.districtAt(x,z)
    const p=this.nearest(x,z,neighbourhoods,3700,p=>p.district===d)
    return {d,area:p?.title||'',name:d>=0?districtNames[d]+' район':'Окрестности Перми'}
  }
  detail(p){
    if(p.group==='district')return countPlaces(p.places.length)
    if(p.group==='coord')return tr('Координаты')
    const d=p.district??(p.district=this.districtAt(p.x,p.z))
    const title=p.group==='area'?'Микрорайон':p.group==='spot'?'Вид на город':p.group==='address'?'Адрес':typeLabels[p.type]||'Место'
    return tr(title)+' · '+(d>=0?districtNames[d]:tr('За городом'))
  }
  resolve(id){return this.lookup.get(id)}
  search(input,x=0,z=0,limit=14){
    const q=normal(input)
    if(!q)return []
    const coords=input.match(/^\s*(5[78][.,]\d+)\s*[,; ]\s*(5[56][.,]\d+)\s*$/)
    if(coords){
      const [a,b]=locate(+coords[1].replace(',','.'),+coords[2].replace(',','.'))
      return inside(a,b)?[row(input.trim(),a,b,'coord',{id:'xy'+a+','+b})]:[]
    }
    let simple=clean(q.replace(/^(г )?пермь (?=[а-я])/,'').replace(/ пермь$/,'').replace(/ (?:д |дом )(?=\d)/g,' '))||q
    let local=null
    for(const a of neighbourhoods)if(simple.startsWith(a.key+' ')&&/\d/.test(simple)&&simple.length>a.key.length+3){
      simple=clean(simple.slice(a.key.length));local=a;break
    }
    const tokens=simple.split(' ')
    const results=[]
    const distance=p=>Math.hypot(p.x-(local?.x??x),p.z-(local?.z??z))
    const add=(p,n)=>{
      if(results.length>limit*7&&n<results[results.length-1][1])return
      const rank=n+(rankDefault[p.group]??345)-Math.min(54,distance(p)*.002)-Math.min(18,p.title.length*.33)
      results.push([p,rank])
      if(results.length>limit*10){results.sort((a,b)=>b[1]-a[1]);results.length=limit*3}
    }
    const match=p=>{
      if(p.id==='letters'&&(q==='счастье'||q==='happiness'))return 786
      if(q==='сейчас'&&p.group==='other'&&p.title==='Счастье сейчас')return 1010
      if(p.key===q)return 920
      if(p.id==='philharmonic'&&simple==='филармония')return 931
      if(p.group==='spot'&&['мэрия','филармония','луговая','колизей','отель урал','гостиница урал'].includes(simple)&&(' '+p.extra+' ').includes(' '+simple+' '))return 895
      if(p.group==='district'&&p.key===simple+' район')return 784
      if(p.short===simple&&p.group!=='district')return 745
      if(p.key.startsWith(q+' '))return 514
      if(p.key.startsWith(q))return 462
      if(p.short.startsWith(simple))return 415
      if(p.extra&&(' '+p.extra+' ').includes(' '+q+' '))return 606
      if(p.words.includes(simple))return 271
      if(tokens.length>1&&tokens.every(t=>p.words.includes(t)))return 155
      return -1
    }
    for(const p of this.core){const n=match(p);if(n>=0)add(p,n)}
    const number=/(?:^| )(\d+[а-яa-z]?(?:[к/][0-9а-яa-z]+)?(?:[а-я])?)$/.exec(simple)
    const prefix=number?simple.slice(0,number.index).trim():simple
    if(prefix.length>1){
      const terms=prefix.replace(/^компрос$/,'комсомольский').split(' ')
      for(const a of this.addresses.values()){
        if(!terms.every(t=>a.key.includes(t)))continue
        const exact=a.short===prefix||a.key===prefix
        let count=0
        for(const p of a.rows){
          if(number){
            const key=number[1]
            if(!p.numberKey.startsWith(key))continue
            if(local&&distance(p)>6800)continue
            const region=p.district??(p.district=this.districtAt(p.x,p.z))
            add(p,(p.numberKey===key?1272:517)+(exact?138:0)-(region<0?84:0))
          }else if(count++<(exact?22:2))add(p,exact?244:124)
          else break
        }
      }
    }
    for(const p of this.others){
      const n=match(p)
      if(n>=0)add(p,n+(p.type===9?85:p.type===4?-31:p.type===1?15:0))
    }
    const unique=[],keys=new Set()
    for(const [p] of results.sort((a,b)=>b[1]-a[1])){
      const id=p.key||normal(p.title)
      if(p.group==='other'&&siteByOSM[p.ref]&&unique.some(r=>r.id===siteByOSM[p.ref]))continue
      if(p.group==='other'&&keys.has(id)&&unique.some(r=>r.group==='area'&&r.key===id))continue
      if(keys.has(id)&&unique.some(z=>(z.key||normal(z.title))===id&&Math.hypot(z.x-p.x,z.z-p.z)<310))continue
      if(p.group==='other'&&unique.some(q=>q.group==='spot'&&q.ref===p.ref&&p.ref))continue
      unique.push(p);keys.add(id)
      if(unique.length>=limit)break
    }
    return unique
  }
}
