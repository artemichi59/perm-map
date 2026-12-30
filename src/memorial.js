import {STONE,METAL,GLASS,UP,tint} from './mesh'
import {ground,rand,TAU} from './geo'
import {print} from './paint'
import {embankment,bankPoint} from './kama-steps'
import {axis,stoneY,monumentStair,memorialRuns,tread} from './memorial-plan'
import {stair} from './kirov-bank'
const bronze=0x805846,maroon=0x844c48,granite=0x393637,steel=0xa3a9aa,olive=0x535c46,black=0x2b2c2b
const place=(g,u,v,angle=0)=>{
  const [x,z]=bankPoint(u,v)
  return g.frame(x,ground(x,z),z,embankment[2]+angle)
}

function obelisk(f,level){
  f.box(0,-.296,0,6.421,.71,4.07,granite,STONE)
  f.box(0,.386,0,1.66,.77,1.63,0x747675,STONE)
  const point=(i,h)=>{
    const a=TAU*i/3-.276,q=1.344-.0581*h
    return [q*Math.cos(a),.69+h+(i===1?h*.054:0),q*Math.sin(a)]
  }
  for(let i=0;i<3;i++)for(let j=0;j<10;j++){
    const k=(i+1)%3,s=j*1.575,t=s+1.575
    f.quad(point(i,s),point(i,t),point(k,t),point(k,s),tint(0xd4d8da,j%2?.97:1),METAL)
    if(!level)f.beam(point(i,s),point(k,s),.011,0x8d9294,METAL,3)
  }
  f.tri(point(0,15.75),point(1,15.75),point(2,15.75),0x777c7e,METAL)
  f.box(-1.39,.421,-.21,3.81,.831,1.21,granite,STONE)
  f.box(-1.56,1.468,-.21,3.744,1.781,1.684,steel,METAL)
  f.box(-2.36,.474,.86,1.613,.724,1.41,granite,STONE)
  f.box(-2.42,1.272,1.04,1.885,1.225,1.54,0xb8babc,METAL)
  f.quad([-3.363,1.883,1.811],[-1.477,1.883,1.811],[-1.477,2.913,.27],[-3.363,2.913,.27],steel,METAL)
  for(const x of [-3.363,-1.477])f.tri([x,1.883,1.81],[x,1.883,.27],[x,2.913,.27],0x9da3a5,METAL)
}
function fire(f,level){
  f.box(0,.015,0,2.96,.077,2.96,0x272828,METAL)
  if(!level)for(let i=0;i<60;i++){
    const a=i*TAU/60,x=Math.cos(a),z=Math.sin(a),m=1.456/Math.max(Math.abs(x),Math.abs(z))
    f.beam([.71*x,.068,.71*z],[m*x,.066,m*z],.012,steel,METAL,4)
  }
  const inner=[0,.366,0]
  for(let j=0;j<10;j++){
    const p=i=>[Math.sin(i*TAU/10)*(i%2?.405:.934),i%2?.114:.173,Math.cos(i*TAU/10)*(i%2?.405:.934)]
    f.tri(p(j),p(j+1),inner,j%2?0x55483d:0x786551,METAL)
  }
  f.cylinder(0,.312,0,.243,.092,black,METAL,14)
  for(let i=0;i<7;i++){
    const a=i*TAU/7,x=Math.cos(a)*.077,z=Math.sin(a)*.081
    const m=79+256*i
    f.beam([x,.388,z],[x-.053,.63+.152*Math.sin(i),z],.097,i%2?0xff932b:0xffb256,m,5,.048)
    f.beam([x-.053,.63+.152*Math.sin(i),z],[x+.022,.981+.163*Math.sin(i),z],.048,0xff6721,m,5,.002)
  }
}
function wheel(f,x,y,z,s){
  f.beam([x-s*.21,y,z],[x+s*.153,y,z],.542,0x232422,0,14)
  for(const [v,r,c] of [[.159,.534,0x242723],[.181,.333,olive],[.207,.186,black],[.241,.121,olive]]){
    const u=f.frame(x+v*s,y,z,-s*Math.PI/2)
    for(let i=0;i<16;i++){
      const pt=j=>[r*Math.sin(TAU*j/16),r*Math.cos(TAU*j/16),0]
      u.tri([0,0,0],pt(i+1),pt(i),c,METAL)
    }
  }
}
// Static historic vehicle on its splayed red plinth, facing the paved court.
function vehicle(f,level){
  const p=t=>{const x=t?1.79:2.811,z=t?3.955:4.804,y=t?1.914:-.21;return [[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]]}
  const a=p(false),b=p(true)
  for(let i=0;i<4;i++)f.quad(a[i],a[(i+1)%4],b[(i+1)%4],b[i],maroon,STONE)
  f.quad(...b,0x583f39,STONE,UP)
  f.box(0,1.939,0,3.711,.129,8.111,maroon,STONE)
  f.box(0,1.14,4.315,1.25,.583,.112,granite,STONE)
  print(f,0,1.245,4.385,'КАТЮША',.177,1.011,0xceb283)
  const t=f.frame(0,2.009,0)
  t.box(0,.69,-.281,1.772,.394,6.053,black,METAL)
  t.box(0,1.132,-1.419,2.32,.312,3.84,olive,METAL)
  for(const s of [-1,1]){
    for(const z of [-2.352,-1.108,2.036])wheel(t,s*.979,.543,z,s)
    t.box(s*.973,1.162,2.083,.623,.126,1.706,olive,METAL)
    t.box(s*.93,.562,.657,.48,.123,1.169,olive,METAL)
    t.box(s*.912,1.604,.623,.097,1.261,1.047,olive,METAL)
    t.box(s*.975,1.929,.589,.024,.524,.824,0x495153,GLASS)
  }
  t.box(0,1.569,.615,1.785,1.483,1.146,olive,METAL)
  t.box(0,2.365,.62,1.998,.18,1.304,olive,METAL)
  for(const s of [-1,1])t.face(s*.427,1.987,1.196,.771,.558,0x475251,GLASS)
  t.box(0,1.312,2.016,1.269,.877,1.68,olive,METAL)
  t.box(0,.793,2.978,2.138,.223,.154,olive,METAL)
  t.face(0,1.302,2.873,1.089,.707,0x161b16)
  if(!level)for(let i=-7;i<=7;i++)t.box(i*.073,1.309,2.892,.033,.738,.05,olive,METAL)
  for(const s of [-1,1]){
    t.sphere(s*.799,1.391,2.72,.156,.151,.177,olive,METAL)
    t.sphere(s*.799,1.393,2.833,.129,.126,.078,0xc4c5b9,GLASS)
    for(const z of [-2.412,-.63])t.beam([s*.766,1.27,z],[s*.767,2.275,z+.864],.089,olive,METAL)
  }
  t.cylinder(0,1.289,-1.605,.711,.63,olive,METAL)
  for(let j=0;j<8;j++){
    const x=(j-3.5)*.295
    t.beam([x,1.726,-3.76],[x,3.516,2.613],.066,black,METAL,4)
  }
  for(let j=0;j<5;j++)t.box(0,1.795+j*.394,-3.296+j*1.407,2.187,.125,.114,olive,METAL)
}

