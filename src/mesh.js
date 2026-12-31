import {TAU, clamp} from './geo'
import earcut from 'three/src/extras/lib/earcut.js'

// Material codes. One interleaved geometry per cell keeps draw calls independent of house count.
export const PLAIN=0, STONE=1, METAL=2, GLASS=3, WINDOW=4, LIGHT=5, WOOD=6, ROOF=7,
  ASPHALT=8, WHITE=9, GOLD=10, BARK=11, RED=12, GREEN=13, BRICK=14, ICE=15,
  WALL=16, LEAF=32, GRAPHIC=48, SPARKLE=49, GRASS=50, NOISE=51, BALLAST=75, BANK=76, DECK=86, WALKWAY=342, STRIPE=598
export function tint(c,f){
  return Math.min(255,Math.round((c>>16)*f))*65536+Math.min(255,Math.round((c>>8&255)*f))*256+Math.min(255,Math.round((c&255)*f))
}
export function colorMix(a,b,t){
  return ((a>>16)*(1-t)+(b>>16)*t<<16)+(((a>>8&255)*(1-t)+(b>>8&255)*t)<<8)+(((a&255)*(1-t)+(b&255)*t)|0)
}
export const UP=[0,1,0]
export function norm(a,b,c) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
  const i=y*w-z*v,j=z*u-x*w,k=x*v-y*u,l=Math.hypot(i,j,k)||1
  return [i/l,j/l,k/l]
}
export class MeshBuilder{
  constructor(cap=512){
    this.a=new Float32Array(cap*10)
    this.i=new Uint32Array(cap*2)
    this.n=0;this.count=0
  }
  reserve(v,i){
    if(this.n+v>this.a.length/10){
      const b=new Float32Array(Math.max(this.a.length*2,(this.n+v+32)*10))
      b.set(this.a);this.a=b
    }
    if(this.count+i>this.i.length){
      const b=new Uint32Array(Math.max(this.i.length*2,this.count+i+64))
      b.set(this.i);this.i=b
    }
  }
  vertex(x,y,z,nx,ny,nz,u,v,c,m){
    const i=this.n++*10,a=this.a
    a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=nx;a[i+4]=ny;a[i+5]=nz
    a[i+6]=u;a[i+7]=v;a[i+8]=c;a[i+9]=m
  }
  pt(p,n,u,v,c,m){this.vertex(p[0],p[1],p[2],n[0],n[1],n[2],u,v,c,m)}
  indices(j){
    const i=this.i,k=this.count
    i[k]=j;i[k+1]=j+1;i[k+2]=j+2;i[k+3]=j;i[k+4]=j+2;i[k+5]=j+3;this.count+=6
  }
  quad(p,q,r,s,c,m=0,n=norm(p,q,r),uv=null){
    this.reserve(4,6);this.indices(this.n)
    const u0=uv?uv[0]:0,v0=uv?uv[1]:0,u1=uv?uv[2]:1,v1=uv?uv[3]:1
    this.pt(p,n,u0,v0,c,m);this.pt(q,n,u1,v0,c,m)
    this.pt(r,n,u1,v1,c,m);this.pt(s,n,u0,v1,c,m)
  }
  tri(p,q,r,c,m=0,n=norm(p,q,r)){
    this.reserve(3,3)
    this.i[this.count++]=this.n;this.i[this.count++]=this.n+1;this.i[this.count++]=this.n+2
    this.pt(p,n,0,0,c,m);this.pt(q,n,1,0,c,m);this.pt(r,n,.5,1,c,m)
  }
  polygon(p,holes,y,c,m=0){
    if(p.length<6)return
    let a=p,h=[]
    if(holes&&holes.length){
      a=p.slice()
      for(const hole of holes){h.push(a.length/2);a.push(...hole)}
    }
    const idx=earcut(a,h,2),base=this.n
    this.reserve(a.length/2,idx.length)
    for(let i=0;i<a.length;i+=2){
      const x=a[i],z=a[i+1]
      this.vertex(x,typeof y==='function'?y(x,z):y,z,0,1,0,x,z,c,m)
    }
    for(const i of idx)this.i[this.count++]=i+base
  }
  // Coordinates of boxes use the centre. The local front is +Z.
  box(x,y,z,w,h,d,c,m=0,yaw=0,bottom=true){
    const C=Math.cos(yaw),S=Math.sin(yaw),a=C*w*.5,b=S*w*.5,e=-S*d*.5,f=C*d*.5
    const x0=x-a-e,z0=z-b-f,x1=x+a-e,z1=z+b-f,x2=x+a+e,z2=z+b+f,x3=x-a+e,z3=z-b+f
    const lo=y-h*.5,hi=y+h*.5
    const q=(x0,z0,x1,z1,u,nx,nz)=>{
      this.indices(this.n)
      this.vertex(x0,lo,z0,nx,0,nz,0,0,c,m)
      this.vertex(x1,lo,z1,nx,0,nz,u,0,c,m)
      this.vertex(x1,hi,z1,nx,0,nz,u,h,c,m)
      this.vertex(x0,hi,z0,nx,0,nz,0,h,c,m)
    }
    this.reserve(24,36)
    q(x3,z3,x2,z2,w,-S,C);q(x2,z2,x1,z1,d,C,S)
    q(x1,z1,x0,z0,w,S,-C);q(x0,z0,x3,z3,d,-C,-S)
    this.indices(this.n)
    this.vertex(x3,hi,z3,0,1,0,0,0,c,m);this.vertex(x2,hi,z2,0,1,0,w,0,c,m)
    this.vertex(x1,hi,z1,0,1,0,w,d,c,m);this.vertex(x0,hi,z0,0,1,0,0,d,c,m)
    if(bottom){
      this.indices(this.n)
      this.vertex(x0,lo,z0,0,-1,0,0,0,c,m);this.vertex(x1,lo,z1,0,-1,0,w,0,c,m)
      this.vertex(x2,lo,z2,0,-1,0,w,d,c,m);this.vertex(x3,lo,z3,0,-1,0,0,d,c,m)
    }
  }
  cylinder(x,y,z,r,h,c,m=0,segments=10,top=r,cap=true){
    this.lathe(x,y,z,cap?[[0,r],[h,top],[h,0]]:[[0,r],[h,top]],c,m,segments)
  }
  lathe(x,y,z,profile,c,m=0,segments=14,ratio=1,frame=null){
    // Rotate ellipses in their parent's axes. The inverse scale belongs on
    // the surface normal, otherwise the highlight follows the long axis.
    const data=[],C=frame?frame.C:1,S=frame?frame.S:0
    for(let i=0;i<=segments;i++){
      const a=Math.cos(i*TAU/segments),b=Math.sin(i*TAU/segments)
      if(ratio===1)data.push([a,b])
      else data.push([a*C-b*ratio*S,a*S+b*ratio*C,a*C-b/ratio*S,a*S+b/ratio*C])
    }
    this.reserve((segments+1)*2*profile.length,segments*6*profile.length)
    for(let j=1;j<profile.length;j++){
      const [v0,r0]=profile[j-1], [v1,r1]=profile[j],ny=r0-r1,ns=v1-v0,l=Math.hypot(ny,ns)||1
      for(let i=0;i<=segments;i++){
        const [a,b,nx=a,nz=b]=data[i],k=this.n
        const len=ratio===1?l:Math.hypot(nx*ns,ny,nz*ns)||1
        this.vertex(x+a*r0,y+v0,z+b*r0,nx*ns/len,ny/len,nz*ns/len,i/segments,0,c,m)
        this.vertex(x+a*r1,y+v1,z+b*r1,nx*ns/len,ny/len,nz*ns/len,i/segments,1,c,m)
        if(i<segments){
          const ind=this.i
          ind[this.count++]=k;ind[this.count++]=k+1;ind[this.count++]=k+3
          ind[this.count++]=k;ind[this.count++]=k+3;ind[this.count++]=k+2
        }
      }
    }
  }
  sphere(x,y,z,rx,ry,rz,c,m=0,n=9,k=6,frame=null){
    const p=[]
    for(let j=0;j<=k;j++){
      const a=Math.PI*j/k
      p.push([-ry*Math.cos(a),rx*Math.sin(a)])
    }
    this.lathe(x,y,z,p,c,m,n,rz/rx,frame)
  }
  beam(p,q,r,c,m=0,n=5,r2=r) {
    const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1
    const x=dx/l,y=dy/l,z=dz/l,d=Math.hypot(x,z),a=d>1e-6?z/d:1,b=d>1e-6?-x/d:0
    this.reserve(2*(n+1),6*n)
    for(let j=0;j<=n;j++){
      const C=Math.cos(j*TAU/n),S=Math.sin(j*TAU/n),nx=a*C+y*b*S,ny=(z*a-x*b)*S,nz=b*C-y*a*S,k=this.n
      this.vertex(p[0]+r*nx,p[1]+r*ny,p[2]+r*nz,nx,ny,nz,j/n,0,c,m)
      this.vertex(q[0]+r2*nx,q[1]+r2*ny,q[2]+r2*nz,nx,ny,nz,j/n,l,c,m)
      if(j<n){
        const ind=this.i
        ind[this.count++]=k;ind[this.count++]=k+1;ind[this.count++]=k+3
        ind[this.count++]=k;ind[this.count++]=k+3;ind[this.count++]=k+2
      }
    }
  }
  frame(x,y,z,yaw=0){return new Frame(this,x,y,z,yaw)}
  data(){
    return this.n?{v:this.a.slice(0,this.n*10),i:this.n<65535?Uint16Array.from(this.i.subarray(0,this.count)):this.i.slice(0,this.count)}:null
  }
}

