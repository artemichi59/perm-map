import {strict as assert} from 'node:assert'
import * as T from 'three'
import {View,climates,mesh} from '../src/render'
import {Batches} from '../src/batches'
import {MOVING,STATIC,shadowPass} from '../src/shadow-grid'

// Exercise real map scheduling and camera projection without a browser GL
// context. Image-space motion is checked separately by tools/album.js.
const uniforms={}
for(const k of ['smNear','smFar','smMoving','lightNear','lightFar','lightMoving','nearMap','farMap','movingMap','texel']){
  uniforms[k]={value:new T.Vector4()}
}
uniforms.sun={value:new T.Vector3()}
const counts=[0,0,0]
const v=Object.assign(Object.create(View.prototype),{
  camera:new T.PerspectiveCamera(),time:0,scene:new T.Scene(),u:uniforms,depth:{},
  shadowCenter:new T.Vector3(),shadowDirection:new T.Vector3(),
  shadows:[shadowPass(1280),shadowPass(1792),shadowPass(768,MOVING)],
  visibility:{select(c){assert.ok(c.layers.isEnabled(STATIC))}},
  renderer:{
    setRenderTarget(){},
    render(s,c){counts[v.shadows.findIndex(p=>p.c===c)]++;assert.equal(s.overrideMaterial,v.depth)}
  }
})
const triangle={v:new Float32Array(30),i:new Uint16Array([0,1,2])}
const building=mesh(triangle,new T.MeshBasicMaterial())
const car=new Batches(v).init('car',triangle,1,true,true,building.material)
const [detail,city,moving]=v.shadows
for(const p of v.shadows){
  assert.equal(car.layers.test(p.c.layers),p===moving)
  assert.equal(building.layers.test(p.c.layers),p!==moving)
  assert.ok(car.layers.isEnabled(0)&&car.layers.isEnabled(2))
}
function projected(pass,point){
  return point.clone().applyMatrix4(pass.m).multiplyScalar(.5*pass.t.width)
}
const X=19361.19,Z=-14257.177
for(const {angle,height} of Object.values(climates)){
  const a=angle*Math.PI/180,e=height*Math.PI/180
  uniforms.sun.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))
  for(const pass of v.shadows)pass.last=-1
  const base=counts.slice()
  const point=new T.Vector3(X,70,Z)
  let first
  for(let i=0;i<160;i++){
    const alt=15+7*Math.sin(i*.5)
    v.camera.position.set(X+i*1.37,65+alt,Z-i*.9)
    v.camera.rotation.set(-.27,-.61+.15*Math.sin(i*.025),0)
    v.time+=1/30
    v.updateShadow(alt)
    assert.equal(moving.last,v.time)
    assert.equal(v.scene.overrideMaterial,null)
    const curr=v.shadows.map(p=>projected(p,point))
    if(!i)first=curr.map(q=>q.clone())
    for(let j=0;j<3;j++){
      const delta=curr[j].sub(first[j])
      for(const n of [delta.x,delta.y])assert.ok(Math.abs(n-Math.round(n))<1e-6)
      const m=[uniforms.nearMap,uniforms.farMap,uniforms.movingMap][j].value
      assert.ok(Math.abs(m.x)<.068&&Math.abs(m.y)<.068&&m.z>0&&m.w===1)
    }
  }
  assert.equal(counts[2]-base[2],160)
  assert.ok(counts[0]-base[0]<25&&counts[1]-base[1]<6)
}
v.camera.position.y=80
v.time+=1/30;v.updateShadow(15)
const before=counts.slice()
v.invalidateShadows([0,0,0,512,120,512])
v.time+=5;v.updateShadow(15)
assert.deepEqual(counts.slice(0,2),before.slice(0,2))
const {x,y,z}=v.shadowCenter
v.invalidateShadows([x-5,y-5,z-5,x+5,y+5,z+5])
v.updateShadow(15)
assert.equal(counts[0],before[0]+1)
assert.equal(counts[1],before[1]+1)
for(const alt of [229,230,231,510,1800,500,230,229,100]){
  v.camera.position.y=65+alt
  v.time+=1/30;v.updateShadow(alt)
  if(alt>=222&&alt<=238){
    const hidden=alt<230?uniforms.nearMap:uniforms.farMap
    assert.equal(hidden.value.w,0)
  }
  assert.equal(moving.last===v.time,alt<254)
  assert.equal(uniforms.movingMap.value.w===0,alt>=254)
  assert.equal(city.radius,852)
}
for(const pass of v.shadows)pass.t.dispose()
console.log('Shadow grid alignment, isolated moving casters, tile invalidation and flight transitions passed')
