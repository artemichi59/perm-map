import {ground,along,length,TAU} from './geo'
import {WHITE,STONE,ROOF,METAL,GLASS,WINDOW,PLAIN} from './mesh'
import {print} from './paint'

const navy=0x15356b,blue=0x2462b1,cream=0xf2efe3,coal=0x272727,steel=0x9aa5ac
const green=0x3c994b
const levels=[[0,.217],[.019,.332],[.16,.34],[.196,.292],[.196,.196],[.145,.192],[0,.196]]
function stack(f,x,z,n,color){
  for(let i=0;i<n;i++)f.lathe(x,i*.196-.03,z,levels,i===n-1?color:coal,PLAIN,10)
}
function flag(f,level){
  f.cylinder(0,-.18,0,.035,4.58,steel,METAL,6,.026)
  f.box(.432,2.82,0,.85,3.03,.031,blue,WHITE)
  for(const s of [-1,1]){
    const b=f.frame(.434,0,.017*s,s<0?Math.PI:0)
    if(!level){
      for(let i=0;i<5;i++)for(let j=0;j<3;j++)if((i+j)%2===0)b.face((i-2)*.17,1.393+j*.17,.002,.171,.171,cream,WHITE)
      for(const [i,c] of [...'МОТОПАРК'].entries())print(b,0,4.086-.247*i,.003,c,.245,.34)
    }
    for(let j=0;j<2;j++)b.box(0,1.865+j*.136,.001,.86,.074,.005,cream,WHITE,-.02)
  }
}
function bike(f,color){
  const metal=0xb3babd
  for(const x of [-.731,.731]){
    const r=x<0?.326:.345,[u,y,v]=f.point(x,0,0)
    const hub=r+ground(u,v)-y-.006
    const p=(a,s,z)=>[x+Math.cos(a)*s,hub+Math.sin(a)*s,z]
    for(let i=0;i<16;i++){
      const a=TAU*i/16,b=a+TAU/16
      f.quad(p(a,r,-.061),p(b,r,-.061),p(b,r,.061),p(a,r,.061),coal)
      for(const side of [-1,1]){
        const z=.063*side,A=side<0?b:a,B=side<0?a:b
        f.quad(p(A,r,z),p(B,r,z),p(B,r-.089,z),p(A,r-.089,z),coal)
        f.quad(p(A,r-.083,z),p(B,r-.083,z),p(B,r-.101,z),p(A,r-.101,z),metal,METAL)
      }
      if(i%2===0)f.beam([x,hub,0],p(a,r-.086,0),.009,metal,METAL,3)
    }
    f.beam([x,hub,-.092],[x,hub,.092],.048,steel,METAL,8)
  }
  f.beam([-.731,.33,.067],[.052,.42,.067],.047,metal,METAL)
  f.beam([-.6,.73,.117],[-.82,.87,.117],.054,steel,METAL)
  f.beam([-.677,.83,0],[-.086,.512,0],.044,metal,METAL)
  f.beam([-.825,.967,0],[-.482,.888,0],.068,color,WHITE,5,.125)
  f.beam([-.49,.88,0],[.286,.943,0],.131,coal,PLAIN,6)
  f.beam([-.12,.87,0],[.305,.889,0],.176,color,WHITE,6)
  f.box(-.034,.581,0,.396,.336,.304,0x444949,METAL)
  for(let i=0;i<4;i++)f.box(.04,.52+i*.053,0,.19,.022,.323,steel,METAL)
  for(const s of [-.096,.096])f.beam([.73,.326,s],[.427,1.15,s],.039,0xc79243,METAL)
  f.beam([.416,.825,0],[.932,.79,0],.086,color,WHITE)
  f.beam([.311,.433,0],[.31,.973,0],.051,steel,METAL)
  f.beam([.306,1.184,-.45],[.306,1.184,.45],.032,coal)
  f.beam([.429,1.101,0],[.306,1.183,0],.037,steel,METAL)
  f.box(.534,1,0,.072,.266,.285,cream,WHITE)
  f.box(-.367,.777,0,.316,.227,.289,cream,WHITE)
  print(f,-.367,.78,.147,'59',.19,.265,coal)
  f.beam([-.21,.439,.114],[-.39,0,.333],.018,coal)
}
function podium(f,level){
  const plinth=f.frame(0,0,0,-.025)
  for(const [i,num] of [[-1,2],[0,1],[1,3]]){
    const h=1.08-num*.196
    plinth.box(i*1.264,h/2-.14,0,1.254,h+.28,1.02,green,METAL)
    plinth.box(i*1.264,h,.006,1.258,.048,1.06,0x297440,METAL)
    print(plinth,i*1.264,h*.51,.516,num.toString(),.433,.6)
  }
  for(const x of [-3.54,2.8])flag(f.frame(x,0,-.784),level)
}