export class Frame{
  constructor(mesh,x,y,z,a=0){
    this.g=mesh;this.x=x;this.y=y;this.z=z;this.a=a;this.C=Math.cos(a);this.S=Math.sin(a)
  }
  point(x,y,z){return [this.x+this.C*x-this.S*z,this.y+y,this.z+this.S*x+this.C*z]}
  frame(x,y,z,a=0){return this.g.frame(...this.point(x,y,z),this.a+a)}
  box(x,y,z,w,h,d,c,m=0,angle=0,bottom=true){this.g.box(...this.point(x,y,z),w,h,d,c,m,this.a+angle,bottom)}
  face(x,y,z,w,h,c,m=0,uv=null){
    this.g.quad(this.point(x-w/2,y-h/2,z),this.point(x+w/2,y-h/2,z),this.point(x+w/2,y+h/2,z),this.point(x-w/2,y+h/2,z),c,m,[-this.S,0,this.C],uv)
  }
  plane(x,y,z,w,d,c,m=0,uv=null){
    this.g.quad(this.point(x-w/2,y,z+d/2),this.point(x+w/2,y,z+d/2),this.point(x+w/2,y,z-d/2),this.point(x-w/2,y,z-d/2),c,m,UP,uv)
  }
  cylinder(x,y,z,...args){this.g.cylinder(...this.point(x,y,z),...args)}
  lathe(x,y,z,p,c,m,n,ratio){this.g.lathe(...this.point(x,y,z),p,c,m,n,ratio,this)}
  sphere(x,y,z,rx,ry,rz,c,m,n,k){this.g.sphere(...this.point(x,y,z),rx,ry,rz,c,m,n,k,this)}
  beam(p,q,...args){this.g.beam(this.point(...p),this.point(...q),...args)}
  tri(p,q,r,...args){this.g.tri(this.point(...p),this.point(...q),this.point(...r),...args)}
  quad(p,q,r,s,...args){this.g.quad(this.point(...p),this.point(...q),this.point(...r),this.point(...s),...args)}
}
