// The two thumbs own independent pointers. The brake latches until a fresh
// throttle press, so lifting a thumb never releases a stop into reverse.
export class DriveInput{
  constructor(){this.held=new Map();this.clear()}
  clear(){
    this.held.clear();this.throttle=null;this.braking=false;this.gas=0;this.wheel=null;this.steer=0;this.used=false
  }
  turn(id,x){
    if(this.wheel!=null&&this.wheel!==id)return
    this.used=true;this.wheel=id
    const r=Math.min(1,Math.max(0,(Math.abs(x)-.09)/.91))
    this.steer=Math.sign(x)*r*(.41+.59*r)
  }
  press(id,key){
    this.used=true
    if(key==='brake'){
      this.braking=true
      this.gas=0
    }else if(![...this.held.values()].includes('brake')){
      this.braking=false
      this.gas=key==='gas'?1:-1
      this.throttle=id
    }
    this.held.set(id,key)
  }
  release(id){
    if(this.wheel===id){this.wheel=null;this.steer=0}
    if(this.throttle===id){this.gas=0;this.throttle=null}
    this.held.delete(id)
  }
}
export function bindDrivePad(pad,action,enabled){
  const root=document.getElementById('drivePad'),rail=document.getElementById('steer')
  const knob=rail.querySelector('i')
  const pedals=[...root.querySelectorAll('[data-pedal]')]
  const refresh=()=>{
    knob.style.transform='translateX('+pad.steer*100+'%) rotate('+pad.steer*108+'deg)'
    rail.classList.toggle('held',pad.wheel!=null)
    rail.setAttribute('aria-valuenow',Math.round(pad.steer*100))
    for(const button of pedals){
      const key=button.dataset.pedal
      const on=key==='brake'?pad.braking:key==='gas'?pad.gas>0:pad.gas<0
      button.classList.toggle('held',on)
      button.setAttribute('aria-pressed',on)
    }
  }
  let track,brake
  const wheel=e=>{
    const x=(e.clientX-track.left-track.width/2)/(track.width*.37)
    pad.turn(e.pointerId,x)
  }
  root.addEventListener('contextmenu',e=>e.preventDefault())
  for(const el of [rail,...pedals]){
    el.addEventListener('pointerdown',e=>{
      if(!enabled()||e.button!==0||el===rail&&pad.wheel!=null)return
      e.preventDefault()
      action('manual')
      el.setPointerCapture(e.pointerId)
      if(el===rail){track=rail.getBoundingClientRect();wheel(e)}
      else{
        brake=root.querySelector('[data-pedal="brake"]').getBoundingClientRect()
        pad.press(e.pointerId,el.dataset.pedal)
      }
      refresh()
    })
    el.addEventListener('pointermove',e=>{
      if(e.pointerId===pad.wheel){wheel(e);refresh();return}
      if(!pad.held.has(e.pointerId)||pad.held.get(e.pointerId)==='brake')return
      // Swiping from either pedal onto the brake stops immediately. Only a
      // new press can accelerate again, even if the pointer wanders back.
      if(e.clientX>=brake.left-4&&e.clientX<=brake.right+4&&e.clientY>=brake.top-4&&e.clientY<=brake.bottom+4){
        pad.press(e.pointerId,'brake');refresh()
      }
    })
    const release=e=>{
      if(e.pointerId!==pad.wheel&&!pad.held.has(e.pointerId))return
      if(e.type!=='pointerup'&&e.pointerId===pad.throttle)pad.press(e.pointerId,'brake')
      pad.release(e.pointerId);refresh()
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,release)
  }
  // External keyboards and assistive switches can use the same controls.
  const keys=['ArrowLeft','ArrowRight','Home']
  rail.addEventListener('keydown',e=>{
    if(!enabled()||!keys.includes(e.code))return
    e.preventDefault();e.stopPropagation();action('manual')
    pad.turn(-1,e.code==='Home'?0:e.code==='ArrowLeft'?-1:1);refresh()
  })
  const releaseKey=()=>{pad.release(-1);refresh()}
  rail.addEventListener('keyup',releaseKey);rail.addEventListener('blur',releaseKey)
  for(const el of pedals){
    el.addEventListener('keydown',e=>{
      if(!enabled()||!['Space','Enter'].includes(e.code))return
      e.preventDefault();e.stopPropagation()
      if(!e.repeat){action('manual');pad.press(-2,el.dataset.pedal);refresh()}
    })
    const up=()=>{pad.release(-2);refresh()}
    el.addEventListener('keyup',up);el.addEventListener('blur',up)
  }
  return ()=>{pad.clear();refresh()}
}
