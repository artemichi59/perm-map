import {MeshBuilder,GLASS,METAL,LIGHT,STONE,UP} from './mesh'
import {print} from './paint'
import {stock,LED,RAILGLASS,TRAMGLASS,GLITTER} from './rail-spec'
import {dark,gasket,white,ivory,silver,grey,truck,steel,red,orange,graphite,yellow,roof,amber,head,tail,glass,lit,stop,both,endFrame,sideFrame,rounded,sideGlass,doors,bogie,pantograph,mirror,disc,wipers,number,ac} from './rail-kit'

// Broad, nearly square service car with cream skirts, fluted cladding,
// gasketed windows, round headlamps and a diamond collector.
function classic(f,tag,q){
  const lab=tag==='452',paint=lab?0xef741c:0xe46a28,cap=lab?white:paint
  const [L,W,B]=stock[tag],u=L/2,h=W/2,end=lab?.391:.617,span=L-end*2
  f.box(0,.677,0,L-.38,.396,W-.37,truck,METAL)
  f.box(0,1.181,0,span,1.029,W,paint,METAL)
  f.box(0,2.222,0,span,1.26,W-.048,cap,METAL)
  f.box(0,2.96,0,span+.024,.31,W-.013,cap,METAL)
  f.box(0,3.12,0,L-.822,.145,W-.249,lab?ivory:0xc8aaa1,METAL)
  const roofWidth=h-.127
  for(const s of both){
    const eave=3.057
    f.quad([-u+end,eave,s*h],[u-end,eave,s*h],[u-end,eave+.139,s*roofWidth],[-u+end,eave+.139,s*roofWidth],cap,METAL)
    const side=sideFrame(f,h,s)
    side.box(0,1.664,0,span,.066,.04,cap,METAL)
    side.box(0,2.84,0,span,.061,.055,lab?ivory:paint,METAL)
    side.box(0,.704,0,span,.087,.057,white,METAL)
    side.box(0,.799,0,span,.032,.046,lab?paint:0xf2e6d2,METAL)
    // Three separate skirts have open wheel wells.
    for(const i of [-1,0,1]){
      const w=i===0?B-2.938:(span-B)*.5-1.47
      side.box(i?(span-w)*i*.5:0,.474,-.032,w,.401,.096,0xc6c7c6,METAL)
      if(!q)side.box(i?(span-w)*i*.5:0,.301,.017,w,.039,.027,0x898e8d)
    }
    const ends=span*.5
    const doorPos=s<0?[]:lab?[-5.85,-.073,5.233]:[-6.18,-2.44,1.47,5.22]
    if(q<2){
      const windowBand=(a,b)=>{
        const w=b-a
        if(w<.32)return
        const n=Math.max(1,Math.round(w/(lab?1.596:1.563)))
        for(let k=0;k<n;k++){
          const t=a+w*(k+.5)/n
          sideGlass(side,t,2.225,.014,w/n-.057,1.099,k%5,true,q)
        }
      }
      let a=-ends+.018
      for(const b of doorPos){
        windowBand(a,b-.806)
        doors(side,b,s,.278,2.828,false,q)
        a=b+.792
      }
      windowBand(a,ends-.02)
      if(lab&&s<0&&!q){
        side.box(0,-.044+1.242,.035,span-.05,.712,.021,paint,43)
        side.box(-ends+.514,1.235,.071,.985,.682,.032,0xca5a16,METAL)
        for(let j=0;j<9;j++)side.box(-ends+.514,.984+j*.061,.099,.861,.014,.026,paint)
      }
      if(!lab)number(side,'061',s>0?3.92:-4.107,2.579,.071,.889,.291,0xffcec6)
      if(!q)for(let j=-5;j<=5;j++){
        if(doorPos.some(v=>Math.abs(v-j*1.187)<1.26))continue
        const x=j*1.187
        side.box(x,1.08,.053,.024,.572,.021,lab?0xc06920:0xa94720,METAL)
        side.box(x+.352,1.25,.066,.075,.082,.035,0xae5326,METAL)
        side.box(x,2.975,.034,.104,.048,.042,white,LIGHT)
      }
    }else side.face(0,2.21,.019,span-.12,1.091,glass,GLASS)
    bogie(f,s*B*.5,false,q)
    // End taper from side to the front. The 061 has a raked main windscreen
    // and the white-waisted lab has a flatter, divided face.
    const a=endFrame(f,u*s),w=h-(lab?.099:.173),cant=lab?.064:.258
    const sill=lab?1.619:1.35
    for(const t of both){
      const border=(y,z)=>[t*w,y,z]
      const edge=y=>[t*h,y,-end]
      a.quad(edge(.672),edge(1.654),border(sill,0),border(.672,-.017),paint,METAL)
      a.quad(edge(1.654),edge(2.83),border(2.91,-cant),border(sill,0),glass,GLASS)
      a.quad(edge(2.83),edge(3.067),border(3.068,-cant-.047),border(2.91,-cant),cap,METAL)
      a.quad(edge(.277),edge(.674),border(.674,-.017),border(.277,-.076),silver,METAL)
      a.beam(border(sill,0),border(2.938,-cant),.056,cap,METAL,6)
      if(q===0&&s>0)mirror(a,t,h,2.336,paint)
    }
    a.box(0,(sill+.59)*.5,-.11,w*2,sill-.589,.221,paint,METAL)
    a.box(0,2.955,-cant-.087,w*2,.307,.215,cap,METAL)
    a.box(0,3.068,-.5*(end+cant),w*2,.126,end-cant,cap,METAL)
    a.quad([-w,sill,0],[w,sill,0],[w,2.918,-cant],[-w,2.918,-cant],gasket)
    a.quad([-w+.066,sill+.073,.015],[w-.066,sill+.073,.015],[w-.085,2.854,-cant+.006],[-w+.085,2.854,-cant+.006],glass,TRAMGLASS+(s===1?6:1)*256)
    if(s===1){
      a.face(0,2.721,-cant+.071,w*1.763,.256,lab?0xdbd8ca:amber,lab?0:LED)
      if(lab)print(a,-.014,2.721,-cant+.087,'СЛУЖЕБНЫЙ',.165,w*1.46,0x5b422f)
      else a.face(0,.655,.012,.261,.144,0xb64e25)
      if(!q)wipers(a,.419,sill+.012,.037,cant/(2.918-sill))
    }else a.box(0,2.176,-.012,.071,1.32,.079,paint,METAL)
    const y=lab?.907:.817
    for(const t of both){
      if(lab){
        disc(a,.808*t,y,.028,.166,gasket)
        disc(a,.808*t,y,.071,.117,s>0?head:tail,s>0?lit:stop)
        disc(a,.901*t,1.293,.037,.046,s>0?0x975423:tail,METAL)
      }else{
        rounded(a,.684*t,y,.026,.493,.266,.049,0xab4222)
        a.box(.66*t,y,.067,.289,.178,.078,s>0?head:tail,s>0?lit:stop)
        a.box(.88*t,y,.063,.115,.151,.069,amber,METAL)
        disc(a,.074*t,.802,.051,.051,0xe88e4a)
      }
      a.box(.87*t,.473,-.113,.427,.386,.293,0xc7c9c9,METAL)
    }
    if(lab){
      a.box(0,.663,.028,w*2,.158,.174,graphite,METAL)
      number(a,'ВЛ-1',0,1.34,.014,1.01,.259,white)
      number(a,'452',0,1.07,.014,.873,.253,white)
    }else{
      number(a,'061',-.566,1.202,.041,.615,.221,white)
      a.box(0,.173,-.078,1.686,.236,.243,steel,METAL)
    }
    a.box(0,.414,-.156,1.32,.401,.209,truck,METAL)
    a.box(0,.503,.03,.365,.155,.353,dark,METAL)
  }
  if(q<2){
    for(const x of [-4.53,-1.65,1.23])f.box(x,3.236,0,1.532,.105,1.28,ivory,METAL)
    if(lab){
      f.box(-4.36,3.36,0,3.061,.274,1.8,dark,METAL)
      for(let i=-2;i<=2;i++)f.box(-4.36+i*.645,3.55,0,.19,.166,1.99,grey,METAL)
    }
  }
  pantograph(f,3.29,3.186,lab,q,lab?0xbb5024:0xb9572a)
}

