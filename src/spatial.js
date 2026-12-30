// The worker orders a tile's index buffer in Morton order. Internal nodes
// therefore cover one contiguous draw range, even when an entire quadrant
// contains thousands of unrelated buildings, posts and trees. Vertices stay
// shared. Bounds come from the actual triangles, never the nominal tile:
// roofs, long rail spans and bridges can overhang more than one tile.
const stride=9 // min.xyz, max.xyz, first index, count, end of subtree
function empty(){
  return [Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
}
export function include(a,b,i=0,j=0){
  for(let d=0;d<3;d++){
    a[i+d]=Math.min(a[i+d],b[j+d])
    a[i+d+3]=Math.max(a[i+d+3],b[j+d+3])
  }
}
function bounds(a,off,v,indices,start,end,plants){
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
  for(let k=start;k<end;k++){
    const i=indices[k]*10,u=v[i],h=v[i+1],w=v[i+2]
    // Distant foliage is a camera-facing card anchored at its foot.
    const card=plants&&v[i+9]>=32&&v[i+9]<42
    const r=card?.5*v[i+3]:0
    x=Math.min(x,u-r);y=Math.min(y,h);z=Math.min(z,w-r)
    X=Math.max(X,u+r);Y=Math.max(Y,card?h+v[i+4]:h);Z=Math.max(Z,w+r)
  }
  // Wind, spray and other animated vertices move within this margin.
  a[off]=x-.55;a[off+1]=y-.88;a[off+2]=z-.55
  a[off+3]=X+.55;a[off+4]=Y+.88;a[off+5]=Z+.55
}
const spread=i=>(i&1)|((i&2)<<1)|((i&4)<<2)|((i&8)<<3)
export function partition(data,x,z,plants=false){
  const v=data.v,idx=data.i,n=idx.length
  const threshold=16500 // leave small meshes whole
  if(n<=threshold){
    const tree=new Float32Array(stride)
    bounds(tree,0,v,idx,0,n,plants)
    tree[7]=n;tree[8]=stride
    return tree
  }
  const depth=n<63000?2:n<222000?3:4
  const side=1<<depth,len=side*side,f=side/(3*512)
  const codes=new Uint8Array(n/3),ends=new Uint32Array(len+1)
  for(let i=0,j=0;i<n;i+=3,j++){
    const a=idx[i]*10,b=idx[i+1]*10,c=idx[i+2]*10
    const u=Math.max(0,Math.min(side-1,Math.floor((v[a]+v[b]+v[c]-3*x)*f)))
    const w=Math.max(0,Math.min(side-1,Math.floor((v[a+2]+v[b+2]+v[c+2]-3*z)*f)))
    const code=spread(u)|(spread(w)<<1)
    codes[j]=code;ends[code+1]+=3
  }
  for(let j=1;j<=len;j++)ends[j]+=ends[j-1]
  const ptr=ends.slice(),sorted=data.i=new idx.constructor(n)
  for(let i=0,j=0;i<n;i+=3,j++){
    const k=codes[j],p=ptr[k]
    sorted[p]=idx[i];sorted[p+1]=idx[i+1];sorted[p+2]=idx[i+2]
    ptr[k]+=3
  }
  const nodes=[]
  function build(first,count){
    const start=ends[first],end=ends[first+count],i=nodes.length
    if(end===start)return
    nodes.push(...empty(),start,end-start,0)
    if(count===1||end-start<=threshold)bounds(nodes,i,v,sorted,start,end,plants)
    else for(let j=first;j<first+count;j+=count/4){
      const k=nodes.length
      build(j,count/4)
      if(nodes.length>k)include(nodes,nodes,i,k)
    }
    nodes[i+8]=nodes.length
  }
  build(0,len)
  return Float32Array.from(nodes)
}

// Negative is outside, zero inside, positive identifies the planes that
// still need testing below this node. Planes use world-space normals.
export function classify(p,b,i=0,mask=63){
  for(let k=0;k<6;k++){
    const bit=1<<k
    if(!(mask&bit))continue
    const {normal:{x,y,z},constant}=p[k]
    if(x*b[x<0?i:i+3]+y*b[y<0?i+1:i+4]+z*b[z<0?i+2:i+5]+constant<0)return -1
    if(x*b[x<0?i+3:i]+y*b[y<0?i+4:i+1]+z*b[z<0?i+5:i+2]+constant>=0)mask^=bit
  }
  return mask
}
export function ranges(planes,tree,groups,mask=63){
  let n=0
  function visit(i,mask){
    const next=classify(planes,tree,i,mask)
    if(next<0)return
    const end=tree[i+8]
    if(next&&end>i+stride){
      for(let j=i+stride;j<end;j=tree[j+8])visit(j,next)
      return
    }
    const start=tree[i+6],count=tree[i+7],last=groups[n-1]
    // Submitting a few extra primitives can cost less than another GL call.
    if(last&&start-last.start-last.count<=900)last.count=start+count-last.start
    else{
      const group=groups[n]??={materialIndex:0}
      group.start=start;group.count=count;n++
    }
  }
  visit(0,mask)
  groups.length=n
  return n>0
}
