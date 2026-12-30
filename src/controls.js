import {clamp} from './geo'
import {DriveInput,bindDrivePad} from './drive-pad'
import {modes} from './player'

const digits=Object.fromEntries(Object.entries(modes).map(([m,{key}])=>['Digit'+key,m]))
export class Controls{
  constructor(canvas,player,action,ui){
    const down=this.down=new Set()
    this.player=player;this.ui=ui
    this.touch={f:0,l:0}
    this.drag=null;this.active=null;this.jump=false
    const pad=this.pad=new DriveInput()
    const clearPad=bindDrivePad(pad,action,()=>player.mode==='drive'&&!ui.modal)
    const analog=document.getElementById('joystick')
    const grip=analog.querySelector('i')
    const touches=new Map()
    const readPinch=()=>{
      const [a,b]=Array.from(touches.values())
      return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0
    }
    const clear=()=>{
      down.clear();touches.clear();this.jump=false;clearPad()
      for(const el of document.querySelectorAll('.tap.pressed'))el.classList.remove('pressed')
      this.drag=this.active=null;this.touch={l:0,f:0}
      grip.style.transform='none'
      canvas.classList.remove('drag')
    }
    this.clear=clear
    addEventListener('blur',clear)
    addEventListener('orientationchange',clear)
    addEventListener('visibilitychange',clear)
    addEventListener('keydown',e=>{
      const k=e.code
      if(e.altKey||e.metaKey||e.ctrlKey){
        if((e.metaKey||e.ctrlKey)&&k==='KeyK'){e.preventDefault();action('search')}
        return
      }
      if(k==='Escape'){action('escape');clear();return}
      if(e.target.matches('input,textarea,select,[contenteditable]'))return
      if(ui.modal&&k!=='KeyM'&&k!=='KeyH'&&k!=='Slash'&&k!=='KeyP')return
      if(e.target.matches('button,a[href]')&&(k==='Space'||k==='Enter'))return
      if(digits[k]&&!e.repeat){e.preventDefault();action('mode',digits[k]);return}
      if(k==='KeyZ'&&player.mode==='drive'&&!ui.modal){if(!e.repeat)action('resetCar');return}
      const shortcut={KeyM:'map',KeyP:'photo',KeyH:'hide',KeyF:'screen',KeyT:'cycleTime',KeyG:'climate',KeyR:'routes',KeyV:'view',KeyN:'north',KeyK:'search',KeyB:'save',KeyX:'sound',KeyE:'interact',KeyL:'home',Slash:e.shiftKey?'help':'search',F1:'help',Backquote:'stats'}[k]
      if(shortcut){
        e.preventDefault()
        if(!e.repeat)action(shortcut)
        return
      }
      if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyD','KeyS','KeyC','KeyQ','ShiftLeft','ShiftRight','ControlLeft'].includes(k)){
        e.preventDefault()
        if(!e.repeat&&k==='Space')this.jump=true
        if(!k.startsWith('Shift'))action('manual')
        if(k!=='Space'&&pad.used)clearPad()
        down.add(k)
      }
    })
    addEventListener('keyup',e=>down.delete(e.code))
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('pointerdown',e=>{
      if(ui.modal){action('escape');return}
      if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
      canvas.setPointerCapture(e.pointerId)
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:e.clientX,v:e.clientY,t:e.timeStamp,button:e.button,pan:e.button===2||e.button===1||e.shiftKey}
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(touches.size>=2){this.pinch=readPinch();this.drag.moved=true}
      canvas.classList.add('drag')
      e.preventDefault()
    })
    canvas.addEventListener('pointermove',e=>{
      if(ui.modal||!touches.has(e.pointerId))return
      const d=this.drag
      if(!d)return
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(touches.size>=2){
        const p=readPinch()
        if(p&&this.pinch){action('manual');player.zoom((this.pinch-p)*3.38)}
        this.pinch=p;d.moved=true;return
      }
      if(d.id!==e.pointerId)return
      const x=e.clientX,y=e.clientY,dx=x-d.x,dy=y-d.y
      if(!d.moved&&Math.hypot(x-d.u,y-d.v)<3)return
      d.moved=true;d.x=x;d.y=y
      action('manual')
      if(d.pan)player.pan(dx,dy)
      else {
        const sens=(e.pointerType==='touch'?.0054:.00374)*(ui.sensitivity||1)
        player.look(dx*sens,dy*sens)
      }
    })
    function end(e){
      const d=this.drag
      touches.delete(e.pointerId)
      if(!touches.size)canvas.classList.remove('drag')
      if(!d||d.id!==e.pointerId)return
      this.drag=null
      if(!d.moved&&!d.button&&e.type==='pointerup'&&e.timeStamp-d.t<490)action('pick',[e.clientX,e.clientY])
    }
    canvas.addEventListener('pointerup',end.bind(this))
    canvas.addEventListener('pointercancel',end.bind(this))
    canvas.addEventListener('wheel',e=>{
      if(ui.modal)return
      e.preventDefault()
      action('manual');player.zoom(e.deltaY*(e.deltaMode===1?13:1),e.shiftKey||e.ctrlKey)
    },{passive:false})
    const move=e=>{
      if(this.active!==e.pointerId)return
      const r=analog.getBoundingClientRect(),u=e.clientX-r.x-r.width*.5,v=e.clientY-r.y-r.height*.5
      const len=Math.hypot(u,v),k=clamp(len/36),dx=u*k/(len||1),dy=v*k/(len||1)
      this.touch={l:dx,f:-dy};grip.style.transform='translate('+dx*31+'px,'+dy*31+'px)'
    }
    analog.addEventListener('pointerdown',e=>{
      e.preventDefault();analog.setPointerCapture(e.pointerId)
      this.active=e.pointerId;action('manual');move(e)
    })
    analog.addEventListener('pointermove',move)
    const reset=e=>{if(this.active===e.pointerId){this.touch={f:0,l:0};this.active=null;grip.style.transform='none'}}
    analog.addEventListener('pointerup',reset);analog.addEventListener('pointercancel',reset)
    for(const k of document.querySelectorAll('[data-hold]')){
      k.addEventListener('pointerdown',e=>{
        e.preventDefault();k.setPointerCapture(e.pointerId);down.add(k.dataset.hold);action('manual')
        if(k.dataset.hold==='Space')this.jump=true
        k.classList.add('pressed')
      })
      const off=()=>{down.delete(k.dataset.hold);k.classList.remove('pressed')}
      k.addEventListener('pointercancel',off);k.addEventListener('pointerup',off)
    }
  }
  read(){
    const key=(...a)=>a.some(c=>this.down.has(c))?1:0
    const jump=this.jump;this.jump=false
    const pad=this.pad,drive=this.player.mode==='drive'&&pad.used
    return {
      touchDrive:drive,
      f:drive?pad.gas:key('KeyW','ArrowUp')-key('KeyS','ArrowDown')+this.touch.f,
      l:drive?pad.steer:key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+this.touch.l,
      up:key('Space'),down:key('KeyC','KeyQ'),fast:!!key('ShiftLeft','ShiftRight'),brake:!!key('Space')||drive&&pad.braking,jump
    }
  }
}
