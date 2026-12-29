import {MeshBuilder,GLASS,METAL,LIGHT,WOOD,UP,STONE} from './mesh'
import {print} from './paint'
import {stock,LED,TRAMGLASS,PAINT,RAILGLASS} from './rail-spec'
import {dark,gasket,white,ivory,silver,grey,truck,steel,red,orange,graphite,yellow,roof,amber,head,tail,glass,lit,stop,both,endFrame,sideFrame,rounded,sideGlass,doors,bogie,pantograph,mirror,disc,wipers,number,ac} from './rail-kit'
const scarlet=0xc82831,shadow=0x373f4b,aluminium=0xbec3c7,maroon=0x911826,buff=0xc69b67

function lower(f,tag,q){
  const [L,W,B]=stock[tag]
  const cargo=['gondola','tank','container'].includes(tag)
  f.box(0,1.07,0,L-.045,.363,W-.221,shadow,METAL)
  f.box(0,.861,0,L*.72,.192,W-.717,truck,METAL)
  for(const s of both){
    bogie(f,B*.5*s,true,q)
    f.box(s*L*.5,.956,0,.701,.307,.449,truck,METAL)
    f.box(s*(L*.5+.273),.994,0,.241,.382,.594,0x524a46,METAL)
    if(q<2){
      f.box(s*(B*.5-2),.787,0,.661,.521,W-.93,0x35373a,METAL)
      f.box(0,.774,s*.53,B*.36,.538,.615,steel,METAL)
      if(!cargo)f.box(0,.79,s*(W*.5-.209),B*.586,.615,.343,grey,METAL)
    }
  }
}
function expressCab(f,u,s,q){
  const c=endFrame(f,s*u)
  const sections=[
    [-4.12,1.721,.483,4.184,1.84],[-2.38,1.698,.438,4.103,1.794],
    [-1.68,1.633,.475,3.993,1.781],[-.86,1.481,.483,2.945,1.741],
    [-.284,1.218,.565,2.307,1.727],[-.026,1.022,.682,1.91,1.693]]
  function p([x,w,b,t,a]){
    return [[-w*.834,b,x],[-w,b+.246,x],[-w,a,x],[-w*.941,t-.344,x],[-w*.735,t,x],[w*.735,t,x],[w*.941,t-.344,x],[w,a,x],[w,b+.246,x],[w*.834,b,x]]
  }
  let old=p(sections[0])
  for(let i=1;i<sections.length;i++){
    const v=p(sections[i])
    for(let j=0;j<9;j++){
      const ruby=j>=1&&j<=7
      c.quad(old[j],old[j+1],v[j+1],v[j],ruby?scarlet:shadow,METAL)
    }
    old=v
  }
  c.box(0,1.278,-.131,2.013,1.259,.216,scarlet,METAL)
  for(const j of both){
    c.box(j*.8,1.307,-.049,.692,.569,.116,scarlet,METAL)
    c.quad([j*1.029,2.103,-.141],[j*1.363,2.041,-.808],[j*1.468,3.767,-1.766],[j*1.266,3.969,-1.662],dark)
    c.quad([j*1.719,2.041,-2.26],[j*1.746,2.041,-3.861],[j*1.625,3.731,-3.814],[j*1.603,3.692,-2.379],glass,TRAMGLASS+256)
    c.quad([j*1.735,2.038,-2.23],[j*1.465,2.046,-.732],[j*1.578,3.784,-1.795],[j*1.631,3.705,-2.333],dark,GLASS)
    c.beam([j*1.105,1.369,-.037],[j*1.352,1.492,-.589],.14,gasket,METAL,6)
    c.beam([j*1.106,1.387,-.002],[j*1.324,1.515,-.448],.079,s===1?head:tail,s===1?lit:stop,6)
    disc(c,j*.843,1.264,.055,.14,dark)
    disc(c,j*.843,1.264,.094,.097,s===1?head:tail,s===1?lit:stop)
  }
  const panel=(y1,y2,w1,w2,z1,z2,col,m=0)=>c.quad([-w1,y1,z1],[w1,y1,z1],[w2,y2,z2],[-w2,y2,z2],col,m)
  panel(1.784,4.01,1.119,1.219,-.009,-1.51,dark)
  panel(2.17,3.73,1.069,1.126,-.237,-1.238,glass,TRAMGLASS+6*256)
  panel(1.896,2.133,.995,.982,-.037,-.194,0xffbc55,LED)
  if(!q)wipers(c,.423,2.173,-.214,.623)
  disc(c,0,3.891,-1.387,.149,s===1?head:tail,s===1?lit:stop)
  c.box(0,.879,-.054,1.098,.741,.382,shadow,METAL)
  c.box(0,.619,.094,1.94,.162,.527,grey,METAL)
  print(c,0,1.538,.034,'ЭС · 059',.219,1.03,white)
}
function passenger(f,tag,q){
  const [L,W]=stock[tag],h=W*.5,u=L*.5
  const s=tag==='express'?1:tag==='rear'?-1:0
  const start=-u+(s<0?4.104:.09),end=u-(s>0?4.104:.09),span=end-start,m=(start+end)*.5
  f.box(m,2.169,0,span,2.731,W-.048,aluminium,METAL)
  f.box(m,2.566,0,span,1.427,W,dark)
  f.box(m,3.548,0,span,.563,W-.071,aluminium,METAL)
  f.box(m,3.979,0,span,.426,W-.68,grey,METAL)
  for(const t of both){
    const a=sideFrame(f,h,t),x=m*t
    a.quad([x-span*.5,3.76,-.03],[x+span*.5,3.76,-.03],[x+span*.5,4.19,-.33],[x-span*.5,4.19,-.33],aluminium,METAL)
    a.box(x,1.058,-.028,span,.624,.089,shadow,METAL)
    a.box(x,1.342,.026,span,.114,.078,maroon,METAL)
    a.box(x,3.276,.015,span,.122,.068,scarlet,METAL)
    for(const j of both){
      const X=x+j*(span*.5-3.58)
      a.box(X,2.407,.019,2.16,2.81,.059,scarlet,METAL)
      if(q<2){
        doors(a,X,t,1.077,3.347,true,q)
        for(const l of both)a.box(X+l*.94,2.063,.082,.082,2.01,.095,yellow,METAL)
        a.box(X,1.013,.115,1.75,.118,.17,steel,METAL)
      }
      a.box(x+j*(span*.5-.289),2.5,.011,.471,2.652,.034,scarlet,METAL)
    }
    if(q<2){
      const w=(span-9.62)/7
      for(let j=-3;j<=3;j++)sideGlass(a,x+j*w,2.547,.033,w-.105,1.178,j+3,false,q)
      for(const j of both)sideGlass(a,x+j*(span*.5-1.609),2.536,.031,1.57,1.114,j+2,false,q)
      if(!q){
        print(a,x,1.619,.061,'ПЕРМЬ  ·  ПРИГОРОД',.252,4.27,0x642533)
        a.face(x+2.87,2.543,.077,1.54,.314,amber,LED)
      }
    }
    if(s!==t)f.box((u-.05)*t,2.473,0,.348,2.809,2.82,graphite,METAL)
    if(q<2)ac(f,m+t*4.351,4.182,3.8,1.723,q)
  }
  if(s)expressCab(f,u,s,q)
  if(tag==='coach')pantograph(f,-3.97,4.236,false,q,0x8c383a)
}
function locomotive(f,s,q){
  const u=stock.loco[0]*.5,h=stock.loco[1]*.5
  f.box(0,2.62,0,u*2-.569,2.935,2*h,aluminium,METAL)
  f.box(0,1.508,0,u*2-.439,.826,2*h+.016,shadow,METAL)
  f.box(0,3.962,0,u*2-.527,.276,2*h+.011,scarlet,METAL)
  f.box(0,4.156,0,u*2-.913,.261,2*h-.264,grey,METAL)
  for(const t of both){
    const a=sideFrame(f,h,t)
    const k=s*t
    a.box(0,2.054,.014,2*u-.427,.35,.068,scarlet,METAL)
    a.box(k*(u-2.39),2.97,.041,4.195,2.124,.092,scarlet,METAL)
    sideGlass(a,k*(u-1.521),3.26,.093,1.905,1.042,4,true,q)
    a.box(k*(u-3.38),2.513,.098,1.024,2.699,.033,0x991d27,METAL)
    a.face(k*(u-3.39),3.114,.127,.649,.783,glass,GLASS)
    for(let i=-2;i<=2;i++){
      const x=k*(2.11*i-1.98)
      a.box(x,3.245,.035,1.99,1.038,.059,0x313841,METAL)
      if(!q)for(let j=0;j<8;j++)a.box(x,2.803+j*.125,.102,1.989,.059,.064,grey,METAL)
    }
    if(!q){
      print(a,-k*1.9,2.405,.097,'ЭЛЕКТРОВОЗ    2ЭС6',.243,3.191,maroon)
      for(let m=0;m<3;m++)a.box(k*(u-3.382),.578+m*.203,.106,.831,.055,.251,steel,METAL)
    }
    ac(f,t*2.15,4.265,2.87,1.75,q)
  }
  const a=endFrame(f,u*s)
  a.box(0,1.832,-.163,2.901,1.566,.493,scarlet,METAL)
  a.box(0,3.277,-.251,2.943,1.471,.342,scarlet,METAL)
  a.box(0,2.456,.077,2.872,.204,.148,aluminium,METAL)
  a.box(0,1.05,.023,2.703,.628,.223,shadow,METAL)
  for(const j of both){
    sideGlass(a,j*.66,3.24,-.033,1.267,1.117,6,false,q)
    a.box(j*1.066,1.679,.134,.607,.341,.193,dark,METAL)
    disc(a,j*1.043,1.683,.245,.124,head,s>0?lit:METAL)
    a.box(j*.844,.529,.05,1.424,.283,.296,scarlet,METAL)
  }
  disc(a,0,3.942,.026,.211,dark)
  disc(a,0,3.946,.104,.157,head,s>0?lit:METAL)
  print(a,0,2.103,.102,'2ЭС6-172',.273,1.68,white)
  if(!q)wipers(a,.581,2.718,.012)
  pantograph(f,5.03*s,4.281,false,q,0x963327)
}
function freight(f,tag,q){
  const [L,W]=stock[tag],u=L/2,h=W/2
  if(tag==='tank'){
    const a=u-1.35,y=2.837
    f.beam([-a,y,0],[a,y,0],1.487,0xd2d0bf,METAL,q===0?24:12)
    for(const t of both){
      f.sphere(t*a,y,0,.849,1.489,1.49,0xd2d0bf,METAL,14,8)
      for(const j of [-1.6,0,1.86])f.beam([t*(a-1.996+j),y,0],[t*(a-1.927+j),y,0],1.509,steel,METAL,14)
      f.box(t*(a-.69),1.39,0,1.76,.461,2.02,grey,METAL)
      f.box(0,y,t*1.481,2*a,.165,.054,0xffffff,PAINT)
      if(!q){
        for(let j=-1;j<=1;j+=2)f.beam([j*.312,1.245,t*1.321],[j*.312,4.88,t*.734],.032,truck,METAL)
        for(let k=0;k<11;k++)f.box(0,1.468+k*.308,t*(1.291-k*.05),.714,.052,.062,steel,METAL)
      }
    }
    f.box(0,4.326,0,2.487,.094,1.54,steel,METAL)
    f.cylinder(0,4.359,0,.39,.271,steel,METAL,10)
    f.cylinder(0,4.631,0,.454,.063,scarlet,METAL,10)
    return
  }
  const box=tag==='container',height=box?2.889:2.374,len=box?12.19:L-.073,w=box?2.473:W-.092,c=0xffffff
  if(box)f.box(0,1.26+height*.5,0,len,height,w,c,PAINT)
  else{
    f.box(0,1.606,0,len-.51,.818,w-.31,0x38373a)
    if(!q)for(let j=0;j<7;j++)f.sphere(-5.07+j*1.683,2.272,0,1.67,.836,1.251,0x3c3c3b,STONE,6,4)
  }
  for(const s of both){
    const a=sideFrame(f,w*.5,s),m=1.26+height*.5
    a.box(0,m,-.053,len,height,.134,c,PAINT)
    const n=box?38:13
    for(const y of [1.35,1.26+height-.061])a.box(0,y,.038,len,.114,.116,0xc6ccc5,PAINT)
    if(q<2)for(let j=0;j<=n;j++){
      const x=(len-.156)*(j/n-.5)
      a.box(x,m,.049,box?.117:.104,height-.174,box?.068:.137,box?0xdddddd:c,PAINT)
      if(!q&&!box)a.box(x+.058,m,.116,.027,height-.174,.052,0xaaa495,PAINT)
    }
    const end=endFrame(f,s*len*.5)
    end.box(0,m,-.079,w,height,.217,c,PAINT)
    if(q<2){
      for(let j=0;j<4;j++)end.box((j-1.5)*.569,m,.046,.039,height-.097,.061,box?silver:truck,METAL)
      if(!q){
        a.box(-len*.247,m,.12,2.239,.748,.041,0xd8d9db,PAINT)
        print(a,-len*.247,m,.151,box?'УРАЛ':'578  159',.348,1.869,white)
        a.box(len*.38,1.918,.139,.522,.417,.045,ivory)
      }
    }
  }
}
export function trainMesh(tag,q){
  const g=new MeshBuilder(2500),f=g.frame(0,0,0)
  lower(f,tag,q)
  if(tag==='loco'||tag==='booster')locomotive(f,tag==='loco'?1:-1,q)
  else if(tag==='tank'||tag==='gondola'||tag==='container')freight(f,tag,q)
  else passenger(f,tag,q)
  return g.data()
}
