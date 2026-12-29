import * as T from 'three'
import {rand,pick,TAU} from './geo'
import {canvas} from './textures'
import {glyphs} from './paint'

// Original local shopfronts, street signs, festival posters and repeating balcony panels.
// Painted once at load, then shared by all districts and all moving vehicles.
const storefronts=[
  ['ПЕКАРНЯ','#b04e2b','#fff1ca','хлеб и выпечка'],['АПТЕКА','#16715f','#f0f5dd','ежедневно 8–22'],
  ['ПРОДУКТЫ','#d8dcc6','#1d5540','у дома'],['ЦВЕТЫ','#663d45','#ffe3e4','студия флористики'],
  ['кофе на Каме','#254559','#ebc899','кофейня'],['МАСТЕРСКАЯ','#cfac5e','#222a30','ключи · ремонт обуви'],
  ['книги','#19404a','#f8e6c1','магазин на углу'],['ПЕЛЬМЕННАЯ','#93402f','#fff0d3','посекунчики · чай'],
  ['ПАРИКМАХЕРСКАЯ','#384655','#e5d6bf','стрижки'],['ПРОДУКТЫ','#9d2726','#faf5d2','24 часа'],
  ['ПОЧТА','#2f5790','#fffbee','отделение связи'],['театр кукол','#dbc8a4','#352539','билетная касса'],
  ['булочная','#e1c79b','#512c22','кофе · круассаны'],['МАРКЕТ','#486447','#f5efd3','овощи и фрукты'],
  ['БАНК','#3e6e72','#eff5eb','банкомат'],['КУЛИНАРИЯ','#007b77','#fff8d6','всегда свежее'],
  ['КРАЕВЕДЕНИЕ','#b3a183','#222b2b','книжный зал'],['БИСТРО','#35332e','#ffba61','обеды'],
  ['МЕБЕЛЬ','#95412d','#ffe7d7','центр интерьера'],['ДОМ БЫТА','#485260','#fee6c5','мастерские'],
  ['ПОЛИКЛИНИКА','#f8f6ef','#22567b','регистратура'],['ШКОЛА','#205073','#e5debd','Пермь'],
  ['АВТОСЕРВИС','#28405b','#f7be34','запчасти'],['магазин','#f1d4a4','#73252b','9–21']
]
export async function signage(high=true){
  await Promise.all([500,700,800].map(w=>document.fonts.load(w+' 32px Manrope','Пермь abc').catch(()=>[])))
  const cell=high?384:256, ctx=canvas(cell*4,cell*8),r=rand(19830701)
  function text(str,x,y,size,col,w=464,weight=800,fam='Manrope, Arial'){
    ctx.fillStyle=col
    ctx.font=weight+' '+size+'px '+fam+', sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(str,x,y,w)
  }
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
  function line(x1,y1,x2,y2,c,w=4){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
  function tri(x,y,w,h,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-w/2,y+h);ctx.lineTo(x+w/2,y+h);ctx.fill()
  }
  function begin(k){
    ctx.save()
    ctx.scale(cell/512,cell/512);ctx.translate(k%4*512,Math.floor(k/4)*256)
    ctx.beginPath();ctx.rect(0,0,512,256);ctx.clip()
  }
  for(let k=0;k<24;k++){
    begin(k)
    const [title,bg,accent,lower]=storefronts[k]
    rect(0,0,512,256,bg)
    if(k%3===0||k===15){
      rect(6,12,500,5,accent);rect(6,239,500,5,accent)
      for(let i=0;i<31;i++)rect(8+i*16,15,3,223,'#0000000f')
    }
    text(title,256,103,107,accent,466)
    text(lower,256,194,47,accent,306,600)
    if(k===1){
      for(let x of [44,464]){rect(x-7,155,14,70,accent);rect(x-22,181,44,17,accent)}
    }
    ctx.restore()
  }
  for(let k=24;k<=31;k++){
    begin(k)
    const dark=k%2===0
    rect(0,0,512,256,dark?'#182938':'#e3d3af')
    const names=['БЕЛЫЕ НОЧИ','ОПЕРА','КАМА','ПЕРМЬ','УЛИЧНЫЙ ТЕАТР','УРАЛ','БАЛЕТ','ЛЕТО В ГОРОДЕ']
    const accent=['#ca4435','#cb4c3f','#388195','#175c52','#c85432','#bd3d27','#a55379','#e78c2c'][k-24]
    const ink=dark?'#fff1d4':'#172538'
    for(let j=0;j<8;j++){
      if(k%3===1)circle(119,129,111-j*13.5,j%2?ink:accent)
      else if(k%3===2)tri(28+j*24,j%2?70:26,104,j%2?135:170,j%2?ink:accent)
      else line(15+j*22,240,81+j*22,11,j%3?accent:ink,16)
    }
    rect(278,28,184,3,ink)
    text('ПЕРМЬ',368,61,29,ink,172)
    text(names[k-24],368,136,66,ink,261)
    text('ГОРОД НА КАМЕ',371,205,22,ink,190)
    ctx.restore()
  }
  for(let k=32;k<=39;k++){
    begin(k)
    const cold=k%2
    const gradient=ctx.createLinearGradient(0,0,0,256)
    gradient.addColorStop(0,cold?'#556570':'#806650');gradient.addColorStop(.38,'#302d27');gradient.addColorStop(1,cold?'#213442':'#4b3b30')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256)
    for(let j=0;j<4;j++){
      const x=19+j*126
      rect(x,27,86,7,cold?'#dbe1d8':'#ffdfaa')
      rect(x-6,25,98,13,'#fff6b52a')
    }
    for(let j=0;j<5;j++){
      const y=95+j*31
      rect(5,y,502,4,cold?'#98a4a5':'#aa885f')
      for(let x=9;x<490;){
        const w=6+r()*19,h=9+r()*18
        rect(x,y-h,w,h,pick(['#755137','#8e443d','#89835a','#666462','#b5a16b','#3b606b','#6f8a84','#8d845b','#4d4748'],r))
        rect(x+1,y-h*.6,w-3,3,'#ddd3be99');x+=w+2
      }
    }
    if(k===38||k===39){rect(0,120,512,136,'#28404aaa');text(k===38?'ОТКРЫТО':'КАФЕ',262,181,48,'#f9cf87')}
    for(const x of [28,173,412]){
      const grad=ctx.createLinearGradient(x,0,x+109,0)
      grad.addColorStop(0,'#829ca929');grad.addColorStop(1,'#a4c4ca01')
      ctx.fillStyle=grad;ctx.fillRect(x,0,111,256)
    }
    ctx.restore()
  }
  for(let k=40;k<=47;k++){
    begin(k)
    const white='#fffcf5',black='#20242b',blue='#175397'
    if(k===40||k===41){
      rect(0,0,512,256,k===40?'#dbed24':white)
      rect(27,13,458,230,white);rect(36,18,440,220,blue)
      if(k===40){
        tri(256,26,402,197,white)
        circle(245,93,22,black)
        for(const a of [[245,111,216,154],[225,150,157,185],[225,149,276,184],[238,120,299,140],[237,122,195,115],[195,115,177,131]])line(...a,black,14)
        for(let x=103;x<420;x+=66)rect(x,197,47,8,black)
      }else text('P',256,144,222,white,343)
    }
    if(k===42||k===44){
      rect(0,0,512,256,white);rect(12,6,488,244,blue);rect(45,25,422,171,white)
      rect(98,70,316,83,black);rect(110,79,292,35,white)
      for(let i=1;i<5;i++)rect(112+i*58,78,8,41,black)
      for(let x of [149,349])circle(x,151,23,black)
      if(k===44){
        for(const r of [[214,70,277,52],[277,52,231,36],[189,35,314,35]])line(...r,black,7)
        rect(91,128,325,12,black);rect(117,150,276,14,black)
      }
      text(k===44?'ТРАМВАЙ':'АВТОБУС',256,221,30,white)
    }
    if(k===43){
      rect(0,0,512,256,white);rect(0,0,512,51,'#373f4a');text('ТРАНСПОРТ ПЕРМИ',244,26,28,white)
      for(let i=0;i<6;i++){
        rect(18,60+i*32,92,25,i%2?'#b3423d':'#317460')
        text(String([1,7,12,23,68,79][i]),60,73+i*32,19,white)
        for(let j=0;j<11;j++)rect(132+j*33,62+i*32,17,14,j%3?'#858988':'#babfbd')
      }
    }
    if(k===45){
      rect(0,0,512,256,k===44?'#29282a':'#1f2725')
      text(k===44?'7  ВОКЗАЛ':'ПЕРМЬ II',256,128,141,'#fbb843',453,700)
      for(let x=0;x<512;x+=7)line(x,0,x,256,'#1c221f8b',2)
    }
    if(k===46){
      rect(0,0,512,256,'#24425c')
      text('ВХОД',256,119,115,white);rect(54,198,404,7,white)
    }
    if(k===47){
      rect(0,0,512,256,'#f0dfb5')
      for(let i=0;i<14;i++)rect(i*38,0,19,256,'#ac4338')
    }
    ctx.restore()
  }
  for(let k=48;k<56;k++){
    begin(k)
    if(k<52){
      rect(0,0,512,256,k%2?'#073654':'#386650')
      if(k===48){text('ПЕРМЬ',256,128,139,'#fcfbf8')}
      if(k===49){text('ПЕРМЬ · 1723',256,121,87,'#f0d598')}
      if(k===50){text('ВХОД',256,80,96,'#faf7d8');text('СО ДВОРА',256,185,54,'#faf7d8')}
      if(k===51){text('24',256,124,197,'#f3d25a')}
    }else if(k===55){
      rect(0,0,512,256,'#dbd8d3')
      for(let i=0;i<15;i++)rect(17,24+i*14,479,7,'#55595a')
      circle(127,128,99,'#696761');circle(127,128,83,'#343437')
      for(let j=0;j<13;j++)circle(127+Math.sin(j*TAU/13)*59,128+Math.cos(j*TAU/13)*59,13,'#767775')
      circle(127,128,35,'#74787c')
    }else{
      const bars=k===52?'#ded9cf':k===53?'#756658':'#484d52'
      const n=k===52?4:k===53?5:3
      rect(0,0,512,256,bars)
      for(let i=0;i<n;i++){
        const x=i*512/n+6,w=512/n-12
        const grad=ctx.createLinearGradient(0,0,0,256)
        grad.addColorStop(0,pick(['#7e8a8b','#809399','#879296','#6e7e89'],r))
        grad.addColorStop(.42,'#53636b');grad.addColorStop(1,'#2d383c')
        ctx.fillStyle=grad;ctx.fillRect(x,7,w,241)
        if(k!==54&&i%3!==1){
          rect(x+1,7,w*.58,223,'#918b7f77')
          for(let j=0;j<6;j++)rect(x+j*w*.085,7,3,219,'#adaca679')
        }
        if(i===1)rect(x,7,w-3,237,'#10121588')
        if(k!==54)rect(x,76,w,6,bars)
      }
    }
    ctx.restore()
  }
  begin(0);ctx.restore()
  ctx.save();ctx.scale(cell/512,cell/512)
  glyphs.forEach((ch,i)=>text(ch,(i%32+.5)*64,(56+Math.floor(i/32)+.52)*64,56,'#ffffff',62))
  // Two rows below the type atlas hold fictional local registration plates.
  const letters='АВЕКМНОРСТУХ'
  for(let i=0;i<32;i++){
    ctx.save();ctx.translate(i%8*256,(60+Math.floor(i/8))*64);ctx.scale(.5,.5)
    const digits=String((163*i+172)%999).padStart(3,'0')
    const id=letters[i%12]+digits+letters[(i*7+6)%12]+letters[(i*9+6)%12]
    rect(0,0,512,128,'#16181e');rect(6,6,500,116,'#e8e8dd')
    text(id,190,71,113,'#181820',344,800,'Arial')
    rect(370,3,5,122,'#262627')
    text(i%4===0?'59':'159',436,48,74,'#181820',124,800,'Arial')
    text('RUS',411,103,29,'#303038',60)
    rect(450,89,42,10,'#fafafa');rect(450,99,42,10,'#2e518f');rect(450,109,42,10,'#d64a3a')
    ctx.restore()
  }
  ctx.restore()
  const texture=new T.CanvasTexture(ctx.canvas)
  texture.flipY=false;texture.anisotropy=4;texture.needsUpdate=true
  return texture
}
