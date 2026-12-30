import * as THREE from 'three'
import {Batches} from './batches'
import {vehicle,paintColors,sizes,widths} from './vehicles'
import {drawRails} from './rail-display'
import {RoadTraffic} from './roads'
import {clamp,rand,pick,hash,waterAt,ground,along,length,TAU} from './geo'

export const fairway=[
  -26150,-6830,-25420,-6000,-24750,-5000,-24450,-3850,-24405,-2970,-24510,-2020,-24808,-994,-25055,0,-25200,1250,-25155,2480,-24810,3530,-24310,4500,-23440,5490,-22650,5950,-21460,6410,-20300,6760,-19220,6070,-18400,5160,-17720,3960,-17270,2760,-16750,1450,-16020,548,-15120,-298,-14000,-1030,-12000,-1960,-10600,-2214,-10000,-2120,-8080,-1690,-6540,-1550,-5340,-1580,-4530,-1670,-3910,-1750,-3020,-1870,-2020,-2040,-1000,-2175,0,-2390,1000,-2720,2000,-3215,3000,-3990,4000,-4880,4860,-5920,5320,-7010,5440,-8000,5810,-9030,6070,-10000,6170,-10960,6030,-11800,5960,-12360
]
const len=length(fairway)
const white=0xfce7ba,red=0xf84118
export class Glows{
  constructor(view){
    const g=new THREE.BufferGeometry()
    this.n=0
    const count=5600
    this.p=new THREE.BufferAttribute(new Float32Array(count*3),3)
    this.col=new THREE.BufferAttribute(new Float32Array(count*4),4)
    g.setAttribute('position',this.p);g.setAttribute('tint',this.col)
    this.m=new THREE.Points(g,new THREE.ShaderMaterial({
      uniforms:{size:{value:720},density:view.u.density},transparent:true,
      blending:THREE.AdditiveBlending,depthWrite:false,
      vertexShader:`
        attribute vec4 tint;varying vec4 glow;uniform float size;uniform float density;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          float d=max(.11,-mv.z);
          gl_Position=projectionMatrix*mv;
          gl_Position.z-=.000003*gl_Position.w;
          gl_PointSize=clamp(size*tint.a/d,3.5,163.);
          glow=vec4(tint.rgb,exp(-d*density)*smoothstep(.04,2.,d));
        }`,
      fragmentShader:`
        varying vec4 glow;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          float a=pow(max(0.,1.-r),3.);
          gl_FragColor=vec4(glow.rgb,glow.a*(a*.59+pow(a,9.)*.61));
        }`
    }))
    this.m.frustumCulled=false;this.m.renderOrder=12
    view.scene.add(this.m);this.view=view
  }
  begin(){
    this.n=0;this.m.material.uniforms.size.value=this.view.canvas.height
  }
  add(x,y,z,tint,width,amp){
    if(this.n>=this.p.count||amp<.006)return
    this.p.setXYZ(this.n,x,y,z)
    this.col.setXYZW(this.n++,(tint>>16)*amp/255,(tint>>8&255)*amp/255,(tint&255)*amp/255,width)
  }
  end(){
    this.m.geometry.setDrawRange(0,this.n)
    this.m.visible=!!this.n
    if(this.n){this.p.needsUpdate=true;this.col.needsUpdate=true}
  }
}
export class Mobility{
  constructor(view,world,glows){
    this.view=view;this.world=world;this.glows=glows
    this.batches=new Batches(view)
    this.traffic=new RoadTraffic()
    this.shadow=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI*.5),new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,
      vertexShader:`
        varying vec2 coord;
        void main(){
          coord=uv*2.-1.;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 coord;
        void main(){vec2 q=coord*coord;float r=pow(dot(q,q),.32);gl_FragColor=vec4(.046,.042,.055,(1.-smoothstep(.38,1.,r))*.63);}`
    }),1750)
    this.shadow.frustumCulled=false;this.shadow.count=0;view.scene.add(this.shadow)
    this.fleet=[]
    const r=rand(176711)
    for(let i=0;i<110;i++){
      const k=i%9===1?8:i%4===1?9:7
      this.fleet.push({s:(i+r()*.64)*len/110,v:(r()>.5?1:-1)*(k===7?6.5+r()*6:k===8?4.51:1.7),k,offset:k===8?r()*90-45:r()*473-227})
    }
    this.count=0;this.boats=[]
  }
  contactShadow(x,y,z,u,v,pitch,w,h){
    if(this.shadow.count>=1750)return
    const i=this.shadow.count++*16,b=this.shadow.instanceMatrix.array
    b[i]=u*w;b[i+1]=pitch*w;b[i+2]=v*w
    b[i+4]=-u*pitch;b[i+5]=1;b[i+6]=-v*pitch
    b[i+8]=-v*h;b[i+9]=0;b[i+10]=u*h
    b[i+12]=x;b[i+13]=y+.07;b[i+14]=z
  }
  draw(k,x,y,z,a,pitch,bank,col,dist,brake=0,parked=false,travel=0,plate=0,steering=0){
    const d=Math.max(dist,Math.abs(this.view.camera.position.y-y))
    if(d>1470&&k!==8)return
    const q=d<(k>3?104:67)?0:d<(k>3?368:206)?1:2
    const extent=k===8?28:k===9?16:k===4||k===11?8:4.5
    if(dist&&this.view.actor&&!this.view.actor(x,y+1,z,extent,q<2?(k>2?4:2.6):0))return
    let id=k*3+q
    let m=this.batches.entries.get(id)
    if(!m)m=this.batches.init(id,vehicle(k,q),q===2?1330:q===1?541:181,q<=1,q<2||k===8)
    if(!this.batches.add(m,x,y,z,a,col,pitch,bank,1,parked?-1:brake?1:0,travel,plate%32+.5+steering*.5))return
    this.count++
    const u=Math.cos(a),v=Math.sin(a)
    if((k<7||k===11||k===12)&&d<478)this.contactShadow(x,y,z,u,v,pitch,sizes[k]*1.265,widths[k]*1.42)
    const lamp=this.view.u.lampTime.value
    if(!parked&&lamp>.085&&k!==7&&k!==8&&k!==9){
      const l=sizes[k]*.5+.11,r=widths[k]*.341
      for(let dir of [-1,1]){
        const t=l*dir
        if((this.eyeX-x)*u*dir+(this.eyeZ-z)*v*dir< -1.1)continue
        for(const side of [-1,1]){
          this.glows.add(x+t*u-r*v*side,y+(k===0?.567:.72)+pitch*t,z+t*v+r*u*side,dir===1?white:red,dir===1?2.491:1.327,dir===1?lamp*1.55:lamp*(brake?1.59:.84))
        }
      }
    }
  }
  update(x,z,time,dt,player,options={}){
    const q=this.view.high?1:.6
    this.view.updateLens?.(this.world.water)
    this.eyeX=x;this.eyeZ=z
    this.batches.begin();this.shadow.count=0;this.count=0
    this.traffic.rail.rider=player?.ride||null
    this.traffic.rail.season(this.view.season==='winter')
    const lamp=this.view.u.lampTime.value
    this.traffic.park(this.world,x,z,player?.obstacle)
    this.traffic.update(x,z,time,dt,(options.traffic??1)*q,player?.obstacle,player?.grid.get(x,z),this.view)
    drawRails(this,x,z)
    for(const car of this.traffic.cars){
      const d=Math.hypot(x-car.x,z-car.z)
      this.draw(car.k,car.x,car.y,car.z,car.a,car.pitch,0,car.tint,d,car.slow,false,car.distance,car.id,car.steering)
    }
    for(const c of this.world.items.values()){
      if(c.level>1)continue
      if(c.parked)for(const spot of c.parked){
        if(spot.hidden)continue
        const [cx,cz,a,k,tilt]=spot
        const d=Math.hypot(cx-x,cz-z)
        if(d>(q<1?580:859))continue
        const color=paintColors[hash(cx*10,cz*10)%paintColors.length]
        this.draw(k,cx,(spot.height??=ground(cx,cz))+.012,cz,a,tilt,0,color,d,0,true,0,hash(cx*10,cz*10))
      }
      if(lamp>.04&&c.spots)for(const [u,y,v,t] of c.spots){
        this.glows.add(u,y,v,t===1?0xe5f3ff:0xffd38a,4.24,lamp*1.25)
      }
    }
    this.boats.length=0
    if(this.view.season!=='winter'&&this.world.water!==null){
      for(const b of this.fleet){
        const j=((b.s+time*b.v)%len+len)%len
        const [X,Z,a]=along(fairway,j,b.offset)
        const dist=Math.hypot(x-X,z-Z)
        if(dist>2130)continue
        const y=waterAt(X,Z)
        if(y!==0)continue
        const angle=a+(b.v<0?Math.PI:0)
        const wobble=Math.sin(j*.08+time)*.016
        this.draw(b.k,X,y+wobble,Z,angle,wobble*.63,wobble,0xffffff,dist)
        this.boats.push([X,Z,angle,b.k])
      }
    }
    if(player?.vehicle){
      const p=player.vehicle
      this.draw(p.k,p.x,p.y,p.z,p.a,p.pitch||0,p.bank||0,p.color,0,p.brake,false,p.distance,0,p.steering)
    }
    this.batches.end()
    this.shadow.instanceMatrix.needsUpdate=true
  }
}