function constellation(f,x,z,w,h,q){
  const p=[[-.5,.12],[-.425,.37],[-.32,.15],[-.43,-.29],[-.27,-.46],[-.09,-.365],[.057,.12],[-.149,.35],[.14,.48],[.28,.263],[.45,.34],[.5,-.041],[.427,-.398],[.318,-.42],[.19,-.12],[.21,-.4]]
  const point=j=>[x+p[j][0]*w,.819+p[j][1]*h,z]
  for(const path of [[0,1,2,3,4,2,7,6,8,9,10,11,12,14,6,9,14,13,12],[0,2,6,5,4],[7,8],[11,14,15]])for(let j=1;j<path.length;j++){
    f.beam(point(path[j-1]),point(path[j]),.012,0xf6c6bb,METAL,4)
  }
  if(!q)for(const [a,b] of p)f.sphere(x+w*a,.819+h*b,z,.029,.029,.021,white,LIGHT,5,3)
}
function nose(g,x,s,short,q){
  const f=endFrame(g,x*s),top=short?red:white
  // Each section is [height, depth on the shoulder, width, bow at centre].
  const sections=[
    [.186,-.254,.96,.122],[.335,-.158,1.061,.158],[.81,-.125,1.074,.15],
    [1.12,-.121,1.069,.146],[1.403,-.148,1.05,.147],[2.73,-.556,.946,.15],
    [3.019,-.728,.897,.116],[3.207,-.929,.82,.097],[3.281,-1.207,.734,.077]
  ]
  const pt=(r,u,offset=0)=>{
    const [y,z,w,b]=sections[r]
    return [w*u,y,z+b*(1-u*u)+offset]
  }
  const edges=[[-1.924,.189],[-1.924,.339],[-1.924,.88],[-1.924,1.215],[-1.924,1.83],[-1.924,2.787],[-1.924,3.02],[-1.924,3.199],[-1.924,3.281]]
  for(const j of both){
    const edge=k=>[j*([1.199,1.249,1.25,1.25,1.25,1.215,1.175,1.104,.961][k]),edges[k][1],edges[k][0]]
    for(let k=0;k<8;k++)f.quad(edge(k),edge(k+1),pt(k+1,j),pt(k,j),k<3?red:k===3?gasket:k<6?dark:top,METAL)
    const a=pt(4,j,.016),b=pt(5,j,.016)
    f.quad([j*1.262,1.811,-1.921],a,b,[j*1.236,2.782,-1.921],glass,TRAMGLASS+256)
    f.beam(pt(3,j),pt(5,j),.053,white,METAL,6)
    f.beam(pt(5,j),pt(6,j),.059,dark,METAL,6)
    f.beam(pt(6,j),pt(7,j),.06,top,METAL,6)
    if(!q){
      const P=pt(4,j,.019)
      f.beam([j*1.253,1.781,-1.906],P,.058,gasket,METAL,5)
      if(s>0)mirror(f,j,1.103,2.337,dark)
    }
  }
  for(let i=0;i<12;i++){
    const a=i/6-1,b=(i+1)/6-1
    for(let k=0;k<8;k++){
      const u=pt(k,a),v=pt(k,b),w=pt(k+1,b),t=pt(k+1,a)
      let color=k<4?white:k<7?gasket:top
      if(k===0||k===1&&(i<2||i>9))color=red
      f.quad(u,v,w,t,color,METAL)
    }
    const a0=.951*a,b0=.951*b
    const glassPt=(r,v)=>{const p=pt(r,v,.02);if(r===4)p[1]-=.086*(1-v*v);return p}
    f.quad(glassPt(4,a0),glassPt(4,b0),glassPt(5,b0),glassPt(5,a0),
      glass,TRAMGLASS+(s>0?6:2)*256,undefined,[i/12,0,(i+1)/12,1])
    // The panel follows the curved, sloping windscreen instead of cutting
    // through it in the middle. Map one destination across all twelve strips.
    const LEDpoint=(t,v,offset)=>{
      const A=pt(4,v,offset),B=pt(5,v,offset)
      return A.map((e,j)=>e+t*(B[j]-e))
    }
    const strip=(q1,q2,width,at,c,m)=>f.quad(LEDpoint(q1,a*width,at),LEDpoint(q1,b*width,at),LEDpoint(q2,b*width,at),LEDpoint(q2,a*width,at),c,m,undefined,[i/12,0,(i+1)/12,1])
    strip(.718,.973,.931,.038,gasket,0)
    strip(.753,.945,.852,.049,short?0xffd277:0xacffe5,LED)
    f.quad(pt(8,a),pt(8,b),[b*.961,3.28,-1.936],[a*.961,3.28,-1.936],top,METAL,UP)
  }
  for(const j of both){
    const m=s===1?lit:stop
    f.beam([j*.926,.94,-.022],[j*1.047,1.252,-.089],.088,dark,METAL,6)
    f.beam([j*.928,.956,.035],[j*1.044,1.238,-.034],.045,s===1?head:tail,m,7)
    disc(f,.9*j,.39,-.003,.068,gasket)
    disc(f,.9*j,.39,.015,.049,s===1?head:tail,m)
    f.box(.93*j,1.14,-.002,.05,.04,.064,amber,LIGHT)
  }
  if(!q){
    const a=f.frame(-.605,1.498,-.007,0)
    a.box(0,0,0,.154,.15,.017,0x155797,METAL)
    disc(a,-.013,.042,.017,.015,white)
    a.beam([-.012,.018,.017],[-.009,-.024,.017],.009,white)
    a.beam([-.01,-.021,.017],[.042,-.03,.017],.007,white)
    for(let i=0;i<9;i++){
      const pp=n=>[-.014+.04*Math.cos(n*.56+.4),-.014+.04*Math.sin(n*.56+.4),.015]
      a.beam(pp(i),pp(i+1),.005,white)
    }
  }
  if(!q&&s>0)wipers(f,.343,1.361,.012,.278)
  disc(f,0,1.209,.049,.084,0xb8a671)
  number(f,short?'5876':'5865',0,.924,.069,.787,.292,0xce2624)
  if(!q){
    f.box(0,.449,-.053,.933,.198,.18,ivory,METAL)
    f.box(0,.322,-.016,.209,.119,.182,graphite,METAL)
    f.box(0,.224,-.109,1.693,.084,.288,red,METAL)
  }
}
function modern(f,tag,q,holiday){
  const [L,W,B]=stock[tag],u=L*.5,h=W*.5,short=tag==='5876',mid=tag==='middle'
  const front=short||tag==='5865',back=short||tag==='reverse'
  const lo=-u+(back?1.92:0),hi=u-(front?1.92:0),span=hi-lo,xm=(lo+hi)/2,cap=short?0xda2620:0xf4efed
  f.box(xm,1.114,0,span,1.679,W-.073,red,METAL)
  f.box(xm,2.038,0,span,1.762,W-.128,dark)
  f.box(xm,.214,0,span-.03,.127,W-.135,0x211f23,METAL)
  f.box(xm,2.916,0,span+.011,.203,W-.19,dark)
  f.box(xm,3.034,0,span+.021,.184,W-.245,cap,METAL)
  f.box(xm,3.189,0,span+.021,.18,W-.568,cap,METAL)
  // Continuous black glazed belt, separated low boarding doors, warm sill lights.
  for(const s of both){
    const f1=sideFrame(f,h,s),m=xm*s,beg=m-span*.5,end=beg+span
    f1.box(m,.803,-.049,span,1.129,.099,red,METAL)
    f1.box(m,2.06,-.052,span,1.59,.09,gasket)
    f1.box(m,2.809,-.039,span,.07,.084,silver,METAL)
    f1.quad([beg,2.829,0],[end,2.829,0],[end,3.092,-.093],[beg,3.092,-.093],cap,METAL)
    f1.quad([beg,3.092,-.093],[end,3.092,-.093],[end,3.28,-.281],[beg,3.28,-.281],cap,METAL)
    f1.box(m,1.28,.018,span,.038,.049,0x747575,METAL)
    const tagged=short?[-5.386,-1.463,1.281,5.362]:mid?[-3.738,3.738]:front?[-4.537,2.606]:[-2.606,4.537]
    const pos=short&&s===-1?[]:tagged.map(x=>x*s).sort((a,b)=>a-b)
    const windowBand=(a,b)=>{
      const count=Math.max(1,Math.round((b-a)/1.382))
      const w=(b-a)/count
      if(w<.28)return
      if(q>=2){f1.face((a+b)*.5,2.049,.012,b-a,1.351,glass,GLASS);return}
      for(let j=0;j<count;j++){
        const x=a+(j+.5)*w
        sideGlass(f1,x,2.041,.024,w-.019,1.426,Math.abs(Math.round(x+5))%6,false,q)
        if(!q&&j%3===0){
          f1.box(x,2.501,.057,w-.09,.032,.021,gasket)
          f1.box(x,2.664,.054,.179,.034,.031,silver,METAL)
        }
      }
    }
    let here=beg+.02
    for(const p of pos){
      windowBand(here,p-.785)
      if(q<2)doors(f1,p,s,.251,2.807,true,q)
      else f1.face(p,1.498,.042,1.402,2.528,dark)
      here=p+.785
    }
    windowBand(here,end-.02)
    const axle=short?4.04*s:mid?0:front?-.706*s:.706*s
    for(const a of short?[-4.04,4.04]:[axle]){
      f1.box(a,.316,.016,2.852,.302,.059,0x24232a)
      f1.box(a,.512,.038,2.972,.123,.071,white,METAL)
      f1.box(a,.615,.019,2.93,.088,.063,0xe43834,METAL)
      if(q<2){
        f1.box(a,.418,.067,2.598,.196,.023,0x343338,METAL)
        if(!q)for(const j of both)f1.box(a+j*1.397,.419,.065,.091,.22,.074,red,METAL)
        constellation(f1,a,.084,2.51,1.08,q)
      }
      if(holiday&&q<2)f1.face(a,1.87,.13,2.516,1.926,0x1578ff,GLITTER+21*256)
    }
    if(holiday&&q<2){
      f1.quad([beg,2.83,.024],[end,2.83,.024],[end,3.181,-.071],[beg,3.181,-.071],0x657dff,GLITTER+119*256)
    }
    if(!mid&&q<2){
      const sign=(short?-.046:front?-2.878:2.878)*s
      print(f1,sign,.966,.094,'ПЕРМЬ',.222,1.098,white)
      number(f1,short?'5876':'5865',sign,.745,.094,.819,.181,white)
      f1.face(sign,2.555,.076,1.394,.219,0xffcb6f,LED)
    }
  }
  for(const s of both)bogie(f,B*.5*s,false,q)
  if(front)nose(f,u,1,short,q)
  if(back)nose(f,-u,-1,short,q)
  if(q<2){
    ac(f,short?-3.2:xm-1.27,3.28,2.774,1.728,q)
    if(!mid)ac(f,short?.074:xm+.762,3.28,1.843,1.531,q)
  }
  if(front)pantograph(f,short?3.97:2.382,3.283,false,q,red)
}
export function tramMesh(tag,q,winter){
  const g=new MeshBuilder(2048),f=g.frame(0,0,0)
  if(tag==='452'||tag==='061')classic(f,tag,q)
  else modern(f,tag,q,winter&&tag==='5876')
  return g.data()
}
