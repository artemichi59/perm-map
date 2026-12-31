import {circuitKind} from './raceway-index'
import {tr} from './i18n'
import {X0,X1,Z0,Z1,T,bounds,clamp,cell,center,nearby,along,length,closest} from './geo'
import {districts,neighbourhoods,highlights,districtNames} from './places'

function trace(path,p,closed=false){
  if(p.length<4)return
  path.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)path.lineTo(p[i],p[i+1])
  if(closed)path.closePath()
}
function shape(path,p,h){
  trace(path,p,true)
  if(h)for(const hole of h)trace(path,hole,true)
}
function pathFor(polygons){
  const path=new Path2D()
  for(const [p,h] of polygons)shape(path,p,h)
  return path
}
const accent='#f3562f',ink='#283136',sand='#eee9df',aqua='#86bdd6'
const initial=['Закамск','Крым','Центр','Гайва','Новые Ляды','Мотовилиха','Голованово','Балатово','Крохалёва','Парковый','Заостровка','Камская долина','Бахаревка','Садовый','Лёвшино']
const names=[...neighbourhoods].sort((a,b)=>priority(a)-priority(b))
function priority(a){
  const j=initial.indexOf(a.title)
  return j<0?50:j
}
const waters=[[-2116,-2159,'К А М А',-.12],[1397,-2663,'К А М А',-.42],[-11520,-2065,'К А М А',-.22],[-21122,6710,'К А М А',.21],[5270,-6956,'К А М А',-1.17],[7180,-16362,'Камское водохранилище',-.17]]
const containsBox=(a,b)=>a[0]<=b[2]&&a[1]<=b[3]&&a[2]>=b[0]&&a[3]>=b[1]
function marker(ctx,cx,cy,angle,sz){
  ctx.save();ctx.translate(cx,cy);ctx.rotate(angle)
  const grad=ctx.createLinearGradient(0,0,0,-sz*4.3)
  grad.addColorStop(0,'rgba(244,82,34,.34)');grad.addColorStop(1,'rgba(243,100,62,0)')
  ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,sz*4.4,-2.12,-1.02);ctx.fill()
  ctx.beginPath();ctx.moveTo(0,-sz*1.13);ctx.lineTo(sz*.86,sz*.93);ctx.lineTo(0,sz*.63);ctx.lineTo(-sz*.86,sz*.93);ctx.closePath()
  ctx.strokeStyle='#fff';ctx.lineWidth=3.8;ctx.lineJoin='round';ctx.shadowColor='#521a0a77';ctx.shadowBlur=4;ctx.shadowOffsetY=2;ctx.stroke()
  ctx.shadowColor='transparent';ctx.fillStyle=accent;ctx.fill()
  ctx.restore()
}
function resize(c,w,h,dpr){
  const W=Math.ceil(w*dpr),H=Math.ceil(h*dpr)
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;return true}
  return false
}
function stroke(c,p,col,w){
  if(!p)return
  c.strokeStyle=col;c.lineWidth=w;c.stroke(p)
}
function fill(c,p,col){
  if(!p)return
  c.fillStyle=col;c.fill(p,'evenodd')
}
function roads(){
  return Array.from({length:20},()=>new Path2D())
}
export class Atlas{
  constructor(city,player,mini,canvas,choose){
    this.player=player;this.city=city;this.mini=mini;this.canvas=canvas;this.choose=choose
    this.back=document.createElement('canvas')
    this.base=document.createElement('canvas')
    this.woods=pathFor(city.f);this.river=pathFor(city.w)
    this.boundaries=city.d.map(([,ps])=>pathFor(ps))
    this.general=roads()
    for(const [k,p] of city.r)trace(this.general[k===3?circuitKind(p,true):k],p)
    this.zoom=.02;this.cx=0;this.cz=-2200
    this.marks=[];this.dirty=true;this.active=false
    this.last=-100
    this.events()
    document.fonts.ready.then(()=>this.dirty=true)
  }
  events(){
    const c=this.canvas,touches=new Map()
    let drag,pinch
    const metrics=()=>{
      const [a,b]=[...touches.values()]
      return a&&b?[Math.hypot(a.x-b.x,a.y-b.y),(a.x+b.x)*.5,(a.y+b.y)*.5]:[0,0,0]
    }
    c.addEventListener('pointerdown',e=>{
      e.preventDefault()
      c.setPointerCapture(e.pointerId)
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:e.clientX,v:e.clientY,dragged:touches.size>0}
      touches.set(e.pointerId,{x:drag.x,y:drag.y})
      pinch=metrics()
      c.classList.add('drag')
    })
    c.addEventListener('pointermove',e=>{
      if(!touches.has(e.pointerId)||!drag)return
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(touches.size>1){
        const [d,x,y]=metrics()
        if(pinch[0]&&d>0)this.scale(d/pinch[0],x,y)
        this.pan(x-pinch[1],y-pinch[2])
        pinch=[d,x,y];return
      }
      if(drag.id!==e.pointerId)return
      if(!drag.dragged&&Math.hypot(e.clientX-drag.u,e.clientY-drag.v)<5)return
      drag.dragged=true
      this.pan(e.clientX-drag.x,e.clientY-drag.y)
      drag.x=e.clientX;drag.y=e.clientY
    })
    const end=e=>{
      if(!touches.size)return
      touches.delete(e.pointerId)
      c.classList.remove('drag')
      if(!drag||drag.id!==e.pointerId)return
      if(!drag.dragged&&e.type==='pointerup'){
        const r=c.getBoundingClientRect(),x=e.clientX-r.x,y=e.clientY-r.y
        let chosen=this.marks.find(m=>x>=m.box[0]&&x<=m.box[2]&&y>=m.box[1]&&y<=m.box[3])
        const a=this.cx+(x-r.width/2)/this.zoom,b=this.cz+(y-r.height/2)/this.zoom
        if(chosen?.place||a>X0&&a<X1&&b>Z0&&b<Z1)this.choose(chosen?.place||{group:'coord',x:a,z:b})
      }
      drag=null
    }
    c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end)
    c.addEventListener('wheel',e=>{
      e.preventDefault();this.scale(Math.exp(clamp(-e.deltaY*(e.deltaMode?14:1)*.0027,-1,1)),e.clientX,e.clientY)
    },{passive:false})
    addEventListener('resize',()=>{this.dirty=true;this.mx=null})
  }
  get fit(){return Math.min((this.canvas.clientWidth-32)/(X1-X0),(this.canvas.clientHeight-90)/(Z1-Z0))}
  open(fit=true){
    this.active=true;this.dirty=true
    this.place=null
    if(fit)this.all()
    else this.locate()
  }
  all(){
    this.cx=0;this.cz=-2860;this.zoom=Math.max(.003,this.fit*1.13);this.dirty=true
  }
  locate(){
    this.cx=this.player.x;this.cz=this.player.z;this.zoom=clamp(this.canvas.clientWidth/3400,.16,.58)
    this.dirty=true
  }
  pan(dx,dy){
    this.cx=clamp(this.cx-dx/this.zoom,X0,X1)
    this.cz=clamp(this.cz-dy/this.zoom,Z0,Z1);this.dirty=true
  }
  scale(f,x,y){
    const r=this.canvas.getBoundingClientRect()
    const next=clamp(this.zoom*f,this.fit*.85,4.6)
    if(x!==undefined)this.pan((x-r.x-r.width/2)*(this.zoom/next-1),(y-r.y-r.height/2)*(this.zoom/next-1))
    this.zoom=next;this.dirty=true
  }
  draw(c,w,h,dpr,x,z,s,small=false,dark=false){
    const sks=s*dpr,ctx=c.getContext('2d',{alpha:false}),att=1/s
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.fillStyle=dark?'#142126':'#d4d6ce'
    ctx.fillRect(0,0,w,h)
    ctx.save();ctx.translate(w*.5,h*.5);ctx.scale(s,s);ctx.translate(-x,-z)
    ctx.fillStyle=dark?'#202d33':sand
    ctx.fillRect(X0,Z0,X1-X0,Z1-Z0)
    ctx.lineCap=ctx.lineJoin='round'
    if(!small)for(const p of this.boundaries)fill(ctx,p,dark?'#28373f':'#f4f0e7')
    fill(ctx,this.woods,dark?'#1b3033':'#c5d7bd')
    let routes=this.general,labels=[],houseNumbers=[]
    if(s>(small?0:.216)&&!dark){
      const a=x-w*.5*att,b=z-h*.5*att,u=x+w*.5*att,v=z+h*.5*att
      const ext=[a-160,b-160,u+160,v+160]
      const paths=roads(),houses=new Path2D(),green=new Path2D(),square=new Path2D()
      const maxCols=Math.ceil((u-a)/T)+2,maxRows=Math.ceil((v-b)/T)+2
      if(maxCols*maxRows<140){
        routes=paths
        for(let i=Math.floor(ext[0]/T);i<=Math.floor(ext[2]/T);i++)for(let j=Math.floor(ext[1]/T);j<=Math.floor(ext[3]/T);j++){
          const tile=cell(i,j)
          if(!tile)continue
          for(const [k,,p,h] of tile.s){
            if(k===9||k===17||k===8||k===4)shape(green,p,h)
            if(k===3||k===2||k===11)shape(square,p,h)
          }
          for(const item of tile.b){
            const [,k,n,,roof,p,h]=item
            const bb=bounds(p)
            if(!containsBox(ext,bb))continue
            shape(houses,p,h)
            if(!small&&s>.98&&item[8]&&(bb[2]-bb[0])*s>23){
              const num=item[8].split(', ').pop()
              if(num.length<=6)houseNumbers.push([num,...center(p)])
            }
          }
          for(const [k,width,flags,name,p] of tile.w){
            if(k===9||k===10||k===11||k===15||k===17||flags&4)continue
            trace(paths[k],p)
            if(name&&!small&&s>.306&&k<=3){
              const len=length(p)
              if(len*s>76)labels.push([name,k,...along(p,len*.5),len])
            }
          }
        }
        fill(ctx,square,'#e1ded7')
        fill(ctx,green,'#c1d7b4')
        fill(ctx,houses,small?'#c9c2b6':'#d4ccc0')
        if(s>.85)stroke(ctx,houses,'#beb8ad',att*.64)
      }
    }
    fill(ctx,this.river,dark?'#0c1c25':aqua)
    stroke(ctx,routes[12],dark?'#0d1b23':aqua,Math.max(att*.72,2))
    const m=s=>Math.max(s,att*.4)
    if(s>.116){
      stroke(ctx,routes[19],'#c79e6b',m(7.9))
      stroke(ctx,routes[18],'#999196',m(6.3))
      stroke(ctx,routes[6],'#d5c4a2',m(1.69))
      stroke(ctx,routes[5],'#fffdf9',m(1.88))
      stroke(ctx,routes[14],'#fffbf1',m(3))
      stroke(ctx,routes[4],'#fffdfa',Math.max(att*.7,3.11))
    }
    stroke(ctx,routes[7],dark?'#304148':'#bab8b4',Math.max(att*.75,2.9))
    if(s>.073){ctx.setLineDash([att*4,att*5]);stroke(ctx,routes[7],'#f8f5ef',Math.max(att*.5,1.34));ctx.setLineDash([])}
    const widths=[0,Math.max(2.76*att,11),Math.max(1.87*att,8),Math.max(att*.92,5.64)]
    for(let k=3;k>=1;k--){
      if(k===3&&s<.012&&!dark)continue
      if(!dark)stroke(ctx,routes[k],'#c6beb075',widths[k]+(k===3?.5:1.2)*att)
      stroke(ctx,routes[k],dark?(k===1?'#47555e':k===2?'#35474d':'#30434b'):k===1?'#ffcf85':k===2&&s<.098?'#fff5de':'#fff',widths[k])
    }
    if(!dark&&s>.109)stroke(ctx,routes[8],'#c09489',Math.max(att*.8,1.46))
    stroke(ctx,routes[13],dark?'#354349':'#b7b5b1',m(29))
    if(!small&&!dark&&s<.155){
      ctx.setLineDash([6*att,4*att])
      for(const bd of this.boundaries)stroke(ctx,bd,'#68656c66',att*.93)
      ctx.setLineDash([])
    }
    ctx.restore()
    if(dark)return
    const project=(a,b)=>[w*.5+(a-x)*s,h*.5+(b-z)*s],boxes=[]
    const label=(str,X,Z,size,col=ink,angle=0,area=0,weight=800,place=null)=>{
      const [tx,ty]=project(X,Z)
      if(tx<-50||ty<-20||tx>w+50||ty>h+20)return false
      ctx.font=weight+' '+size+'px Manrope, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
      const half=ctx.measureText(str).width*.5
      const u=Math.abs(Math.cos(angle))*half+Math.abs(Math.sin(angle))*size*.5+4,v=Math.abs(Math.sin(angle))*half+size*.55+3
      const box=[tx-u-area,ty-v,tx+u,ty+v]
      if(boxes.some(b=>containsBox(b,box)))return false
      if(place)this.marks.push({place,box})
      boxes.push(box)
      ctx.save();ctx.translate(tx,ty);ctx.rotate(angle)
      ctx.fillStyle=col;ctx.lineWidth=area?4.1:3;ctx.strokeStyle=area?'#fffef9':'#fffcf4d8'
      if(area){
        ctx.beginPath();ctx.arc(-half-8,0,4,0,Math.PI*2);ctx.stroke();ctx.fill()
      }
      ctx.strokeText(str,0,0);ctx.fillText(str,0,0);ctx.restore();return true
    }
    if(!small){
      this.marks=[]
      if(s<.038){
        for(const p of names.filter(p=>priority(p)<50))label(p.title,p.x,p.z,s<.011?11:14,ink,0,0,800,p)
      }
      if(s>.021){
        for(const p of highlights){
          const [u,v]=project(p.x,p.z)
          if(u<0||v<0||u>w||v>h)continue
          if(s>.059&&label(p.title,p.x+(4.46*p.title.length+13)/s,p.z,13,'#b74024',0,18,800,p))continue
          if(boxes.some(b=>containsBox(b,[u-6,v-6,u+6,v+6])))continue
          ctx.beginPath();ctx.arc(u,v,s>.04?4.6:3.3,0,Math.PI*2)
          ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.fillStyle=accent;ctx.stroke();ctx.fill()
          const box=[u-9,v-9,u+9,v+9];this.marks.push({place:p,box});boxes.push(box)
        }
      }
      if(s>.017&&s<.56)for(const p of names)label(p.title,p.x,p.z,s<.039?11:s<.105?13:16,'#303e44',0,0,800,p)
      for(const [a,b,str,angle] of waters)label(str,a,b,13,'#306988',angle,0,700)
      if(s>.12){
        const seen=new Set()
        for(const [name,k,a,b,angle] of labels.sort((a,b)=>a[1]-b[1]||b[5]-a[5])){
          if(seen.has(name))continue
          const short=name.replace(/улица /,'ул. ').replace(/ улица/,' ул.').replace(/проспект/,'пр-т')
          if(label(short,a,b,k===1?13:11,'#655f58',angle+(Math.cos(angle)<0?Math.PI:0),0,700))seen.add(name)
        }
        for(const [n,a,b] of houseNumbers)label(n,a,b,10,'#766e61',0,0,700)
      }
      const A=80/s,P=Math.pow(10,Math.floor(Math.log10(A))),bar=(A/P>5?5:A/P>2?2:1)*P
      ctx.fillStyle=ink;ctx.textBaseline='bottom';ctx.font='700 11px Manrope';ctx.textAlign='center'
      ctx.strokeStyle='#fff';ctx.lineWidth=2.25
      const tx=26+bar*s*.5,ty=h-38,t=bar>=1000?bar/1000+' '+tr('км'):bar+' '+tr('м')
      ctx.strokeText(t,tx,ty);ctx.fillText(t,tx,ty)
      ctx.fillRect(26,ty+2,bar*s,2);ctx.fillRect(26,ty-1,1.5,5);ctx.fillRect(26+bar*s,ty-1,1.5,5)
    }
  }
  poster(c){
    const w=innerWidth/2,h=innerHeight/2
    resize(c,w,h,1)
    this.draw(c,w,h,1,-1267,-1905,Math.max(w/14700,h/14700),false,true)
  }
  update(t){
    const {x,z,camera:{yaw},altitude}=this.player
    if(this.active){
      const c=this.canvas,dpr=Math.min(devicePixelRatio||1,1.65),w=c.clientWidth,h=c.clientHeight
      if(!w||!h)return
      if(this.px!==x||this.pz!==z||this.pa!==yaw||this.selection!==this.place||this.dirty){
        if(resize(this.base,w,h,dpr)||this.dirty)this.draw(this.base,w,h,dpr,this.cx,this.cz,this.zoom)
        resize(c,w,h,dpr)
        const ctx=c.getContext('2d')
        ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(this.base,0,0)
        ctx.setTransform(dpr,0,0,dpr,0,0)
        const xy=(a,b)=>[w/2+(a-this.cx)*this.zoom,h/2+(b-this.cz)*this.zoom]
        if(this.place){
          const [x,z]=xy(this.place.x,this.place.z)
          ctx.beginPath();ctx.arc(x,z,11,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle=accent;ctx.stroke()
          ctx.fillStyle='#fb654451';ctx.fill()
        }
        marker(ctx,...xy(x,z),yaw,12)
        this.px=x;this.pz=z;this.pa=yaw;this.selection=this.place;this.dirty=false
      }
      return
    }
    if(t-this.last<.072)return
    const c=this.mini,w=c.clientWidth,h=c.clientHeight,dpr=Math.max(1.3,Math.min(devicePixelRatio,2))
    if(w===0||h===0)return
    const scale=clamp(.223/(1+Math.max(0,altitude-40)/280),.045,.23)
    const moved=this.mx==null||Math.abs(x-this.mx)*scale>1||Math.abs(z-this.mz)*scale>1||Math.abs(scale-this.ms)>.006
    if(!moved&&this.ma===yaw)return
    if(moved&&t-this.lastBase<.145&&this.ma===yaw)return
    this.last=t
    if(resize(this.back,w,h,dpr)||moved&&(this.lastBase===undefined||t-this.lastBase>=.145)){
      this.draw(this.back,w,h,dpr,x,z,scale,true)
      this.mx=x;this.mz=z;this.ms=scale;this.lastBase=t
    }
    this.ma=yaw
    resize(c,w,h,dpr)
    const ctx=c.getContext('2d');ctx.setTransform(1,0,0,1,0,0)
    ctx.drawImage(this.back,0,0)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    marker(ctx,w*.5,h*.5,yaw,10)
  }
}
