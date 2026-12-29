import * as THREE from 'three'
import {rand,pick,clamp,TAU} from './geo'

// Each layer repeats as four bays by four storeys. RGB is albedo, alpha is a material mask.
// This keeps the glass, painted plaster, brick, relief and occupied rooms separate when lit.
export function arrayTexture(pixels,w,h,n){
  const tex=new THREE.DataArrayTexture(pixels,w,h,n)
  tex.format=THREE.RGBAFormat;tex.type=THREE.UnsignedByteType
  tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter
  tex.generateMipmaps=true;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true
  return tex
}
export function canvas(size,h=size){
  const c=document.createElement('canvas');c.width=size;c.height=h
  return c.getContext('2d',{willReadFrequently:true})
}
export async function imageData(src) {
  const im=new Image()
  im.src=src
  await im.decode()
  return im
}
export async function texture(src,repeat=true){
  const tex=new THREE.Texture(await imageData(src))
  tex.wrapS=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping
  tex.needsUpdate=true
  return tex
}
export async function materials(sources) {
  const w=512,ctx=canvas(w),pixels=new Uint8Array(w*w*4*sources.length)
  await Promise.all(sources.map(async(src,i)=>{
    const im=await imageData(src)
    ctx.drawImage(im,0,0,w,w)
    pixels.set(ctx.getImageData(0,0,w,w).data,i*w*w*4)
  }))
  return arrayTexture(pixels,w,w,sources.length)
}
export function facades(size=768){
  const count=16,pixels=new Uint8Array(count*size*size*4),b=size/4
  const ctx=canvas(size),mask=canvas(size)
  ctx.scale(b/160,b/160);mask.scale(b/160,b/160)
  const rect=(x,y,w,h,col,value=255)=>{
    ctx.fillStyle=col;ctx.fillRect(x,y,w,h)
    if(value!==null){mask.fillStyle='rgb('+value+','+value+','+value+')';mask.fillRect(x,y,w,h)}
  }
  const grad=(x,y,w,h,a,c,vert=true)=>{
    const g=ctx.createLinearGradient(x,y,x+(vert?0:w),y+(vert?h:0))
    g.addColorStop(0,a);g.addColorStop(1,c);ctx.fillStyle=g;ctx.fillRect(x,y,w,h)
  }
  const white='#eee9de'
  for(let k=0;k<count;k++){
    const r=rand(4524+k*1791)
    rect(0,0,640,640,'#d4d4d4')
    const antique=k===5||k===10||k===14,modern=k===6||k===7||k===9
    const panel=k===3||k===4,shop=k===9
    const factory=k===8
    const wood=k===1
    if(k===2||k===5||k===14||k===12){
      for(let j=0;j<80;j++)for(let i=0;i<=27;i++){
        const v=k===2?182+r()*44:202+r()*19
        rect(24*i-(j%2)*12,j*8,23,7,'rgb('+v+','+v+','+v+')')
      }
    }
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      ctx.save();mask.save()
      ctx.translate(i*160,j*160);mask.translate(i*160,j*160)
      const end=i===3
      if(wood){
        for(let z=0;z<160;z+=10)grad(0,z,160,10,'#8e8e8e','#e5e5e5')
      }
      if(panel||modern){
        rect(0,0,160,160,panel?pick(['#cecece','#d6d6d6','#d1d1d1'],r):'#d9d9d9')
        if(k===4&&i===2||k===6&&i===0||k===3&&i===3)rect(0,0,160,160,k===6?'#657079':k===4?'#858b8e':'#b7b3aa',k===6?178:220)
        if(panel){
          rect(0,0,160,2,'#777')
          rect(0,2,160,2,'#e6e6e6')
          rect(0,0,1.9,160,'#8f8f8f')
          rect(2,0,1.3,160,'#e3e3e3')
          grad(1,0,7,160,'#34231b21','#33221100',false)
        }else{
          for(let z=0;z<160;z+=40)rect(0,z,160,.85,'#959595')
          for(let x=0;x<160;x+=40)rect(x,0,.75,160,'#939393')
        }
      }
      if(k===0||factory||k===11){
        for(let m=0;m<160;m+=8)grad(m,0,8,160,'#acacac','#eaeaea',false)
        rect(0,0,160,4,'#909090')
      }
      if(k===13){
        rect(12,36,136,124,'#353a3a',200)
        rect(16,40,128,120,pick(['#54636a','#705950','#686865','#6a817a'],r),183)
        rect(79,40,3,120,'#313534',197)
        rect(69,100,9,4,'#202126',196)
        for(let z of [55,131])for(let x of [15,137])rect(x,z,10,4,'#23282a',196)
      }else if(k!==11&&k!==15){
        let w=k===0?53:wood?56:antique?64:panel&&end?103:k===7?154:k===6?96:shop?137:factory?130:k===12?111:79
        let h=k===0?32:wood?75:antique?94:k===7?119:shop?123:k===6?97:factory?60:76
        let x=80-w/2,y=76-h/2
        if(factory||k===0)y-=12
        let panes=k===7||k===12||shop?4:w>93?3:2
        const sash=modern||factory?'#38464d':pick(['#e2ddd2','#cdc9bf','#ebe9e1','#d9dcda','#f5f2e8'],r)
        if(antique||wood){
          rect(x-10,y-8,w+21,h+20,'#a19786',235)
          rect(x-9,y-10,w+18,h+19,white,198)
          rect(x-12,y-15,w+24,8,'#e6e1d5',190)
          grad(x-11,y-7,w+22,8,'#00000059','#00000000')
          if(!wood){
            rect(x-15,y-18,w+30,4,'#fff9ea',190)
            rect(73,y-18,14,15,'#f1eae0',195)
            rect(x-8,y+h+12,w+16,14,'#afa99c',225)
            rect(x-6,y+h+14,w+12,12,white,190)
            rect(0,0,160,4,'#e9e4d6',188)
            if(!i){
              grad(0,0,9,160,'#e9e4d4','#c5beac',false)
              rect(1,0,5,160,white,195)
            }
          }
        }
        rect(x-4,y-3,w+8,h+6,'#767168',190)
        rect(x-2,y-2,w+4,h+4,'#414343',175)
        rect(x,y,w,h,sash,190)
        const occupancy=10+Math.floor(r()*119)
        const blind=pick(['#987c62','#847e75','#a59885','#82766a','#8f989a'],r)
        for(let u=0;u<panes;u++){
          const g=x+3+u*(w-3)/panes,sz=(w-3)/panes-3,ht=h-6
          rect(g,y+3,sz,ht,pick(['#263742','#384b58','#27353b','#384452','#2d3c46','#26313a'],r),occupancy)
          grad(g,y+3,sz,ht,'#819cb196','#0c101200')
          rect(g,y+3,sz,3,'#0000004a',null)
          if(r()<.73&&!factory&&k!==7){
            const ww=sz*(.16+r()*.64)
            rect(g+(u===0?0:sz-ww),y+4,ww,ht-1,blind+'93',null)
            for(let v=1;v<ww;v+=5)rect(g+(u===0?0:sz-ww)+v,y+5,1.8,ht-3,'#fff4d844',null)
          }
          if(r()<.15&&!factory)rect(g,y+3,sz,ht*(.14+.6*r()),'#c1b7a582',null)
          if(r()<.14&&k!==7)rect(g+sz*.42,y+h-12,sz*.38,9,'#314637',null)
        }
        if(antique||factory||wood||shop||k===12)rect(x,y+h*.285,w,3.5,sash,185)
        if(k===3||k===4||k===2||k===6)rect(x+w*.5,y+h*.3,w*.5,2,sash,196)
        rect(x-4,y+h,w+8,3,white,197)
        grad(x-4,y+h+3,w+12,6,'#100e0c6e','#24120000')
        grad(x-4,y-1,5,h,'#130f0b4a','#22180000',false)
        if((k===3||k===4||k===2)&&r()<.15){
          rect(119,117,31,19,'#786f61',174)
          rect(117,115,31,19,'#d6d5d1',175)
          ctx.fillStyle='#757773';ctx.beginPath();ctx.arc(128,125,7,0,TAU);ctx.fill()
        }
        if(k===7||shop)rect(0,y+h+4,160,8,'#52585a',205)
      }
      ctx.restore();mask.restore()
    }
    const rgb=ctx.getImageData(0,0,size,size).data,alpha=mask.getImageData(0,0,size,size).data
    for(let i=0;i<rgb.length;i+=4){
      const noise=(r()-.5)*12
      rgb[i]+=noise;rgb[i+1]+=noise;rgb[i+2]+=noise;rgb[i+3]=alpha[i]
    }
    pixels.set(rgb,k*rgb.length)
  }
  return arrayTexture(pixels,size,size,count)
}

