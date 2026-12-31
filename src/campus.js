import {ground,TAU} from './geo'
import {METAL,STONE,WINDOW,GLASS,ROOF,LIGHT,BRICK} from './mesh'
import {arch,column,each,entrance,glazing,hipped,pediment,letters} from './architecture'
import {print} from './paint'
import {windowBay} from './kurya'
import {gates,columns,entrance12,portico,crest,campusPoint} from './campus-plan'

const cream=0xf3eee3,ochre=0xecc05f,white=0xf3f2e9,red=0x95323a,iron=0x34383d,glass=0x374857,zinc=0x9b9fa3
const post=0x60686c,brick=0xba6946,sepia=0x57423d
function fan(f,x,y,width,z=.101){
  const r=width/2,p=(a,t,h=z)=>[x-t*Math.cos(a),y+t*Math.sin(a),h]
  const o=[x,y,z]
  for(let i=0;i<16;i++){
    const a=i*Math.PI/16,b=(i+1)*Math.PI/16
    f.tri(p(a,r),o,p(b,r),glass,WINDOW)
    f.quad(p(a,r),p(b,r),p(b,r+.11),p(a,r+.11),white,STONE)
    f.beam(p(a,r*.54,z+.025),p(b,r*.54,z+.025),.037,white,METAL,4)
    if(i%2===0)f.beam(p(a,r*.531,z+.025),p(a,r,z+.025),.032,white,METAL,4)
  }
  f.box(x,y,z,width+.27,.097,.18,white,STONE)
  f.box(x,y+r*.27,z+.019,.075,r*.54,.062,white,STONE)
}
function universitySeal(f,level){
  const z=3.875,c=0x9e2837
  f.beam([0,13.68,z-.24],[0,13.68,z],1.165,c,METAL,32)
  const edge=i=>[1.165*Math.cos(TAU*i/32),13.68+1.165*Math.sin(TAU*i/32),z+.001]
  for(let i=0;i<32;i++)f.tri([0,13.68,z+.001],edge(i),edge(i+1),c,METAL)
  if(level)return
  for(const r of [1.07,.804]){
    const p=a=>[r*Math.cos(a),13.68+r*Math.sin(a),z+.011]
    for(let i=0;i<38;i++)f.beam(p(TAU*i/38),p(TAU*(i+1)/38),.016,cream,METAL,3)
  }
  each(5,.8,x=>f.face(x,13.71,z+.018,.076,.54,white))
  f.tri([-.605,13.989,z+.014],[.605,13.989,z+.014],[0,14.271,z+.014],cream)
  f.face(0,13.422,z+.014,1.09,.073,white)
  print(f,0,13.251,z+.015,'1916',.22,.82)
}
function fifthBlock(g,b,d,level){
  const {p,lo}=d,h=9.41,y=12.353
  const [X,Z,a]=portico
  const f=g.frame(X,y,Z,a)
  // Use the angular footprint for the full side and courtyard wings.
  g.polygon(p,null,y+h,zinc,ROOF)
  for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length
    const dx=p[i]-p[j],dz=p[i+1]-p[j+1],len=Math.hypot(dx,dz)
    const wall=g.frame((p[i]+p[j])/2,y,(p[i+1]+p[j+1])/2,Math.atan2(dz,dx))
    wall.face(0,(h+lo-y-.51)*.5,0,len,h+y-lo+.51,ochre,STONE)
    wall.face(0,-.1,.026,len,4.65,0xead5aa,STONE)
    wall.face(0,(lo-y-.04)*.5,.048,len,y-lo+.99,0x943d38,STONE)
    wall.box(0,h-.25,0,len+.33,.36,.5,cream,STONE)
    wall.box(0,h,.035,len+.47,.19,.72,zinc,ROOF)
    if(len<3.1)continue
    const front=Math.abs(p[i]+2321.8)<.19
    if(front)continue
    const n=Math.max(1,Math.round(len/3.55))
    each(n,len-len/n,(u,i)=>{
      if(!level&&len>42&&Math.abs(wall.x-X)<14)arch(wall,u,4.46,.049,1.34,2.97,white)
      else windowBay(wall,u,5.78,1.37,2.59,2,2,i%4===0)
      windowBay(wall,u,1.432,1.32,1.63,2,2,i%5===1)
    })
  }
  hipped(f.frame(1.6,0,-9.147),141.44,18.48,h,2.35,0x878c91)
  hipped(f.frame(80.66,0,-33.13,Math.PI*.5),91.85,16.31,h+.06,2.04,0x8b9093)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(4.49+i*3.283)
      if(i===4&&s<0)continue
      if(level<2)arch(f,x,4.66,.133,1.42,2.924,white)
      else f.face(x,6.04,.125,1.37,2.73,glass,WINDOW)
      windowBay(f.frame(x,0,.067),0,1.491,1.42,1.54,level)
      if(!level){
        f.face(x,8.831,.093,1.033,.423,sepia)
        each(6,1.186,dx=>f.face(x+dx,1.491,.239,.023,1.521,iron,METAL))
        for(let t of [1.104,1.791])f.face(x,t,.241,1.411,.035,iron,METAL)
      }
    }
    for(const u of columns){
      const x=u*s
      if(!level)column(f,x,.026,2.715,.737,9.23,white,14)
      else f.cylinder(x,-.12,2.715,.742,9.41,cream,STONE,level===1?10:6,.593)
      f.cylinder(x,-.16,2.715,.828,.355,red,STONE,12)
    }
  }
  f.box(0,10.308,1.296,35.08,2.134,4.77,white,STONE)
  f.box(0,11.324,1.4,35.49,.279,4.951,cream,STONE)
  f.box(0,9.369,1.28,35.39,.251,5.028,cream,STONE)
  pediment(f,35.972,11.67,3.732,5.553,0xf2ca72,cream,10.9)
  universitySeal(f,level)
  if(level<2){
    letters(f,0,9.817,3.813,'ПЕРМСКИЙ ГОСУДАРСТВЕННЫЙ УНИВЕРСИТЕТ',.687,21.43,0x1c3449,.107)
    entrance(f,0,.026,.136,2.17,2)
    fan(f,0,6.65,3.83,.118)
    for(const sign of [-1,1])for(let i=0;i<2;i++){
      const x=sign*(1.804+i*.711)
      f.box(x,2.913,.148,.61,.784,.119,red,METAL)
      each(5,.419,y=>f.face(x,2.913+y,.219,.468,.017,cream))
    }
  }
}

