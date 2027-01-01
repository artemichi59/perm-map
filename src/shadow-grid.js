import {Frustum,Matrix4,Vector3,OrthographicCamera,DepthTexture,WebGLRenderTarget,
  UnsignedIntType,LessEqualCompare,NearestFilter,LinearFilter} from 'three'
import {classify} from './spatial'

// Layers 1 and 3 must stay disjoint. A vehicle in a cached map leaves a
// second shadow on the road when it moves. Layer 2 is the river reflection.
export const STATIC=1,MOVING=3

export function shadowPass(size,layer=STATIC){
  const t=new WebGLRenderTarget(size,size,{minFilter:NearestFilter,magFilter:NearestFilter,generateMipmaps:false})
  t.depthTexture=new DepthTexture(size,size,UnsignedIntType)
  t.depthTexture.compareFunction=LessEqualCompare
  t.depthTexture.magFilter=t.depthTexture.minFilter=LinearFilter
  const c=new OrthographicCamera()
  c.layers.set(layer)
  return {t,c,layer,m:new Matrix4(),volume:new Frustum(),origin:new Vector3(),last:-1,dirty:false,radius:0}
}

// Only changes in a projector's volume can invalidate a cached depth map.
export function invalidate(pass,bounds){
  if(pass.last>=0&&!pass.dirty&&classify(pass.volume.planes,bounds)>=0)pass.dirty=true
}
export function needsMap(pass,center,radius,time,delay){
  // UV coverage ends at 0.43 from centre. Hold back 0.07 for movement and PCF.
  return pass.last<0||pass.radius!==radius||pass.origin.distanceToSquared(center)>(radius*.12)**2||
    (pass.dirty&&time-pass.last>=delay)
}
export function placeMap(pass,center,sun,radius,far){
  const {t,c,m}=pass
  c.left=c.bottom=-radius;c.top=c.right=radius;c.near=.5;c.far=far
  c.position.copy(center).addScaledVector(sun,far*.5)
  c.lookAt(center)
  c.updateProjectionMatrix();c.updateMatrixWorld()
  // Snap the two light-space axes independently, not world X/Z. When a
  // cache refresh moves the origin, every static vertex shifts by an integer
  // number of texels. This also works for low sun and an oblique street.
  const e=c.matrixWorld.elements
  const pitch=pass.pitch=2*radius/t.width
  for(let i=0;i<12;i+=4){
    const unit=i===8?4:pitch
    const q=e[i]*center.x+e[i+1]*center.y+e[i+2]*center.z
    const d=Math.round(q/unit)*unit-q
    c.position.x+=d*e[i];c.position.y+=d*e[i+1];c.position.z+=d*e[i+2]
  }
  c.updateMatrixWorld()
  m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
  pass.volume.setFromProjectionMatrix(m)
  pass.origin.copy(center);pass.radius=radius;pass.dirty=false
}

// Blend around the current viewpoint even when the texture origin is old.
// X/Y are UV offsets, Z is metres per texel, W is the fade strength.
export function mapParams(v,pass,center,strength){
  const e=pass.m.elements
  const {x,y,z}=center
  v.set((e[0]*x+e[4]*y+e[8]*z+e[12])*.5,(e[1]*x+e[5]*y+e[9]*z+e[13])*.5,pass.pitch,strength)
}
