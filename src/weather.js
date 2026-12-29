import {clamp} from './geo'
import {Vector3} from 'three'

const V=a=>new Vector3().fromArray(a)
// Keep the time of day independent of the cloud cover. Wet surfaces dry
// more slowly than the last drops fall. Frost is coupled to river physics.
export function conditions(info,light,weather,season){
  const storm=weather==='storm',rainy=storm||weather==='rain',cloud=weather!=='clear'
  const dark=light==='night',evening=light==='dusk',late=light==='sunset'||light==='dawn'
  const haze=V(info.haze),sunColor=V(info.sun),ambient=V(info.amb)
  const cloudTint=V([.96,1,1.055]).multiplyScalar((dark?.18:evening?.665:late?.895:1.03)*(storm?.828:rainy?.932:1))
  const overcast=cloud?1:0
  if(cloud){
    sunColor.multiplyScalar(storm?.062:rainy?.105:weather==='mist'?.38:.204)
    ambient.lerp(V([.585,.615,.669]).multiplyScalar(dark?.36:evening?.78:late?.88:1.093),.75)
    ambient.multiplyScalar(storm?.951:rainy?1.02:1.102)
    haze.lerp(cloudTint.clone().multiplyScalar(storm?.859:.765),rainy?.865:.72)
  }
  return {sunColor,ambient,haze,cloudTint,skyTint:V(info.tint),
    density:info.fog*(weather==='mist'?8:storm?4.61:rainy?3.12:weather==='snow'?3.8:cloud?1.3:1),
    night:dark?1:evening?.35:0,lampTime:info.lamp,
    rain:storm?1:rainy?.712:0,wet:rainy?1:0,flurry:weather==='snow'?1:0,
    thunder:storm?1:0,wind:storm?3.36:rainy?1.87:cloud?1.31:1,overcast,
    autumn:season==='autumn'?1:0,snow:season==='winter'?1:0,
    shadowAmount:cloud?rainy?.354:.566:.95}
}

export class Front{
  constructor(u){
    this.u=u
    this.age=0;this.interval=0;this.events=0
    this.nextFlash=Infinity;this.strike=-100;this.thunderAt=-100
  }
  set(target,duration){
    const u=this.u
    this.duration=duration
    this.age=0
    this.from={}
    this.target=target
    for(const k in target)this.from[k]=typeof target[k]==='number'?u[k].value:u[k].value.clone()
    this.tick(0,0)
  }
  tick(dt,t){
    const u=this.u
    if(this.target){
      this.age+=dt
      const n=this.duration?clamp(this.age/this.duration):1
      for(const k in this.target){
        const a=this.from[k],b=this.target[k]
        const f=k==='wet'&&a>b?n*n:n
        const w=f*f*(3-2*f)
        if(typeof b==='number')u[k].value=a+(b-a)*w
        else u[k].value.lerpVectors(a,b,w)
      }
      u.skyColor.value.copy(u.haze.value)
      u.skyBlend.value=n*n*(3-2*n)
      if(n>=1)this.target=null
    }
    if(u.thunder.value<.57){this.nextFlash=Infinity;u.flash.value=0;return}
    if(!Number.isFinite(this.nextFlash))this.nextFlash=t+3.3+Math.random()*2.2
    if(t>=this.nextFlash){
      this.strike=t;this.nextFlash=t+10+Math.random()*18
      this.thunderAt=t+1.4+Math.random()*2.7
      u.strikeAz.value=Math.random()*6.28318-3.14159
      this.events++
    }
    const e=t-this.strike
    // One soft pulse through the clouds. Respect reduced-motion preferences.
    u.flash.value=e>=0&&e<1.25?u.thunder.value*(this.reduced?.061:.375)*Math.exp(-4.47*e):0
  }
}

// Each neighbouring state has a plausible build-up or clearing phase.
// Winter precipitation never switches the season behind a skater's back.
export function nextSky(now,winter,random=Math.random){
  const r=random()
  if(now==='clear')return r<.15?'mist':'cloud'
  if(now==='mist')return r<.31?'clear':'cloud'
  if(now==='storm')return 'rain'
  if(now==='rain')return r<.41&&!winter?'storm':'cloud'
  if(now==='snow')return 'cloud'
  if(r<.34)return 'clear'
  return winter?'snow':'rain'
}
