// The HUD stays at CSS resolution. Only the WebGL back buffer moves through
// this ladder. A slow scene needs two bad windows to descend, and much more
// sustained headroom to climb. Don't chase isolated worker uploads or tab switches.
const scales=[1,.88,.77,.67,.58]
export class Resolution {
  constructor(){this.reset()}
  reset(){this.step=0;this.resetSamples()}
  resetSamples(){this.ms=this.frames=this.slow=this.fast=0}
  sample(delta){
    if(delta<=0||delta>240){this.resetSamples();return false}
    this.ms+=delta;this.frames++
    if(this.ms<880)return false
    const fps=this.frames*1000/this.ms
    this.ms=this.frames=0
    this.slow=fps<29?this.slow+1:0
    this.fast=fps>46?this.fast+1:0
    const next=this.slow>=2?Math.min(this.step+(fps<21?2:1),scales.length-1):
      this.fast>=5?Math.max(0,this.step-1):this.step
    if(this.step===next)return false
    this.resetSamples()
    this.step=next
    return true
  }
  ratio(width,height,dpr,quality,mobile,adaptive){
    const normal=Math.min(dpr||1,quality?1.55:1.12)*[.75,1,1.35][quality]
    if(!adaptive)return normal
    const budget=[590000,940000,1380000][quality]
    const max=mobile?Math.min(normal,[.84,1.42,1.86][quality],Math.sqrt(budget/(width*height))):normal
    return Math.min(max,Math.max([.64,.8,.97][quality],max*scales[this.step]))
  }
}