function gatehouse(g,b,d,level){
  const [x,z,a,w,depth,paths,width]=gates[d.id]
  const f=g.frame(x,ground(x,z),z,a)
  const edge=depth/2
  f.box(0,3.051,0,w+.21,.588,depth+.171,0xcac5bc,METAL)
  hipped(f,w+.565,depth+.48,3.314,.685,0x6b3336)
  f.box(0,3.31,0,w+.52,.177,depth+.45,red,METAL)
  let last=-w/2
  for(let x of paths.concat([w/2+width/2])){
    const u=x-width/2,l=u-last,m=(u+last)/2
    if(l>.14){
      f.box(m,1.311,0,l,3.337,depth,0xb6b4ac,METAL)
      for(const side of [-1,1]){
        const frame=f.frame(m,0,side*edge,side<0?Math.PI:0)
        frame.face(0,.341,.014,l,.88,post,METAL)
        if(l>.67&&level<2)glazing(frame,0,.924,.02,l-.32,1.664,Math.ceil((l-.32)/1.13),1,white,glass)
      }
      last=x+width/2
    }
  }
  if(level>1)return
  for(const side of [-1,1]){
    const wall=f.frame(side*w*.5,0,0,side*Math.PI/2)
    glazing(wall,0,.929,.022,depth-.73,1.61,4,1,white,glass)
    for(const x of paths){
      const jamb=f.frame(x,0,edge*side,side<0?Math.PI:0)
      for(const s of [-1,1]){
        const u=(width*.5-.107)*s
        jamb.box(u,1.35,.022,.146,2.869,.14,white,METAL)
        jamb.box(u,1.219,.119,.135,.315,.075,iron,METAL)
        jamb.face(u,1.326,.166,.089,.043,0x73e3a8,LIGHT)
        const open=jamb.frame(u,0,0,-s*Math.PI*.483)
        open.box(s*.52,1.28,0,1.039,2.603,.063,glass,GLASS)
        for(const y of [.22,.945,2.527])open.box(s*.52,y,0,1.052,.096,.126,white,METAL)
        open.box(s*1.031,1.271,0,.078,2.61,.126,white,METAL)
      }
      jamb.box(0,2.641,0,width,.219,.153,white,METAL)
      jamb.box(0,2.74,-1.46,.31,.054,1.94,0xfff4cf,LIGHT)
    }
  }
  f.box(0,3.018,edge+.156,Math.min(w-.2,6.737),.581,.155,red,METAL)
  print(f,0,3.025,edge+.241,'ПЕРМСКИЙ УНИВЕРСИТЕТ',.378,w-.63,white)
}
function booth(g,b,d,level){
  const office=d.id===48992862
  const f=g.frame(d.x,d.y,d.z,office?-.205:2.959)
  const w=d.w,l=d.d
  f.box(0,1.273,0,w,3.027,l,0xbbbdb9,METAL)
  f.box(0,.195,0,w+.094,.931,l+.08,post,METAL)
  f.box(0,2.781,0,w+.39,.178,l+.44,red,METAL)
  hipped(f,w+.59,l+.519,2.845,.376,red)
  // Raised arms keep the two vehicle checkpoints passable.
  const [x,z,a]=office?[-2726.76,-927.39,1.368]:[-2579.9,-809.36,2.937]
  const arm=g.frame(x,ground(x,z),z,a)
  arm.box(-2.315,.493,0,.413,1.271,.425,red,METAL)
  arm.box(-2.315,1.071,0,.398,.157,.456,iron,METAL)
  for(let i=0;i<9;i++){
    const p=j=>[-2.317+.065*j,1.104+.409*j,0]
    arm.beam(p(i),p(i+1),.081,i%2?red:white,METAL,4)
  }
  if(level>1)return
  for(let s of [-1,1]){
    glazing(f.frame(s*w*.5,0,0,s*Math.PI/2),0,1,.044,l-.84,1.376,2,1,white)
    const side=f.frame(0,0,s*l/2,s<0?Math.PI:0)
    glazing(side,.674,.998,.017,w-2.017,1.381,office?3:1,1,white)
    side.box(1-w*.5,1.2,.11,1.282,2.41,.166,white,METAL)
    side.face(1-w*.5,1.54,.205,1.084,1.414,glass,GLASS)
    side.box(1.51-w*.5,1.261,.254,.096,.504,.101,post,METAL)
  }
}
function skywalk(g,b,d,level){
  const {x,z,a,y,w}=d
  const l=d.d,h=d.id===624088031?6.64:4.713
  const f=g.frame(x,y+h,z,a)
  f.box(0,1.779,0,w,3.527,l,0xe1ddd2,METAL)
  f.box(0,.051,0,w,.362,l+.28,post,STONE)
  f.box(0,3.556,0,w+.45,.23,l+.45,zinc,ROOF)
  for(const s of [-1,1]){
    const u=f.frame(0,0,l*.5*s,s<0?Math.PI:0)
    if(level<2)glazing(u,0,.83,.022,w-.68,2.26,Math.round(w/1.66),2,white)
    else u.face(0,1.817,.097,w-.672,2.016,glass,WINDOW)
    const off=d.id===624088031?18.31:5.591
    f.box(s*off,-h*.5-.253,0,.79,h+.617,l*.65,0xa39f95,STONE)
    f.box(s*off,-.43,0,1.36,.534,l*.86,cream,STONE)
  }
}
// North entrance through building 12. Split the two walls around the
// real drive rather than covering the access with an opaque foundation.
function twelfthBlock(g,b,d,level){
  const f=g.frame(entrance12[0],d.base,entrance12[1],entrance12[2])
  for(const [a,b,back,front] of [[-28.23,-8.2,-9.03,5.83],[-9.55,-2.08,-7.03,7.02],[2.08,65.17,-8.1,8.955],[65,74.08,-6.22,3.02],[8.49,21.55,8.91,12.53]]){
    const x=(a+b)/2,w=b-a,z=(back+front)/2,l=front-back
    f.box(x,4.11,z,w,12.21,l,brick,BRICK)
    f.box(x,10.24,z,w+.343,.341,l+.46,cream,STONE)
    f.box(x,10.48,z,w+.608,.21,l+.664,zinc,ROOF)
    f.box(x,-.3,z,w+.071,1.89,l+.07,0x81776d,STONE)
    for(const s of [-1,1]){
      const wall=f.frame(x,0,s===1?front:back,s>0?0:Math.PI)
      const n=Math.max(1,Math.round(w/3.53))
      for(let i=0;i<3;i++)each(n,w-w/n,(u,j)=>{
        if(s>0&&w>50&&Math.abs(x+u-15)<7.11||i===0&&front>10&&Math.abs(u)<2) return
        windowBay(wall,u,i*3.16+1.984,1.456,1.963,level?2:0,2,(i+j)%5===2)
      })
    }
  }
  f.box(0,7.24,0,4.213,6.037,14.125,brick,BRICK)
  f.box(0,10.436,0,4.189,.335,14.526,cream,STONE)
  for(const s of [-1,1]){
    const e=f.frame(0,0,s*7.112,s>0?0:Math.PI)
    for(const h of [5.56,8.52])windowBay(e,0,h,1.68,1.894,level)
    e.box(0,4.23,.089,4.495,.255,.459,cream,STONE)
    for(let t of [-1,1]){
      e.box(t*2.26,1.876,.05,.429,4.617,.534,cream,STONE)
      e.box(t*1.94,1.747,-1.042,.137,4.59,.149,iron,METAL)
      e.box(t*1.94,1.127,-2.77,.14,2.4,3.48,iron,METAL)
    }
    e.box(0,4.147,-3,.55,.101,1.61,white,LIGHT)
  }
  if(level<2){
    entrance(f,15,.521,12.589,3.25,2)
    for(let i=0;i<4;i++)f.box(15,.069+i*.136,14.08-i*.365,3.78,.145,.393,0x9a948e,STONE)
    const u=f.frame(0,0,-7.45,Math.PI)
    u.box(0,4.288,.06,2.271,.55,.138,red,METAL)
    print(u,0,4.293,.139,'КОРПУС 12',.31,2)
  }
}