// Local foliage silhouettes built from branching stems and small individually shaded leaves.
export function foliage(size=512){
  const n=18,ctx=canvas(size),pixels=new Uint8Array(n*size*size*4)
  const plant=(x,y,dx,dy,w,col)=>{
    ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke()
  }
  for(let k=0;k<n;k++){
    const r=rand(72973+k*41),pine=k===3||k===4,brush=k===6||k===7,birch=k===1
    ctx.clearRect(0,0,size,size)
    ctx.lineCap='round'
    ctx.save();ctx.scale(size/512,size/512)
    const leaves=(x,y,w,h,num,tone)=>{
      for(let i=0;i<num;i++){
        const u=r()*TAU,radius=Math.sqrt(r())
        const px=x+Math.cos(u)*radius*w,py=y+Math.sin(u)*radius*h,light=clamp(tone+Math.cos(u+.9)*radius*.17+r()*.39-.2,.19,1)
        ctx.fillStyle='rgb('+Math.round(light*242)+','+Math.round(light*255)+','+Math.round(light*206)+')'
        const a=r()*TAU,s=.86+2.52*r()
        ctx.beginPath();ctx.ellipse(px,py,s*1.58,s,a,0,TAU);ctx.fill()
      }
    }
    const twig=(x,y,a,len,w,depth)=>{
      const dx=Math.cos(a)*len,dy=Math.sin(a)*len
      plant(x,y,dx,dy,w,birch?'#d2c9b8':'#6f5f4f')
      if(!depth){
        const v=clamp(.86-(y+dy)/1050+r()*.23,.25,1)
        leaves(x+dx,y+dy,14+r()*23,13+r()*22,81,v)
        return
      }
      for(let i=-1;i<=1;i++){
        let angle=a+i*(.45+r()*.28)+(r()-.5)*.42
        twig(x+dx,y+dy,angle,len*(.59+r()*.26),w*.61,depth-1)
      }
    }
    if(k>=10){
      // From above the edge breaks down into irregular fans of boughs.
      // Build darker outer sprays first, leaving gaps around their tips.
      const fir=k===13,evergreen=fir||k===14
      const rings=fir?6:4
      for(let layer=0;layer<rings;layer++){
        const scale=1-layer/rings
        const count=Math.floor((fir?15:20)*scale)+6
        for(let b=0;b<count;b++){
          const a=(b+r()*.72)*TAU/count+layer*1.46
          const dx=Math.cos(a),dy=Math.sin(a)
          const radius=(fir?194+r()*44:151+r()*69)*scale
          const span=(evergreen?14:23)+r()*(evergreen?13:16)
          const shade=.91-.34*scale+.17*r()
          for(let i=0;i<6;i++){
            const offset=(r()-.5)*span*1.28
            const dist=radius*(.44+.081*i+r()*.067)
            leaves(256+dx*dist-dy*offset,256+dy*dist+dx*offset,span,span*(.72+r()*.53),evergreen?61:91,shade-.12+.046*i)
          }
        }
      }
      leaves(254,251,23,24,154,.956)
    }else if(k===8||k===9){
      for(let j=0;j<290;j++){
        const x=(r()+r())*185+71,y=509-r()*21,dx=(r()-.5)*154,dy=-(r()**1.65*336+52)*(1-.62*Math.abs(x-256)/190)
        const light=80+r()*145
        plant(x,y,dx*.38,dy*.6,r()*5+1,'rgb('+light+','+light+','+light*.63+')')
        plant(x+dx*.38,y+dy*.6,dx*.62,dy*.4,r()*2.4+1,'rgb('+light+','+light+','+light*.68+')')
        if(k===9&&j%17===0)leaves(x+dx,y+dy,6,9,8,.93)
      }
    }else if(pine){
      // Scots pines have a narrow bare trunk beneath an uneven, spreading crown.
      if(k===4){
        plant(254,513,4,-289,13.1,'#816249')
        plant(258,508,1,-322,6,'#aa8560')
        plant(257,286,-6,-235,7.5,'#a28264')
        for(let i=0;i<30;i++){
          const y=345-r()*190,s=r()<.5?-1:1
          plant(257,y,s*(8+r()*25),-5-r()*12,2+r()*1.1,'#695341')
        }
        for(let i=0;i<48;i++){
          const s=i%2?1:-1,y=262-i*4.23+r()*23
          const l=(.43+r()*.56)*Math.min(165,39+y*.87),rise=13+r()*27
          plant(256,y,l*s,-rise,2.8+(y/98),'#77624d')
          const count=Math.floor(l*.112)
          for(let j=1;j<=count;j++){
            const px=256+j/count*s*l,py=y-j/count*rise
            const h=13+r()*29
            plant(px,py,s*13,-h,2.3,'#6b5e48')
            leaves(px+s*13,py-h,11+r()*22,6+r()*20,63,.49+(260-y)/940+.2*r())
          }
        }
        leaves(250,37,41,19,172,.86)
      }else{
      plant(256,512,0,-481,10,'#766152')
      for(let y=452;y>24;y-=5){
        for(let s of [-1,1]){
          const w=(.23+.21*r())*y+7
          plant(256,y,w*s,26,3,'#4c4b39')
          for(let j=0;j<10;j++)leaves(256+w*s*j/10,y+24*j/10,8+w/7,9+r()*17,32,.34+j*.043+r()*.18)
        }
      }
      }
    }else if(brush){
      for(let j=0;j<160;j++){
        const a=r()*TAU,l=r()**.5
        leaves(256+Math.cos(a)*l*212,253+Math.sin(a)*l*206,22+r()*31,19+r()*38,112,.92-l*.28+Math.cos(a+1)*l*.26)
      }
    }else{
      const tx=247+17*r(),ty=k===5?303:368
      plant(256,ty+33,tx-256,-115,birch?9:13,birch?'#d4cbbc':'#665240')
      plant(256,513,tx-256,ty-513,birch?12:17,birch?'#e8e1d0':'#725a46')
      if(birch)for(let j=0;j<21;j++)plant(250+9*r(),365+145*r(),r()*8,1,2,'#63584c')
      for(let j=0;j<9;j++){
        const a=-Math.PI*.5+(j/8-.5)*2.42
        twig(tx,ty-r()*72,a+(r()-.5)*.3,46+r()*26,7+r()*4,3)
      }
      for(let j=0;j<100;j++){
        const a=r()*TAU,l=r()**.5
        leaves(256+Math.cos(a)*l*145,173+Math.sin(a)*l*140,14+r()*29,19+r()*35,72,.91-l*.31+Math.cos(a+1.2)*l*.18)
      }
    }
    ctx.restore()
    const data=ctx.getImageData(0,0,size,size).data
    pixels.set(data,k*data.length)
  }
  return arrayTexture(pixels,size,size,n)
}
