import * as T from 'three'
import {MOVING} from './shadow-grid'
import {geometry} from './render'
const identity=new T.Matrix4()
export class Batches{
  constructor(view){
    this.view=view
    this.entries=new Map()
  }
  init(key,data,cap,casts=true,reflects=false,material=this.view.solid){
    const g=geometry(data)
    const m=new T.InstancedMesh(g,material,cap)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0
    const colors=new T.InstancedBufferAttribute(new Float32Array(cap*3),3)
    colors.setUsage(T.DynamicDrawUsage);m.instanceColor=colors
    if(casts)m.layers.enable(MOVING)
    if(reflects)m.layers.enable(2)
    m.frustumCulled=false;m.visible=false
    this.view.scene.add(m)
    this.entries.set(key,m)
    return m
  }
  begin(){for(const m of this.entries.values())m.count=0}
  end(){
    for(const m of this.entries.values()){
      m.visible=m.count>0
      if(!m.visible)continue
      for(const attr of [m.instanceMatrix,m.instanceColor]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,m.count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  }
  // Matrix row 4 is available for per-agent animation, signal phase and variation.
  add(m,x,y,z,a,col=0xffffff,slope=0,bank=0,scale=1,opt1=0,opt2=0,opt3=0){
    const j=m.count
    if(j>=m.instanceMatrix.count)return false
    m.count++
    const c=Math.cos(a),s=Math.sin(a),u=Math.cos(slope),v=Math.sin(slope),l=Math.cos(bank),g=Math.sin(bank)
    const d=m.instanceMatrix.array,i=j*16
    d[i]=c*u*scale;d[i+1]=v*scale;d[i+2]=s*u*scale;d[i+3]=opt1
    d[i+4]=(-c*v*l-s*g)*scale;d[i+5]=u*l*scale;d[i+6]=(-s*v*l+c*g)*scale;d[i+7]=opt2
    d[i+8]=(c*v*g-s*l)*scale;d[i+9]=-u*g*scale;d[i+10]=(s*v*g+c*l)*scale;d[i+11]=opt3
    d[i+12]=x;d[i+13]=y;d[i+14]=z;d[i+15]=1
    const rgb=m.instanceColor.array
    rgb[j*3]=(col>>16)/255;rgb[j*3+1]=(col>>8&255)/255;rgb[j*3+2]=(col&255)/255
    return true
  }
}