// Dark patinated bronze on a square granite pedestal with two round steps.
function monument(g,level){
  const [x,z]=crest,q=g.frame(x,ground(x,z),z,portico[2])
  const granite=0x554a4a,c=0x494346,warm=0x655a54
  q.cylinder(0,-.207,0,1.767,.313,0x9d9587,STONE,28)
  q.cylinder(0,.105,0,1.197,.116,granite,STONE,28)
  q.box(0,1.205,0,.794,1.997,.793,granite,STONE)
  q.box(0,.248,0,.877,.119,.881,0x423b3b,STONE)
  for(let i=0;i<3;i++)q.box(0,2.128+.064*i,0,.847+i*.061,.067,.848+i*.06,i===1?0x766862:granite,STONE)
  q.cylinder(0,2.272,0,.434,.072,c,METAL,16)
  q.lathe(0,2.333,0,[[0,.326],[.201,.349],[.426,.463],[.484,.436],[.577,.242],[.671,.184],[.773,.153]],c,METAL,17,.502)
  q.sphere(0,3.266,.016,.241,.306,.241,c,METAL,14,10)
  if(level)return
  q.sphere(0,3.178,.106,.194,.233,.168,warm,METAL,14,9)
  q.beam([0,3.328,.241],[0,3.204,.297],.026,0x615650,METAL,7,.041)
  q.sphere(0,3.091,.254,.053,.011,.017,c,METAL)
  q.sphere(0,3.038,.204,.098,.071,.071,warm,METAL,11,6)
  q.sphere(0,2.753,.241,.042,.048,.039,0x726558,METAL,8,5)
  for(const s of [-1,1]){
    q.sphere(s*.213,3.241,.023,.044,.072,.043,warm,METAL)
    q.sphere(s*.196,3.38,-.052,.049,.119,.129,c,METAL)
    q.beam([s*.033,3.347,.232],[s*.143,3.332,.209],.022,warm,METAL,5)
    q.sphere(s*.092,3.282,.231,.035,.014,.014,iron,METAL)
    const lapel=[[s*.014,2.409,.198],[s*.133,2.893,.221],[s*.285,2.739,.204]]
    if(s>0)lapel.reverse()
    q.tri(...lapel,warm,METAL)
    q.beam([s*.016,2.419,.198],[s*.142,2.899,.235],.012,0x8c7e70,METAL,4)
    q.sphere(.068*s,2.751,.232,.063,.041,.032,0x8e8174,METAL,9,5)
  }
  q.lathe(0,2.879,0,[[0,.141],[.042,.183],[.079,.167],[.124,.18]],0x665951,METAL,15,.95)
  for(const [i,str] of ['МИХАИЛ','СПЕРАНСКИЙ','1772 – 1839'].entries())print(q,0,1.924-.106*i,.41,str,.083,.696,0xd2b483)
}
export function campusCourt(g,level,bench,glow){
  monument(g,level)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const [x,z]=campusPoint(portico,7.36*s,18+6*i)
      bench(g.frame(x,ground(x,z),z,portico[2]-s*Math.PI*.5),2.53,!level)
    }
    for(let i=0;i<5;i++){
      const [x,z]=campusPoint(portico,7.64*s,8.2+1.86*i)
      const u=g.frame(x,ground(x,z),z,portico[2])
      const h=3.362
      for(let t of [-1,1])u.box(t*.557,h*.49,0,.065,h+.17,.059,iron,METAL)
      u.box(0,h,0,1.18,.076,.083,iron,METAL)
      u.box(0,h-.63,0,1.18,.065,.065,iron,METAL)
      u.box(0,.167,0,1.18,.075,.062,iron,METAL)
      u.sphere(0,h-.353,0,.224,.225,.224,white,LIGHT)
      if(!level)for(const y of [1.16,1.31])u.box(0,y,0,1.18,.049,.053,iron,METAL)
      if(i%2===0)glow(x,z,8.12,h-.35,1)
    }
  }
  const [x,z]=campusPoint(portico,-8.677,13.972)
  const f=g.frame(x,ground(x,z),z,portico[2])
  f.box(0,1.327,0,2.331,1.519,.16,white,METAL)
  f.face(-.629,1.338,.091,1.03,1.48,red)
  print(f,-.629,1.451,.102,'5',.907,.864)
  print(f,-.629,.848,.102,'КОРПУС',.167,.912)
  for(const h of [1.91,1.782,1.232])f.face(.573,h,.091,.903,.07,red)
  for(const h of [1.64,1.56,1.48,1.4,1.11,1.03,.95,.87])f.face(.571,h,.092,.871,.027,post)
  for(const t of [-1,1])f.box(t,0,0,.067,1.52,.084,iron,METAL)
}
export function campusPaving(ctx,occ){
  for(const c of [ctx,occ]){
    c.save();c.translate(portico[0],portico[1]);c.rotate(portico[2])
    c.fillStyle=c===ctx?'#01f701':'#fff'
    c.beginPath()
    for(const [u,v] of [[-15,-.5],[19,-.5],[19,6.4],[9.31,8.93],[9.31,39],[4.1,49],[-4.18,49],[-9.31,39],[-9.31,8.93],[-15,6.4]])c.lineTo(u,v)
    c.closePath();c.fill()
    if(c===occ)c.fillRect(-14,7,28,39)
    else{
      c.fillStyle='#376c28'
      for(const s of [-1,1])c.fillRect(s*6.66-.158,6.6,.316,34.13)
      for(const y of [7,22,35])c.fillRect(-6.66,y,13.32,.283)
    }
    c.restore()
    for(const [x,z,a,w,d] of Object.values(gates)){
      c.save();c.translate(x,z);c.rotate(a)
      c.fillStyle=c===ctx?'#01f701':'#fff'
      c.fillRect(-w*.53,-d*.5-1.63,w*1.06,d+4.25)
      c.restore()
    }
    c.save();c.translate(entrance12[0],entrance12[1]);c.rotate(entrance12[2])
    c.fillStyle=c===ctx?'#ca1204':'#fff'
    c.fillRect(-2.08,-16.27,4.16,24.5)
    c.restore()
  }
}
export function campusTrees(tree){
  for(let s of [-1,1])for(let i=0;i<6;i++){
    const h=11.011+Math.cos(i*7.733+s)*1.651
    tree(...campusPoint(portico,s*(10.93+Math.sin(9.5*i+s)+(i===0?2.45:0)),9.45+i*6.34),i%2,h,h*.581,i%2?0x688342:0x81a049,i*.167)
  }
}
export function campusFence(g,w,level){
  const p=w[4]
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z
    const len=Math.hypot(dx,dz),n=Math.ceil(len/2.74)
    const f=g.frame(x,0,z,Math.atan2(dz,dx))
    const y=u=>ground(x+dx*u,z+dz*u)
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n,h=y(a),H=y(b)
      if(j===0)f.box(0,h+1.52,0,.146,3.37,.151,iron,METAL)
      f.box(b*len,H+1.52,0,.122,3.37,.123,iron,METAL)
      for(const v of [.188,2.587,2.977])f.beam([a*len,h+v,0],[b*len,H+v,0],.047,iron,METAL,4)
      if(!level)for(let k=1;k<12;k++){
        const t=k/12
        f.box((a+(b-a)*t)*len,h+(H-h)*t+1.579,0,.034,2.856,.029,iron,METAL,0,false)
      }
    }
  }
}
export const campusModels={
  48992856:gatehouse,48992859:gatehouse,48992861:gatehouse,
  48992862:booth,624255585:booth,624088031:skywalk,48996623:skywalk,
  624088021:fifthBlock,46462393:twelfthBlock
}