export function workshop(g,b,d,level){
  const {x,z,a,w,base,top}=d,D=d.d,H=top-base
  const f=g.frame(x,base,z,a),front=D*.5
  f.box(0,H/2-.425,0,w,H+.85,D,0xe2be6d,STONE)
  f.box(0,-.341,0,w+.08,1.31,D+.08,0x656567,STONE)
  f.box(0,H-.057,0,w+.24,.34,D+.26,navy,METAL)
  for(const side of [0,Math.PI]){
    const s=f.frame(0,0,0,side)
    s.quad([-w/2-.19,H,front+.25],[w/2+.19,H,front+.25],[w/2+.19,H+.86,0],[-w/2-.19,H+.86,0],0x4b6883,ROOF)
    for(let i=-2;i<3;i++){
      const u=i*3.56
      s.face(u,5.02,front+.032,2.32,1.357,cream,METAL)
      s.face(u,5.02,front+.047,2.169,1.205,0x3a4a55,WINDOW)
      if(level<2)s.face(u,5.02,front+.061,.085,1.24,cream,METAL)
      if(side===0){
        s.box(u,1.54,front+.084,3.12,3.295,.193,navy,METAL)
        s.face(u,1.459,front+.19,2.909,3.142,i===2?0xaaccdb:blue,METAL)
        if(!level){
          for(let j=0;j<9;j++)s.face(u,.34+j*.302,front+.2,2.906,.019,navy,METAL)
          for(let j=-1;j<=1;j++)s.face(u+j*.866,2.248,front+.21,.78,.35,0x344658,GLASS)
        }
      }else{
        s.face(u,1.74,front+.04,2.18,1.398,0x374d5b,WINDOW)
        if(level<2)s.face(u,1.74,front+.067,.076,1.404,cream,METAL)
      }
    }
    const sign=s.frame(0,3.672,front+.19)
    sign.box(0,0,0,18.88,.975,.172,navy,METAL)
    if(level<2)print(sign,0,0,.093,'МОТОПАРК   СВЕТЛАЯ ГОРА',.793,15.8)
    const end=s.frame(w/2,0,0,-Math.PI/2)
    end.tri([-front,H,0],[front,H,0],[0,H+.857,0],blue,METAL)
    end.box(-2.4,1.152,.048,1.68,2.875,.122,navy,METAL)
    end.face(-2.4,1.12,.114,1.476,2.663,blue,METAL)
    for(let j=0;j<2;j++)end.face(1.83,1.71+3.29*j,.06,2.39,1.391,0x344658,WINDOW)
  }
  if(level>1)return
  const spot=(u,v,yaw=0)=>{
    const [X,,Z]=f.point(u,0,v)
    return g.frame(X,ground(X,Z),Z,a+yaw)
  }
  podium(spot(-6.2,14.28,.228),level)
  for(const i of [0,1,2])stack(spot(9.9,6.55+i*.726),0,0,3,i===1?cream:coal)
  if(!level){
    bike(spot(4.54,9.84,.39),0xe05322)
    bike(spot(7.16,9.31,.492),blue)
    bike(spot(1.85,10.37,.54),green)
  }
}
export function paddock(ctx,occ){
  for(const c of [ctx,occ]){
    c.save()
    c.translate(-10310.45,-4723.29)
    c.rotate(-.24756)
    c.fillStyle=c===ctx?'#3200ce':'#fff'
    c.beginPath()
    c.roundRect(-15,-12.52,34.7,33.19,4)
    c.fill()
    c.lineWidth=c===occ?16:7
    c.strokeStyle=c===ctx?'#3200cf':'#fff'
    c.beginPath()
    c.moveTo(13,13);c.quadraticCurveTo(18,17,22,19);c.lineTo(22.9,29);c.stroke()
    if(c===ctx){
      c.fillStyle='#8d210b'
      c.fillRect(-10.3,4,20.7,3.872)
    }
    c.restore()
  }
}

// Place coloured stakes and stacks on the outside of a bend only. Reject
// parallel, crossing and return paths including those within the same way.
export function cornerMarkers(g,w,level,index){
  const p=w[4],kart=w[0]===18
  const total=length(p),width=w[1]/2
  let previous=-20
  for(let d=5;d<total-4;d+=2.5){
    const before=along(p,d-4.8)[2],after=along(p,d+4.8)[2]
    const turn=Math.atan2(Math.sin(after-before),Math.cos(after-before))
    if(Math.abs(turn)<.474||d-previous<13)continue
    const side=-Math.sign(turn)
    const [x,z,a]=along(p,d,side*(width+1.38))
    if(index.overlaps(x,z,1.09,null,r=>r[0]<=8||r[0]===18||r[0]===19)||index.house(x,z,1))continue
    previous=d
    const t=g.frame(x,ground(x,z),z,a)
    if(kart){
      for(let i=-2;i<=2;i++){
        const [u,,v]=t.point(i*.707,0,0)
        if(i&&index.overlaps(u,v,.78,null,r=>r[0]===18||r[0]===19))continue
        if(!level)stack(g.frame(u,ground(u,v),v),0,0,2,i%2===0?0xcc3b2f:cream)
        else g.cylinder(u,ground(u,v)-.067,v,.329,.452,i%2===0?0xbc2b23:cream,METAL,7)
      }
    }else{
      t.cylinder(0,-.19,0,.067,1.04,0xe56826,WHITE,6)
      t.cylinder(0,.604,0,.071,.148,cream,WHITE,6)
      if(!level&&Math.abs(turn)>.79)stack(t,0,0,2,coal)
    }
  }
}