// Bas-relief. Use a shallow bronze profile so the silhouettes cast their own
// shadows and remain readable at a grazing angle from the footpath.
function worker(f,i,level){
  const metal=tint(bronze,.86+(i%5)*.062),gold=tint(metal,1.17)
  const s=i%3===0?-1:1,h=i%3*.081,lean=i===14?-.41:s*(.05+.06*(i%4))
  const arm=(a,b,r,c=metal,r2=r)=>f.beam(a,b,r,c,METAL,6,r2)
  const line=(a,b,c=gold)=>arm(a,b,.024,c)
  for(const dir of [-1,1]){
    const foot=dir*(.171+(i%2)*.118)
    arm([foot,.11,.09],[dir*.12,.93,.12],.104,metal,.166)
    f.box(foot+.056*s,.087,.151,.315,.161,.162,metal,METAL)
  }
  const shoulder=1.818+h,mid=lean*.52,neck=lean+.022*s
  arm([mid*.65,.692,.025],[lean,shoulder,.036],.364,metal,.428)
  arm([mid,.853,.063],[mid+.045,1.208,.07],.362,metal,.305)
  arm([neck,shoulder-.063,.185],[neck,shoulder+.359,.188],.129)
  f.sphere(neck,shoulder+.361,.192,.221,.268,.221,gold,METAL,7,4)
  f.sphere(neck-.028*s,shoulder+.48,.17,.249,.2,.224,metal,METAL,7,4)
  const gesture=i%5
  for(const dir of [-1,1]){
    const a=[lean+dir*.319,shoulder-.058,.128]
    const b=[lean+dir*.536,shoulder-(gesture===1&&dir===s?-.329:.502),.242]
    const hand=[lean+(dir===s?.27:.57)*s,shoulder-.252+((gesture===1&&dir===s)?.921:gesture===2?-.437:0),.407]
    arm(a,b,.153,metal,.131);arm(b,hand,.129,gold,.092)
    if(!level){
      f.sphere(...hand,.097,.111,.088,gold,METAL,5,3)
      line([lean+dir*.24,shoulder+.036,.256],[mid,1.367,.389])
      line([dir*.298,.79,.262],[mid+dir*.114,1.166,.347])
    }
  }
  if(!level){
    arm([neck+s*.116,shoulder+.34,.281],[neck+s*.2,shoulder+.307,.37],.059,gold,.031)
    if(i%3)f.box(neck+.043*s,shoulder+.51,.326,.482,.053,.3,metal,METAL)
    line([mid-.29,1.151,.312],[mid+.273,1.178,.307],black)
    if(gesture===1)arm([lean+s*.31,shoulder+.472,.389],[lean+s*.295,shoulder+1.029,.36],.041,black)
  }
}
function relief(f,level){
  f.box(0,.084,0,22.65,.588,3.16,granite,STONE)
  f.box(0,.423,.041,22.243,.124,2.962,0x302e2e,METAL)
  f.box(0,2.426,0,21.833,4.05,.955,maroon,STONE)
  f.box(0,4.472,0,21.913,.092,1.035,0x602e2e,METAL)
  for(const side of [-1,1]){
    f.box(side*10.64,2.465,-.534,.552,4.0,.365,0x784038,STONE)
    f.box(side*3.812,2.465,-.721,.522,4,.723,0x844336,STONE)
  }
  f.box(0,1.66,-.575,1.755,2.398,.225,0x513b39,METAL)
  f.box(0,2.999,-.86,2.16,.131,.783,maroon,STONE)
  f.box(0,.631,.867,21.81,.284,.919,granite,STONE)
  if(level===2){f.box(0,2.289,.489,19.62,2.521,.229,bronze,METAL);return}
  const r=rand(796)
  for(let j=0;j<16;j++){
    const h=1.78+r()*.892
    f.box((j-7.5)*1.188,.981+h/2,.51,1.164,h,.089,tint(bronze,.65+r()*.139),METAL)
  }
  for(let j=0;j<7;j++)f.box(0,1.202+.361*j,.568,19.941,.042,.077,0x8f6451,METAL)
  for(const x of [-8.2,-.6,6.4]){
    const p=i=>[x+.984*Math.sin(i*TAU/18),2.681+.984*Math.cos(i*TAU/18),.601]
    for(let i=0;i<18;i++){
      f.beam(p(i),p(i+1),.094,bronze,METAL,5)
      if(i%3===0)f.beam(p(i),[x,2.68,.571],.063,bronze,METAL,5)
    }
  }
  for(let i=0;i<15;i++)worker(f.frame((i-7)*1.322,.898,.656),i,level)
  f.box(8.06,1.731,1.034,.545,1.14,.394,granite,METAL)
  f.box(8.06,2.285,1.054,1.145,.247,.441,0x574338,METAL)
  if(!level){
    for(let i=0;i<64;i++){
      const x=(r()-.5)*19.42,v=1.137+r()*.278
      f.beam([x,.791,v],[x+.433,.815,v+.066],.013,0x364221)
      f.sphere(x,.837,v,.086,.058,.064,i%5?0xb02919:0xe2d7bd,0,5,3)
    }
    for(let j=-8;j<=8;j++)f.face(j*1.214,.156,1.587,.012,.348,0x1b1b1c)
  }
}
function memorialRail(f,lo,hi){
  const n=Math.ceil((hi-lo)/2.15),pitch=(hi-lo)/n
  for(let i=0;i<=n;i++){
    const x=lo+i*pitch
    f.box(x,stoneY+.367,-9.62,.229,1.143,.29,granite,STONE)
    f.box(x,stoneY+.933,-9.62,.286,.086,.34,0x534a4b,METAL)
    if(i===n)continue
    const p=t=>[x+t*pitch,stoneY+.773-.29*Math.sin(t*Math.PI),-9.62]
    for(let j=0;j<6;j++)f.beam(p(j/6),p((j+1)/6),.021,black,METAL,4)
  }
  f.box((lo+hi)*.5,stoneY-.117,-9.62,hi-lo+.22,.396,.469,granite,STONE)
}
export function memorialGeometry(g,level){
  const f=g.frame(embankment[0],0,embankment[1],embankment[2])
  if(level<2)fire(place(g,axis,-75.98),level)
  vehicle(place(g,-151.27,-74.17,-Math.PI*.5),level)
  relief(place(g,-123.96,-78,Math.PI*.5),level)
  obelisk(place(g,axis,-14.38,Math.PI),level)
  const b=place(g,-159.1,-99.7,-2.14)
  b.cylinder(0,-.21,0,1.158,.35,granite,STONE,9)
  b.sphere(0,.775,0,.865,.98,.827,0x80776a,STONE,7,4)
  b.box(0,.941,.734,.843,.554,.224,black,METAL)
  if(!level)for(let i=0;i<5;i++)b.face(0,.814+i*.064,.85,i%2?.517:.633,.012,0xb5a99a)
  const steps=f.frame(monumentStair,0,-9.62)
  stair(steps,15.74,stoneY,memorialRuns,4.88,level,true,tread)
  f.box(monumentStair,stoneY-.455,-10.451,4.88,.921,1.663,0xbdb9b1,STONE)
  if(level<2){
    memorialRail(f,-157.14,monumentStair-2.44)
    memorialRail(f,monumentStair+2.44,-125.8)
  }
}

