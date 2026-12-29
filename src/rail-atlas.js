import {CanvasTexture} from 'three'
import {canvas} from './textures'
import {rand,pick} from './geo'
import {boardLabels} from './railway'

// A small shared atlas. Destination panels use the actual direction of the
// route. Lower cells give each window a view into a different part of the car.
export function railAtlas(){
  const ctx=canvas(1024,1024)
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const oval=(x,y,w,h,c)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill()
  }
  rect(0,0,1024,1024,'#070d13')
  ctx.textAlign='center';ctx.textBaseline='middle'
  for(const [i,label] of boardLabels.entries()){
    ctx.save();ctx.translate((i%2)*512,Math.floor(i/2)*32)
    ctx.scale(1.59,1)
    ctx.font='bold 26px Arial'
    ctx.fillStyle='#ffffff'
    ctx.fillText(label,161,17,303)
    ctx.restore()
  }
  const r=rand(5876061)
  for(let i=0;i<8;i++){
    ctx.save()
    ctx.translate((i%4)*256,512+Math.floor(i/4)*256)
    ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip()
    const front=i>=6,light=i%2===0
    rect(0,0,256,256,'#59616b')
    for(let j=-1;j<3;j++){
      const x=j*118+33+r()*18
      rect(x,24,115,202,'#313b40')
      const g=ctx.createLinearGradient(0,48,0,199)
      g.addColorStop(0,'#c4d7df');g.addColorStop(.33,'#9babaa');g.addColorStop(.64,'#6f8681');g.addColorStop(1,'#62635c')
      rect(x+6,32,101,149,g)
      rect(x+8,68,99,3,'#474c4d')
    }
    rect(0,0,256,36,'#777367')
    rect(0,28,256,5,light?'#fff5df':'#d2c9a8')
    rect(0,42,256,5,'#363b3d')
    rect(0,45,256,1,'#d0c6a8')
    if(!front){
      for(let j=0;j<5;j++){
        let x=j*57-12
        rect(x,168,52,79,'#384450')
        rect(x+1,163,51,9,'#79888a')
        rect(x+4,171,42,44,'#525d68')
      }
      for(let j=0;j<4;j++){
        rect(20+j*62,44,3,21,'#3d3d42')
        oval(21+j*62,67,10,8,'#cda55e')
        oval(21+j*62,67,6,4,'#566063')
      }
    }
    function person(x,y,col,hair){
      oval(x,y+63,31,42,col);rect(x-13,y+23,26,12,'#b98969')
      oval(x,y,18,27,'#c0977a')
      oval(x,y-12,20,17,hair);oval(x-16,y-2,5,15,hair)
      rect(x-14,y-1,29,4,'#443c37')
    }
    if(front){
      rect(0,32,256,29,'#b4b097');rect(120,62,136,100,'#999887')
      rect(119,64,136,2,'#353333')
      for(let j=0;j<6;j++)rect(137+j*20,88,11,16,'#373738')
      rect(35,88,71,120,'#423f3d')
      person(77,110,'#485565','#3d302a')
      rect(0,174,256,96,'#6e716c')
      rect(0,172,256,4,'#b5b3a5')
      rect(94,136,69,34,'#242a30')
      rect(97,140,63,26,'#465453')
    }else{
      for(let j=0;j<3;j++)if(r()<.66)person(21+j*76+r()*28,r()<.34?83:147,
        pick(['#3d4448','#68747c','#865749','#a18c6d','#3c4a4b'],r),pick(['#3a3029','#8f7248','#564637'],r))
      rect(203,0,5,256,'#bd8b39');rect(205,0,2,256,'#eed08b')
    }
    ctx.restore()
  }
  const map=new CanvasTexture(ctx.canvas)
  map.flipY=false;map.anisotropy=4;map.needsUpdate=true
  return map
}
