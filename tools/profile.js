// Reproducible local render workload. Use the same poses, aspect, simulated
// time and warmed scene when comparing branches. Frame time includes a
// single readback at each end, not a synchronous fence between frames.
export async function profile(view,world,mobility,people,glows,player,options,t,frames){
  const r=view.renderer,gl=r.getContext(),pixel=new Uint8Array(4)
  const flush=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
  let cpu=0,draw=0,total=0,count=0
  const tris={},calls={},original=r.render
  const counts={},times={}
  const direct=r.renderBufferDirect
  r.renderBufferDirect=function(cam,s,g,m,obj,group){
    if(cam===view.camera){
      const kind=obj.isInstancedMesh?'actors':m===view.solid?'solid':m===view.vegetation?'plants':'land'
      const n=(group?.count??g.index?.count??g.attributes.position.count)*(obj.isInstancedMesh?obj.count:1)
      counts[kind]=(counts[kind]||0)+n/3
    }
    return direct.call(this,cam,s,g,m,obj,group)
  }
  const hooks=[]
  const timer=(o,k)=>{
    const fn=o[k];times[k]=0
    o[k]=function(...args){
      const a=performance.now()
      try{return fn.apply(o,args)}finally{times[k]+=performance.now()-a}
    }
    hooks.push(()=>o[k]=fn)
  }
  timer(mobility.traffic,'park')
  timer(mobility.traffic,'update')
  timer(people,'walk')
  r.render=function(scene,cam){
    const type=cam===view.camera?'main':cam===view.mirror?'mirror':cam===view.shadows[0].c?'near':cam===view.shadows[2].c?'moving':'far'
    const {triangles:a,calls:b}=r.info.render
    original.call(this,scene,cam)
    tris[type]=(tris[type]||0)+r.info.render.triangles-a
    calls[type]=(calls[type]||0)+r.info.render.calls-b
  }
  const dt=1/30,keys={f:1,l:0,up:0,down:0}
  try{
    const show=()=>view.render(t,player.altitude,world.water)
    show();flush()
    for(const k in tris)tris[k]=calls[k]=0
    for(const k in counts)counts[k]=0
    const start=performance.now()
    for(let i=0;i<frames;i++){
      const a=performance.now()
      t+=dt;player.update(dt,t,keys)
      const {x,z}=player.camera
      glows.begin()
      mobility.update(x,z,t,dt,player,options)
      people.update(x,z,t,dt,player,options)
      glows.end()
      const b=performance.now()
      show()
      draw+=performance.now()-b;cpu+=b-a
      count+=r.info.render.calls
      total+=r.info.render.triangles
    }
    flush()
    const duration=performance.now()-start
    const parts=Object.keys(tris).map(k=>k+' '+Math.round(tris[k]/frames/1000)+'k/'+Math.round(calls[k]/frames)).join(' ')
    return Math.round(duration/frames*10)/10+'ms · sim '+(cpu/frames).toFixed(1)+' · submit '+(draw/frames).toFixed(1)+' · '+Math.round(total/frames/1000)+'k/'+Math.round(count/frames)+' ('+parts+') '+Object.entries(counts).map(([k,v])=>k+' '+Math.round(v/frames/1e3)).join(' ')+' · '+Object.entries(times).map(([k,v])=>k+' '+(v/frames).toFixed(2)).join(' ')
  }finally{r.render=original;r.renderBufferDirect=direct;for(const release of hooks)release()}
}
