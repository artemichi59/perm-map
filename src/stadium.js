import {bankPoint,embankment} from './kama-steps'
import {pitches,basket,gates,hallFloor,hallYaw} from './stadium-plan'
import {ground,TAU} from './geo'
import {METAL,STONE,ROOF,GLASS,LIGHT} from './mesh'
import {hipped,letters,column,glazing,entrance,cornice,each} from './architecture'
import {windowBay} from './kurya'
const steel=0x4d6069,cream=0xeacfa3,trim=0xfffaed,slate=0x605b58,red=0x963d39
const ink='#f8f8f8',grass='#0800ff',rubber='#a600ff',blue='#f000ff'
const yaw=embankment[2]
function circle(c,x,z,r,a=0,b=TAU){
  c.beginPath();c.arc(x,z,r,a,b);c.stroke()
}
function oval(c,r){
  c.beginPath()
  c.ellipse(0,-54,r,r*.74,0,Math.PI,TAU)
  c.ellipse(0,54,r,r*.74,0,0,Math.PI)
  c.closePath()
}
// Draw the markings once into the tile control texture. Distances and
// orientations are shared with the goals and the two pairs of hoops.
export function stadiumPaint(c,occ){
  for(const [x,z,a,y,len,width] of pitches){
    c.save();c.translate(x,z);c.rotate(yaw+a)
    if(len===104){
      for(const [r,fill] of [[42.45,rubber],[34.7,grass]]){
        oval(c,r);c.fillStyle=fill;c.fill()
      }
      c.strokeStyle=ink;c.lineWidth=.142
      for(let j=0;j<=6;j++){oval(c,34.7+j*1.285);c.stroke()}
      for(const t of [-51.3,40.2,46.2,52.2])c.strokeRect(-42.43,t,7.72,.038)
    }
    c.fillStyle=grass;c.fillRect(-width/2-1,-len/2-1,width+2,len+2)
    for(let i=0;i<14;i+=2){
      c.fillStyle='#3800ff';c.fillRect(-width/2,-len/2+i*len/14,width,len/14)
    }
    c.strokeStyle=ink;c.lineWidth=.272
    c.strokeRect(-width/2,-len/2,width,len);circle(c,0,0,9.15)
    c.beginPath();c.moveTo(-width/2,0);c.lineTo(width/2,0);c.stroke()
    c.fillStyle=ink;c.fillRect(-.31,-.31,.62,.62)
    for(const s of [-1,1]){
      c.save();c.scale(1,s)
      const end=len/2
      c.strokeRect(-20.16,end,40.32,-16.5);c.strokeRect(-9.16,end,18.32,-5.5)
      c.fillRect(-.25,end-11.25,.5,.5)
      circle(c,0,end-11,9.15,Math.PI+.645,TAU-.645)
      for(const i of [-1,1])circle(c,i*width/2,end,1.2,1.5*Math.PI+(i>0?-Math.PI/2:0),i>0?1.5*Math.PI:TAU)
      c.restore()
    }
    c.restore()
  }
  const [x,z,a]=basket
  c.save();c.translate(x,z);c.rotate(yaw+a)
  c.fillStyle=rubber;c.fillRect(-16.5,-21.37,33,42.74)
  for(const side of [-1,1]){
    c.save();c.translate(0,side*9.47)
    c.fillStyle=blue;c.fillRect(-14,-7.5,28,15)
    c.strokeStyle=ink;c.lineWidth=.219
    c.strokeRect(-14,-7.5,28,15);circle(c,0,0,1.8)
    c.beginPath();c.moveTo(0,-7.5);c.lineTo(0,7.5);c.stroke()
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      c.fillStyle=rubber;c.fillRect(-14,-2.45,5.8,4.9);c.strokeRect(-14,-2.45,5.8,4.9)
      circle(c,-8.2,0,1.8);circle(c,-12.4,0,6.75,-Math.PI/2,Math.PI/2)
      c.restore()
    }
    c.restore()
  }
  c.restore()
  occ.save();occ.translate(...bankPoint(-141,-236));occ.rotate(yaw+.018)
  occ.fillStyle='#fff';occ.fillRect(-119,-92,228,180);occ.restore()
  // Walk from the entrance to the stands and between the two grounds.
  c.save();c.translate(...bankPoint(-179.79,-157.25));c.rotate(yaw+.018)
  c.fillStyle='#159734';c.fillRect(-2.9,-111.4,5.8,130.2);c.fillRect(-3.07,-2,51,4)
  c.restore()
  occ.save();occ.translate(...bankPoint(-179.79,-157.25));occ.rotate(yaw+.018)
  occ.fillStyle='#fff';occ.fillRect(-4.31,-1.09,8.62,21.51);occ.restore()
}
export function stadiumWall(g,w,level){
  const p=w[4]
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z
    const len=Math.hypot(dx,dz),n=Math.max(1,Math.round(len/(level>1?10:4.52))),step=len/n
    for(let j=0;j<n;j++){
      const u=x+dx*(j+.5)/n,v=z+dz*(j+.5)/n,h=ground(u,v),f=g.frame(u,h,v,Math.atan2(dz,dx))
      f.box(0,.925,0,step+.026,3.26,.318,0xe0c99d,STONE)
      if(level>1)continue
      f.box(0,2.615,0,step+.03,.14,.44,trim,STONE)
      f.box(0,-.048,0,step+.026,.835,.415,0x989185,STONE)
      f.box(-step/2,1.043,0,.464,3.42,.543,0xf4e6cb,STONE)
      if(!level)f.box(-step/2,2.785,0,.58,.123,.64,0x918879,METAL)
    }
  }
}
function archway(g,level){
  for(const [u,v,a,w] of gates){
    const [x,z]=bankPoint(u,v),f=g.frame(x,ground(x,z),z,yaw+a),front=w>7
    for(const s of [-1,1]){
      const b=f.frame(s*w*.5,0,0)
      b.box(0,1.773,0,.91,5.34,.91,cream,STONE)
      b.box(0,4.45,0,1.22,.194,1.22,trim,STONE)
      b.box(0,.21,0,1.014,1.26,1.014,slate,STONE)
      if(front){
        b.box(s*.94,1.89,0,.23,3.9,1,trim,STONE)
        b.sphere(0,4.844,0,.29,.29,.29,trim,LIGHT,8,5)
      }
    }
    if(!front)continue
    f.box(0,4.288,0,w+.52,1.096,.65,0x254c63,METAL)
    f.box(0,4.904,0,w+1.5,.23,1.11,trim,STONE)
    if(level<2)letters(f,0,3.961,.34,'ПРИКАМЬЕ',.651,6.08,trim,.044)
  }
}
function goals(f,len,w,level){
  for(const s of [-1,1]){
    const p=f.frame(0,0,s*len/2,s===1?0:Math.PI)
    for(const i of [-1,1]){
      p.cylinder(i*3.66,-.12,0,.067,2.62,trim,METAL,6)
      p.beam([i*3.66,2.42,0],[i*3.66,.035,1.97],.047,trim,METAL)
      if(!level)p.cylinder(i*w/2,-.14,0,.021,1.49,red,METAL,5)
    }
    p.box(0,2.448,0,7.46,.137,.13,trim,METAL)
    if(!level){
      for(let j=-13;j<=13;j++)p.beam([j*.264,2.43,0],[j*.264,.03,1.97],.011,trim,METAL,3)
      for(let j=1;j<=10;j++)p.box(0,2.43-j*.233,j*.191,7.34,.021,.018,trim,METAL)
    }
  }
}
function stands(f,level){
  const stand=f.frame(-51.2,0,0,-Math.PI/2)
  for(const i of [-1,0,1]){
    const b=stand.frame(20*i,0,0)
    for(let j=0;j<6;j++){
      const z=2.5-j*.94,y=.36+j*.404
      b.box(0,y*.5-1.51,z,19.9,y+3.02,.945,0xaaa9a0,STONE)
      b.box(-.123,y+.26,z,18.1,.154,.47,(i+j)%3===0?trim:0x346b92,METAL)
      if(!level){
        b.box(-.123,y+.422,z-.235,18.1,.4,.076,(i+j)%3===0?trim:0x285583,METAL)
        each(10,17.67,x=>b.box(x,y+.14,z,.092,.277,.39,steel,METAL))
      }
    }
    if(level<2){
      b.box(0,3.4,-2.9,20,.06,.066,steel,METAL)
      each(10,19.84,x=>b.box(x,2.79,-2.9,.061,1.26,.064,steel,METAL))
    }
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    const mast=f.frame(s*46,0,t*62,Math.atan2(s,-t))
    mast.cylinder(0,-3,0,.34,21,steel,METAL,7,.19)
    mast.box(0,17.77,0,4.36,1.83,.326,steel,METAL)
    if(level<2)each(5,3.41,x=>{
      for(const y of [17.33,18.2])mast.box(x,y,.21,.689,.633,.13,0xeaeae2,LIGHT)
    })
  }
}
export function stadium(g,level){
  archway(g,level)
  for(const [x,z,a,y,len,w] of pitches){
    const f=g.frame(x,y,z,yaw+a)
    if(len===104)stands(f,level)
    if(level<2)goals(f,len,w,level)
  }
  if(level>1)return
  const [x,z,a,y]=basket
  const f=g.frame(x,y,z,yaw+a)
  for(const s of [-1,1])for(const t of [-1,1]){
    const p=f.frame(s*13,0,9.47*t,-s*Math.PI/2)
    p.cylinder(0,-.28,-1.5,.112,3.88,steel,METAL,7)
    p.beam([0,2.48,-1.5],[0,3.54,0],.093,steel,METAL)
    p.box(0,3.414,0,1.81,1.084,.103,trim,METAL)
    p.face(0,3.315,.065,.655,.514,red)
    p.face(0,3.315,.076,.551,.418,trim)
    p.lathe(0,3.03,.319,[[0,.239],[.057,.239]],0xe55527,METAL,12)
  }
}

