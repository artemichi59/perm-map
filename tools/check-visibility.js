import {strict as assert} from 'node:assert'
import * as THREE from 'three'
import {mesh} from '../src/render'
import {partition,ranges} from '../src/spatial'
import {Visibility,volume} from '../src/visibility'
import {Resolution} from '../src/resolution'
import {MeshBuilder} from '../src/mesh'
import {plantGeometry} from '../src/forest'

function dense(){
  const g=new MeshBuilder()
  for(let j=0;j<44;j++)for(let i=0;i<44;i++)
    g.box(12*i,4,12*j,4,8+(i%8)*3,4,0xe9a973)
  g.box(465,16,133,604,1.2,9.74,0xffffff,0,-.21)
  const data=g.data(),before=data.i.slice()
  data.tree=partition(data,0,0)
  const key=(a,j)=>a[j]+','+a[j+1]+','+a[j+2]
  const all=new Set()
  for(let j=0;j<before.length;j+=3)all.add(key(before,j))
  for(let j=0;j<data.i.length;j+=3)assert(all.delete(key(data.i,j)))
  assert.equal(all.size,0)
  return data
}
const {tree,v,i}=dense()
const cam=new THREE.PerspectiveCamera(57,1.91,.17,7400)
const f=new THREE.Frustum(),m=new THREE.Matrix4()
const bb=new THREE.Box3(),p=new THREE.Vector3()
let tested=0,kept=0
for(let a=0;a<14;a++){
  cam.position.set(232,11+a*3,265)
  cam.rotation.set(-a*.103,a*.9,.018,'YXZ')
  cam.aspect=a%2?.45:1.92;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const planes=volume(cam,f,m),parts=[]
  ranges(planes,tree,parts)
  const seen=new Uint8Array(i.length/3)
  for(const {start,count} of parts){
    seen.fill(1,start/3,(start+count)/3)
    kept+=count/3
  }
  for(let j=0;j<i.length;j+=3){
    tested++
    if(seen[j/3])continue
    bb.makeEmpty()
    for(let n=j;n<j+3;n++)bb.expandByPoint(p.fromArray(v,i[n]*10))
    assert(!f.intersectsBox(bb),'Missing a visible triangle at angle '+a)
  }
}
assert(kept<tested*.71)
const g=new MeshBuilder()
plantGeometry(g,35,10,17,4,23,12,0x558044,.4,2)
const b=partition(g.data(),0,0,true)
assert(b[0]<=29&&b[3]>=41&&b[4]>=33&&b[2]<=11&&b[5]>=23)

const scene=new THREE.Scene(),index=new Visibility(scene,mesh),mat=new THREE.MeshBasicMaterial()
const tiles=[]
for(let u=-4;u<0;u++){
  const g=new MeshBuilder()
  g.box(512*u+256,3,-890,47,6,40,0xffffff)
  const d=g.data()
  d.tree=partition(d,512*u,-1024)
  const o=mesh(d,mat,false)
  tiles.push(index.add(u,-2,[o],3))
}
const overhead=new THREE.OrthographicCamera(-1150,1150,1150,-1150,1,640)
overhead.position.set(-1024,200,-890);overhead.up.set(0,0,-1)
overhead.lookAt(-1024,0,-890);overhead.updateMatrixWorld()
index.select(overhead)
assert.equal([...index.pickable()].length,4)
index.compact();index.select(overhead)
const merged=[...index.pickable()]
assert.equal(merged.length,1)
assert.equal(merged[0].geometry.index.count,144)
assert.equal(merged[0].geometry.groups[0].count,144)
index.remove(tiles.pop());index.select(overhead)
assert.equal([...index.pickable()].length,3)
while(tiles.length)index.remove(tiles.pop())
assert.equal(scene.children.length+index.blocks.size+index.pending.size,0)

const res=new Resolution()
const dpr=adaptive=>res.ratio(844,390,3,2,true,adaptive)
const max=dpr(true)
for(let j=0;j<42;j++)res.sample(58)
assert(dpr(true)<max&&dpr(true)>.96)
const low=dpr(true)
res.sample(3000)
for(let j=0;j<130;j++)res.sample(16)
assert.equal(dpr(true),low)
for(let j=0;j<500;j++)res.sample(16)
assert.equal(dpr(true),max)
assert.equal(dpr(false),1.55*1.35)
console.log('Visibility:',tested,'triangle checks,',Math.round(100-100*kept/tested)+'% culled, no omissions. Horizon packing, plant bounds and adaptive resolution passed.')