export function memorialPaint(ctx,occ){
  for(const c of [ctx,occ]){
    const mask=c===occ
    c.save()
    c.translate(embankment[0],embankment[1]);c.rotate(embankment[2])
    c.fillStyle=mask?'white':'#01ed02'
    if(mask)c.fillRect(-163,-103,44,112)
    else{
      c.fillRect(-161.1,-93.1,40.35,31.3)
      c.fillRect(-159.7,-65.8,35.88,4.73)
      c.fillRect(-159.2,-62,4.72,43.6)
      c.fillRect(-128.02,-62,4.72,43.63)
      c.fillRect(-159.1,-20.74,35.9,11.43)
      c.fillRect(monumentStair-2.6,-10.5,5.2,19.2)
      c.fillRect(-143.1,-105.96,7.3,14.42)
      c.fillStyle='#01ab02'
      for(const u of [-159.41,-121.66])c.fillRect(u,-92.5,.43,29.84)
      for(const v of [-90.4,-67.8])c.fillRect(-158.97,v,37.3,.49)
      // Paving rectangle around the star, with a dark outer band.
      c.fillRect(axis-3.5,-79.48,7,7)
      c.fillStyle='#01f102';c.fillRect(axis-3,-78.98,6,6)
    }
    c.restore()
  }
}
export function memorialGarden(tree,level){
  const r=rand(4141)
  const grow=(u,v,...spec)=>tree(...bankPoint(u,v),...spec)
  for(const sign of [-1,1]){
    for(let i=0;i<8;i++){
      const h=11+r()*4.2
      grow(axis+sign*19.72,-59.42+5.11*i,0,h,6.3+r()*2,0x77994f,r())
    }
    for(let i=0;i<5;i++)grow(axis+sign*24.07,-96.12+6.72*i,i%3===2?4:1,12.4+r()*3,6.62,0x7a9548,r())
    if(level>=2)continue
    for(let i=0;i<23;i++)
      grow(axis+sign*11.45,-59.44+1.69*i,7,1.02,2.146,0x536e2b,r())
    for(let i=0;i<14;i++)
      grow(axis-10.87+i*1.68,-40.61+sign*19.28,7,.921,2.026,0x5c7237,r())
  }
  if(level>1)return
  for(let i=0;i<72;i++){
    const a=i*TAU/72,d=1/(Math.abs(Math.sin(a))+Math.abs(Math.cos(a)))
    const u=axis+Math.sin(a)*d*5.31,v=-40.59+Math.cos(a)*d*9.47
    grow(u,v,7,.41,1.54,0x697c34,r(),false)
    grow(u,v,6,.692,1.071,i%3?0xffc341:0xf8d584,r(),false)
  }
}
