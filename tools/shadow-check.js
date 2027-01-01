// Hold the observer, animation clock and actor geometry still while replaying
// shadow camera movement. Count RGB jumps in identical pixels and measure
// the age of the shadow texture actually used for cars on each display frame.
export function shadowCheck(view,t,alt){
  const {renderer:r,camera:c}=view,gl=r.getContext()
  const w=r.domElement.width,h=r.domElement.height,home=c.position.clone()
  const a=new Uint8Array(w*h*4),b=a.slice()
  const original=view.updateShadow
  let sample=0,stale=0,age=0,delta=0,large=0,worst=0,refreshes=0
  const N=22
  const fixedTime=view.time
  view.updateShadow=function(){
    try{
      const prev=this.shadows[0].last
      this.time=t+sample/30
      c.position.x+=sample*1.73;c.position.z-=sample*.684
      original.call(this,alt)
      if(prev!==this.shadows[0].last)refreshes++
      const lag=this.time-(this.shadows[2]||this.shadows[0]).last
      if(lag>1e-4)stale++
      age=Math.max(lag,age)
    }finally{
      c.position.copy(home)
      c.updateMatrixWorld()
      this.time=fixedTime
    }
  }
  try{
    for(;sample<=N;sample++){
      view.render(fixedTime,alt,null)
      const now=sample%2?a:b,before=sample%2?b:a
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,now)
      if(!sample)continue
      let changes=0
      for(let i=0;i<now.length;i+=4){
        const diff=Math.abs(now[i+1]-before[i+1])
        delta+=diff
        if(diff>9)changes++
      }
      large+=changes;worst=Math.max(worst,changes)
    }
    const pct=n=>(100*n/w/h).toFixed(3)+'%'
    return ['frames '+N,'near renders '+refreshes,'old '+stale+' max '+Math.round(age*1000)+'ms',
      'mean '+(delta/w/h/N).toFixed(4),'jumps '+pct(large/N),'peak '+pct(worst)].join(' · ')
  }finally{
    view.updateShadow=original
    view.shadows.forEach(s=>s.last=-1000)
  }
}
