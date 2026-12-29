import {rand,clamp,waterAt} from './geo'
// Local synthetic ambience uses filtered noise and short physical transients. No recordings.
export class Ambience{
  constructor(volume=.45){
    this.volume=volume;this.on=false;this.last=-1;this.foot=0
  }
  build(){
    const audio=this.ctx=new AudioContext()
    this.master=audio.createGain()
    this.master.gain.value=0
    this.master.connect(audio.destination)
    const R=rand(650)
    const buffer=this.noise=audio.createBuffer(2,audio.sampleRate*7,audio.sampleRate)
    for(let c=0;c<2;c++){
      const a=buffer.getChannelData(c)
      for(let j=0;j<a.length;j++)a[j]=R()*2-1
    }
    const noise=(f,q,type='lowpass')=>{
      const s=audio.createBufferSource(),g=audio.createGain(),b=audio.createBiquadFilter()
      s.buffer=buffer;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0
      s.connect(b);b.connect(g);g.connect(this.master);s.start(0,R()*6)
      return {g:g.gain,f:b.frequency}
    }
    this.wind=noise(255,.57)
    this.road=noise(593,.62,'bandpass')
    this.river=noise(1327,.32,'bandpass')
    this.rain=noise(3481,.62,'highpass')
    this.patter=noise(1127,.8,'bandpass')
    this.roll=noise(112,1.75)
    this.motor=noise(91,5,'bandpass')
    this.rumble=noise(59,2)
    this.hiss=noise(5120,1.66,'bandpass')
  }
  async toggle(){
    if(!this.ctx)this.build()
    this.on=!this.on
    if(this.on)await this.ctx.resume()
    this.setVolume(this.volume)
    return this.on
  }
  setVolume(v){
    this.volume=v
    if(this.ctx)this.master.gain.setTargetAtTime(this.on?v:0,this.ctx.currentTime,.085)
  }
  burst(low,vol,len){
    if(!this.on)return
    const c=this.ctx,g=c.createGain(),s=c.createBufferSource(),b=c.createBiquadFilter()
    b.frequency.value=low;b.type='lowpass';s.buffer=this.noise
    const a=c.currentTime
    g.gain.setValueAtTime(.00001,a);g.gain.exponentialRampToValueAtTime(vol,a+.012)
    g.gain.exponentialRampToValueAtTime(.00001,a+len)
    s.connect(b);b.connect(g);g.connect(this.master);s.start(a,Math.random()*3);s.stop(a+len+.025)
  }
  update(t,player,view,traffic){
    if(!this.on||t-this.last<.078)return
    this.last=t
    const {x,z,speed,mode,altitude,phase}=player
    const a=this.ctx.currentTime
    const gain=(n,v,fc=null)=>{
      n.g.setTargetAtTime(clamp(v,0,1.8),a,.235)
      if(fc)n.f.setTargetAtTime(fc,a,.17)
    }
    const river=waterAt(x,z)!=null?1:waterAt(x+47,z)!=null||waterAt(x-47,z)!=null||waterAt(x,z-47)!=null||waterAt(x,z+47)!=null?.44:0
    const car=traffic.nearest(x,z,null,105)
    const d=car?Math.hypot(x-car.x,z-car.z):105
    const drive=['boat','drive','tram'].includes(mode),run=mode==='walk'||mode==='roof'
    const h=clamp(1-altitude/240)
    gain(this.wind,(.029+.034*view.u.wind.value+Math.min(.24,speed*.005)+.08*(1-h))*(1+.24*Math.cos(t*.92)),241+28*Math.sin(t*1.7))
    gain(this.road,h*(.03+.18*(1-d/105)),320+(car?.v||0)*10)
    gain(this.river,view.season==='winter'?0:river*h*(.036+.017*Math.sin(t*2.28)))
    const rain=view.u.rain.value
    gain(this.rain,rain*.094)
    gain(this.patter,rain*(.137+.018*Math.sin(t*5.18)+.012*Math.sin(t*7.4)))
    const elapsed=t-view.front.thunderAt
    const distant=elapsed>=0&&elapsed<7&&view.front.events&&view.u.thunder.value>.14
    if(distant&&elapsed<.24&&this.strike!==view.front.events){
      this.strike=view.front.events
      this.burst(431,.87,1.72);this.burst(197,1.35,3.96)
    }
    gain(this.roll,distant?Math.exp(-elapsed*.45)*(1.01+.19*Math.sin(t*9.11)+.23*Math.cos(t*6.81)):0,99+13*Math.cos(t*4.34))
    gain(this.motor,drive?.213+speed*.008:0,57+speed*(mode==='boat'?6.81:4.33))
    gain(this.rumble,.034+h*(.24*(1-d/105)))
    gain(this.hiss,mode==='skate'?speed*.009:0)
    if(run&&speed>.96&&!player.air&&this.foot!==Math.floor(phase/Math.PI)){
      this.burst(view.season==='winter'?2458:722,.33,.22);this.burst(181,.86,.31)
    }
    this.foot=Math.floor(phase/Math.PI)
  }
}