// The long sports centre is two joined volumes. Their shared axis is
// rotated slightly relative to the stadium wall.
export function sportsCentre(g,b,d,level){
  const f=g.frame(-16579.4,hallFloor,126.2,hallYaw)
  const h=f.frame(-23,0,0),metal=0x9eabae,roof=0x7b8891
  h.box(0,3.667,0,59.55,12.83,36.91,metal,METAL)
  h.box(0,-.87,0,59.8,3.48,37.14,slate,STONE)
  // Shallow segmental roof. Close the ends and add cover strips at seams.
  const arc=z=>10.08+3.44*(1-(z/18.68)**2)
  for(let i=0;i<10;i++){
    const a=37.36*(i/10-.5),b=a+3.736
    const A=[-29.99,arc(a),a],B=[29.99,arc(a),a],C=[29.99,arc(b),b],D=[-29.99,arc(b),b]
    h.quad(D,C,B,A,roof,ROOF)
    h.tri([29.99,10.01,0],C,B,metal,METAL)
    h.tri([-29.99,10.01,0],A,D,metal,METAL)
    if(level<2)h.box(0,arc(a),a,60.03,.104,.115,metal,METAL)
  }
  h.box(0,13.59,0,52.13,1.076,5.75,metal,METAL)
  h.box(0,14.16,0,52.59,.26,6.21,roof,METAL)
  for(const s of [0,Math.PI]){
    const face=h.frame(0,0,0,s)
    face.face(0,13.747,2.895,50.69,.567,0x435465,GLASS)
    each(6,48.9,x=>{
      const q=face.frame(x,0,18.53)
      q.box(0,5.24,0,7.8,7.47,.22,0x819197,METAL)
      if(level===2)q.face(0,6.7,.14,6.84,3.7,0x3e505b,GLASS)
      else{
        glazing(q,0,4.83,.135,6.84,3.7,6,2,0xbfc9cc)
        q.quad([-3.98,9.11,0],[-3.98,8.86,1.141],[3.98,8.86,1.141],[3.98,9.11,0],metal,METAL)
        q.box(0,8.765,1.1,7.96,.19,.107,trim,METAL)
        for(const i of [-1,1])q.beam([3.87*i,4,.14],[3.87*i,8.83,1.116],.133,metal,METAL,4)
      }
    })
    if(!level)each(46,58.04,x=>face.box(x,5.477,18.472,.085,9.161,.105,0xb4bdbd,METAL))
  }
  // Masonry pavilion, recessed yellow walls and white portico on the field side.
  const p=f.frame(29.8,0,0)
  p.box(0,2.72,0,45.84,10.51,36.83,0xf0dfa9,STONE)
  p.box(0,-.94,0,46.16,3.13,37.14,0x898580,STONE)
  cornice(p,45.83,36.8,8)
  hipped(p,46.74,37.75,8.202,3.81,red)
  for(const angle of [0,Math.PI,-Math.PI/2]){
    const side=p.frame(0,0,0,angle),end=angle===-Math.PI/2
    const face=side.frame(0,0,end?22.96:18.46),w=end?36.8:45.9
    face.box(0,4.25,0,w,.208,.37,trim,STONE)
    each(end?10:13,w-4.34,(x,i)=>{
      if(!angle&&Math.abs(x)<4){
        if(i===6)entrance(face,0,.21,.117,4.5)
      }else windowBay(face,x,2.36,1.78,2.153,level,3)
      windowBay(face,x,5.989,1.78,2.341,level,3)
    })
    for(const s of [-1,1])face.box(s*(w/2-.49),4.113,0,.87,7.64,.44,trim,STONE)
  }
  const entry=p.frame(0,0,18.55)
  for(let i=0;i<9;i++)entry.box(0,-.6795-.16*i,1.36+i*.162,11.29+i*.35,1.819,3.92+.324*i,0xb8b2a9,STONE)
  each(4,9.62,x=>column(entry,x,.23,2.53,.356,6.87))
  entry.box(0,7.478,1.31,11.1,.852,3.724,trim,STONE)
  entry.box(0,8.022,1.35,11.53,.245,4.027,red,ROOF)
  if(level<2)letters(entry,0,7.174,3.195,'ПРИКАМЬЕ',.582,8.64,0x734332)
}
