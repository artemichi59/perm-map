import {toggleFullscreen,full} from './fullscreen'
import {mapsLink} from './view-link'
import {capture,composeShare,staging} from './postcard'
import {composeReport,checkInbox} from './feedback'
import {nextSky} from './weather'
import {Atlas} from './map'
import {Guide,measure} from './guide'
import {Catalogue} from './search'
import {modes,lookAt} from './player'
import {climates,weathers,seasons} from './render'
import {highlights,tours,startPose,spot,districts,neighbourhoods} from './places'
import {coords,ground,clamp,mix,waterAt} from './geo'
import {$,dock,shell,heading,titleIcon,fleetMenu} from './shell'
import {panel,sunLabel} from './panels'
import {esc,icon} from './icons'
import {btn} from './ui-button'
import {tr,language,setLanguage} from './i18n'
import {examine,pickSite,formatPosition,positionPin} from './inspect'
const store=(k,value)=>{
  try{localStorage.setItem('perm1.'+k,JSON.stringify(value));return true}catch{return false}
}
export function load(k,fallback){
  try{return JSON.parse(localStorage.getItem('perm1.'+k))??fallback}catch{return fallback}
}
const same=(a,b)=>a&&b&&Math.hypot(a.x-b.x,a.z-b.z)<3
const isTouch=()=>matchMedia('(pointer: coarse), (max-width: 550px), (max-height: 500px) and (max-width: 999px)').matches
const regionLabel=(p,cat)=>cat.region(p.x,p.z).name
const lookNear=(x,z)=>waterAt(x,z)
export class Interface{
  constructor({view,world,city,player,mobility,people,options,audio}){
    Object.assign(this,{view,world,city,player,mobility,people,options,audio})
    this.cat=new Catalogue(city)
    this.modal='';this.time=0;this.lastInfo=-100;this.locked=false
    this.sensitivity=options.sensitivity;player.flySpeed=options.flySpeed
    this.selected=null;this.tour=null;this.mark=null
    this.action=this.action.bind(this)
    this.saved=load('views',[]).filter(p=>p&&p.pose?.length===5&&p.pose.every(Number.isFinite)&&Number.isFinite(p.x)&&Number.isFinite(p.z)).slice(0,100)
    this.updateLabels=shell();dock('fly');sunLabel(view)
    const syncScreen=this.syncScreen=()=>{
      const on=full(document)
      const title=tr(on?'Выйти из полного экрана (F)':'Во весь экран (F)')
      const app=navigator.standalone||matchMedia('(display-mode: standalone)').matches
      const fixed=!on&&(matchMedia('(display-mode: fullscreen)').matches||app&&!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)
      for(const b of document.querySelectorAll('[data-action=screen]')){
        b.hidden=fixed
        b.title=title;b.setAttribute('aria-label',title)
        b.querySelector('svg').outerHTML=icon(on?'leaveScreen':'screen',b.closest('#rail')?21:17)
        const label=b.querySelector('span')
        if(label)label.textContent=tr(on?'Выйти из полного экрана':'Полный экран')
      }
    }
    for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,syncScreen)
    syncScreen()
    if(staging){
      const tag=document.createElement('span');tag.className='channelTag';tag.textContent=tr('Тест')
      document.querySelector('.brand').append(tag)
    }
    checkInbox()
    let lastCheck=Date.now()
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden&&Date.now()-lastCheck>60000){lastCheck=Date.now();checkInbox()}
    })
    this.guide=new Guide(this)
    this.atlas=new Atlas(city,player,$('mini'),$('atlas'),p=>this.pickMap(p))
    this.atlas.poster($('poster'))
    this.showInfo()
    // Read the exact current position at activation, even on a fast-moving train.
    const mapLink=$('googleMaps')
    const syncPoint=()=>mapLink.href=mapsLink(player.x,player.z)
    mapLink.addEventListener('pointerdown',syncPoint)
    mapLink.addEventListener('click',syncPoint)
    $('shade').addEventListener('click',()=>this.close())
    document.addEventListener('click',e=>{
      const b=e.target.closest('button[data-action]')
      const inMore=e.target.closest('#more')
      if(b?.dataset.action!=='fleet')$('fleet').hidden=true
      if(!inMore&&b?.dataset.action!=='more')$('more').hidden=true
      if(!b||b.disabled)return
      const [k,...v]=b.dataset.action.split(':')
      if(e.detail!==0)b.blur()
      this.action(k,v.join(':'))
    })
    $('panel').addEventListener('input',e=>{
      const k=e.target.dataset.range
      if(!k)return
      const v=e.target.valueAsNumber
      e.target.previousElementSibling.value=Math.round(v*100)+'%'
      if(k==='flySpeed')player.flySpeed=v
      if(k==='sensitivity')this.sensitivity=v
      if(k==='volume')this.audio.setVolume(v)
      this.options[k]=v;this.persist()
    })
    document.addEventListener('keydown',e=>{
      if(!this.modal||e.code!=='Tab')return
      const el=$(this.modal==='guide'?'drawer':this.modal==='map'?'map':'panel')
      const a=[...el.querySelectorAll('button,a,input,textarea,select,[tabindex="0"],summary')].filter(t=>t.offsetWidth&&!t.disabled)
      if(a.length&&(e.shiftKey?document.activeElement===a[0]:document.activeElement===a.at(-1))){(e.shiftKey?a.at(-1):a[0]).focus();e.preventDefault()}
    })
    this.setQuality(options.quality)
  }
  toast(msg,duration=2600){
    const el=$('toast')
    el.hidden=false;el.textContent=tr(msg)
    clearTimeout(this.toastId);this.toastId=setTimeout(()=>el.hidden=true,duration)
  }
  persist(){store('settings',this.options)}
  close(){
    $('drawer').hidden=$('panel').hidden=$('map').hidden=$('shade').hidden=$('fleet').hidden=$('more').hidden=true
    $('hud').inert=false
    if(this.modal==='share'||this.modal==='report'){
      $('still')?.remove()
      this.dispatchPostcard=null
      $('panel').replaceChildren()
    }
    this.modal='';this.atlas.active=false
    document.body.classList.remove('expanded','dialog')
    if(document.activeElement?.closest('#ui'))document.activeElement.blur()
    this.controls?.clear()
  }
  open(k){
    if(this.modal==='report'||this.modal==='share')this.close()
    this.controls?.clear()
    document.body.classList.remove('clean')
    $('fleet').hidden=$('more').hidden=$('toast').hidden=true
    const g=['search','places','districts','routes','saved'].includes(k)
    const m=k==='map'
    if((k===this.modal||this.modal==='guide'&&g&&this.guide.tab===k)&&k!=='search'){this.close();return}
    $('drawer').hidden=!g;$('map').hidden=!m;$('panel').hidden=g||m
    $('shade').hidden=m
    $('hud').inert=true
    this.modal=g?'guide':k
    this.atlas.active=m
    document.body.classList.toggle('expanded',m)
    document.body.classList.toggle('dialog',!m)
    if(m){
      $('mapCard').hidden=true
      this.atlas.open(true);$('atlas').focus()
    }else if(g)this.guide.open(k==='search'?'places':k,k==='search')
    else if(k==='share'||k==='report'){
      $('panel').className=k
      const shot=capture(this)
      const still=document.createElement('canvas')
      still.id='still';still.width=shot.source.width;still.height=shot.source.height
      still.getContext('2d').drawImage(shot.source,0,0)
      $('view').after(still)
      this.dispatchPostcard=(k==='share'?composeShare:composeReport)(this,shot)
      $('panel').scrollTop=0
    }else panel(this,k)
  }
  setQuality(n){
    this.options.quality=+n
    this.view.high=n>0
    this.view.quality=+n
    this.view.adaptive=!!this.options.adaptive
    this.view.u.ultra.value=n===2?1:0
    this.view.resolution.reset()
    this.view.resize()
    this.world.lastTime=-100
  }
  environment(k,v){
    const t=this.view
    let {light,weather,season}=t
    if(k==='light'&&climates[v])light=v
    if(k==='weather'&&weathers[v])weather=v
    if(k==='season'&&seasons[v])season=v
    if(k==='weather'&&weather==='snow')season='winter'
    if(k==='weather'&&['storm','rain'].includes(weather)&&season==='winter')season='autumn'
    if(k==='season'&&season!=='winter'&&weather==='snow')weather='clear'
    if(k==='season'&&season==='winter'&&['storm','rain'].includes(weather))weather='snow'
    if(season==='winter'&&this.player.mode==='boat'||season!=='winter'&&this.player.mode==='skate'){
      this.player.switchTo('fly')
      this.player.y+=2;dock('fly')
    }
    this.nextFront=null
    t.environment(light,weather,season,k==='light'?1.27:2.84);sunLabel(t)
    if(this.modal==='climate')panel(this,'climate')
  }
  tickWeather(ms){
    const period=this.options.cycle
    if(!period)return
    if(this.nextFront==null)this.nextFront=ms+period*1000
    if(ms<this.nextFront)return
    this.nextFront=ms+period*1000
    const v=this.view,weather=nextSky(v.weather,v.season==='winter')
    v.environment(v.light,weather,v.season,period===60?15:36)
    sunLabel(v)
    if(this.modal==='climate')for(const b of $('panel').querySelectorAll('[data-action^="weather:"]'))
      b.setAttribute('aria-pressed',String(b.dataset.action==='weather:'+weather))
  }
  save(p){
    const player=this.player
    const pose=player.pose
    let q=p||this.focusView()
    const x=q.x,z=q.z
    const i=this.saved.findIndex(b=>same(q,b))
    if(i!==-1){this.unsave(i);return}
    const entry={x,z,pose:p&&p.pose||pose,title:q.title,light:this.view.light,weather:this.view.weather,season:this.view.season,group:'saved',original:q.id}
    this.saved.unshift(entry)
    this.saved=this.saved.slice(0,100)
    const ok=store('views',this.saved)
    this.toast(ok?'Вид добавлен в закладки':'Вид сохранён до закрытия страницы')
    this.syncSaved()
  }
  syncSaved(){
    if(this.modal==='guide'&&this.guide.tab==='saved')this.guide.content(true)
    if(this.selected&&!$('card').hidden)this.card(this.selected)
  }
  unsave(i){
    this.saved.splice(i,1);store('views',this.saved)
    this.toast('Закладка удалена',1700);this.syncSaved()
  }
  focusView(){
    const p=this.player
    return {x:p.x,z:p.z,title:$('area').textContent||'Пермь',pose:p.pose,group:'saved'}
  }
  card(p,map=false){
    const el=$(map?'mapCard':'card')
    const area=this.cat.region(p.x,p.z)
    const hint=tr(p.story)||p.sub?.split(' · ').map(part=>part.replace(/^Этажей в модели — /,tr('Этажей в модели — ')).replace(/^(\d{4}) г\.$/,language==='en'?'$1':'$&')).join(' · ')||[area.area===p.title?'':area.area,formatPosition(p.x,p.z)].filter(Boolean).join(' · ')
    const point=p.hit||p
    const mapTitle=tr('Открыть место в Google Maps')
    const through=map?'mapGo':'visit'
    const saved=this.saved.some(q=>same(p,q))
    el.innerHTML=`<div class="heading">
      <div class="placeText"><small>${esc(p.group==='spot'?tr(p.caption):area.name)}</small><h3>${esc(p.generic?tr(p.title):p.title)}</h3></div>
      ${!map?btn('report','feedback','Уточнить это место','close','',18):''}
      ${!map?'<button class="close '+(saved?'orange':'')+'" data-action="pin" aria-label="'+(saved?tr('Убрать из закладок'):tr('Добавить в закладки'))+'" title="'+tr('Закладка')+'">'+icon('save',19,saved)+'</button>':''}
      ${btn('dismiss','close','Закрыть','close','',19)}</div>
      <p>${esc(hint)}</p>
      <div class="actions">
        ${btn(through,'fly','Перейти к месту','action',map?'Перейти':p.group==='spot'?'Лучший ракурс':'Вид сверху',17)}
        ${p.water?btn('sail','boat','На катере','soft','На катере',17):btn('onFoot','walk','Подойти пешком','soft','Пешком',17)}
        <a class="soft mapOut" href="${esc(mapsLink(point.x,point.z))}" target="_blank" rel="noopener noreferrer" title="${mapTitle}" aria-label="${mapTitle}">${icon('mapOut',18)}</a>
        ${btn('copy','copy','Скопировать координаты','soft copyCoords','',17)}
      </div>`
    el.hidden=false
  }
  pickMap(p){
    if(p.group==='coord')p=examine(p.x,p.z,this.cat,Math.min(3,1/this.atlas.zoom))
    this.atlas.place=p
    this.card(p,true)
  }
  dismiss(){
    if(this.modal==='map'){$('mapCard').hidden=true;this.atlas.place=null;return}
    this.selected=null;this.mark=null;$('card').hidden=$('aim').hidden=true
  }
  inspect(p){
    if(!p){this.dismiss();return}
    this.stopTour();this.selected=p
    this.mark=p.hit||{x:p.x,z:p.z,y:p.focusY??ground(p.x,p.z)+1.86}
    $('aim').innerHTML=icon('pin',26,true)
    this.card(p)
  }
  showInfo(){
    const p=this.player,x=p.x,z=p.z
    const area=this.cat.region(x,z)
    const loc=p.place&&Math.hypot(p.place.x-x,p.place.z-z)<490?p.place:this.cat.nearest(x,z,highlights,187)
    const street=p.altitude<30?p.grid.get(x,z).closest(x,z,32,w=>!!w[3]&&w[0]<4):null
    const water=waterAt(x,z)
    this.current=loc
    const name=loc?.title||(water!==null&&water===18.5?'Камское водохранилище':water===0?'Кама':street?.w[3]||area.area||'Пермь')
    const v=p.mode==='fly'||p.mode==='glide'
    const wh=v?'↑ '+Math.round(Math.max(0,p.altitude))+' '+tr('м'):tr(modes[p.mode].label)
    const pace=p.speed>.67?' · '+Math.round(p.speed*3.6)+' '+tr('км/ч'):''
    const ride=p.ride
    const details=ride?[
      ['district',tr(ride.label)+(ride.model==='452'||ride.model==='freight'?'':'  ·  '+ride.route)],
      ['area',ride.model==='452'||ride.model==='freight'?name:ride.nextStop],
      ['speed',(ride.at?tr('Остановка'):ride.destination)+(ride.v>.15?' · '+Math.round(ride.v*3.6)+' '+tr('км/ч'):'')]
    ]:[['district',area.name],['area',name],['speed',wh+pace]]
    if(p.mode==='drive')details.push(['driveSpeed',(p.velocity<-.08?'R':'D')+' · '+Math.round(Math.abs(p.velocity)*3.6)+' '+tr('км/ч')])
    for(const [k,t] of details){
      const el=$(k)
      if(el.textContent!==t)el.textContent=t
    }
    const url=mapsLink(x,z)
    if($('googleMaps').href!==url)$('googleMaps').href=url
    $('location').title=name+' · '+area.name
  }
  rescan(){
    const p=this.player,c=p.camera
    this.world.rescan(c.x,c.z,p.altitude,c.yaw,this.time,true)
    this.lastInfo=-9;this.showInfo()
    this.jumped=this.time
    dock(p.mode)
  }
  visit(p,walk=false,trip=false){
    if(!p)return
    this.close()
    if(!trip)this.stopTour()
    this.dismiss()
    if(p.group==='saved'&&climates[p.light]&&seasons[p.season]&&weathers[p.weather]){
      this.nextFront=null;this.view.environment(p.light,p.weather,p.season,1.15);sunLabel(this.view)
    }
    this.player.visit(p,walk)
    this.rescan()
    if(!trip){
      if(['address','coord','street','other'].includes(p.group)&&!walk){
        this.inspect(p);this.mark=this.player.focus
      }else this.toast(p.title+' · '+regionLabel(p,this.cat),2300)
    }
  }
  mode(m,vehicle){
    if(!modes[m])return
    this.close();this.dismiss();this.stopTour()
    if(m==='skate'||m==='tram'&&vehicle==='5876')this.environment('season','winter')
    if(m==='boat'&&this.view.season==='winter')this.environment('season','summer')
    if((m==='tram'||m==='train')&&!this.options.traffic){this.options.traffic=1;this.persist()}
    const success=this.player.switchTo(m,vehicle)
    this.rescan()
    this.toast(success?isTouch()?m==='drive'?'Слева руль, справа педали. Нажмите тормоз для остановки.':modes[m].label:modes[m].hint:'Поблизости нет подходящего места',success?3650:2500)
  }
  stopTour(){
    if(!this.tour)return
    this.tour=null;$('trip').hidden=true
    document.body.classList.remove('tour')
  }
  tripAt(i){
    const t=this.tour
    if(!t)return
    if(i>=t.route.places.length){this.stopTour();this.toast('Маршрут завершён');return}
    if(i<0)i=t.route.places.length-1
    t.i=i;t.elapsed=0
    const p=t.route.places[i]
    this.visit(p,false,true)
    t.pose=this.player.pose;t.ready=false
    this.renderTrip()
  }
  renderTrip(){
    const t=this.tour,i=t.i,p=t.route.places[i],area=this.cat.region(p.x,p.z)
    $('trip').hidden=false
    $('trip').innerHTML=`<div class="tripTop"><span>${esc(tr(t.route.name))}   ·   ${i+1} / ${t.route.places.length}</span>
      ${btn('exitTour','close','Завершить маршрут','close','',18)}</div>
      <div class="tripBody"><div><h3>${esc(p.title)}</h3><p>${esc(tr(p.story)||area.name)}</p></div>
      <div class="tripKeys">${btn('prev','back','Предыдущая остановка','close','',19)}
      ${btn('play',t.paused?'start':'pause',t.paused?tr('Продолжить'):tr('Пауза'),'play','',18)}
      ${btn('next','right','Следующая остановка','close','',19)}</div></div>
      <div class="tripLine"><i></i></div>`
    document.body.classList.add('tour')
  }
  tickTour(dt){
    const t=this.tour
    if(!t||this.modal||t.paused)return
    if(!t.ready){
      t.ready=this.world.nearReady()>=.9
      return
    }
    t.elapsed+=dt
    const step=clamp(t.elapsed/14)
    $('trip').querySelector('.tripLine i').style.transform='scaleX('+step+')'
    const [x,z,h,yaw,pitch]=t.pose
    const m=step*step*(3-2*step)
    const p=this.player
    if(h>23){
      const r=clamp(h*.43,11,73)
      p.x=x+Math.cos(yaw)*r*m
      p.z=z+Math.sin(yaw)*r*m
      p.y=ground(x,z)+h+Math.sin(step*Math.PI)*r*.13
      p.yaw=yaw-.198*m
      p.pitch=pitch-Math.sin(step*Math.PI)*.028
    }else{
      p.yaw=yaw+Math.sin(step*Math.PI*1.32)*.047
      p.pitch=pitch+Math.sin(step*Math.PI)*.018
    }
    p.targetFov=59-m*5.9
    if(step>=1)this.tripAt(t.i+1)
  }
  async photo(){
    if(this.modal)this.close()
    const r=this.view
    const c=r.capture(this.time,this.player.altitude,this.world.water,canvas=>{
      const image=document.createElement('canvas')
      image.width=canvas.width;image.height=canvas.height
      image.getContext('2d').drawImage(canvas,0,0)
      return image
    })
    const el=$('flash')
    el.animate?.([{opacity:.72},{opacity:0}],{duration:306,easing:'ease-out'})
    const title=('Пермь — '+$('area').textContent).replace(/[<>:"/\\|?*]+/g,' ')
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
    if(!blob){this.toast('Не удалось сохранить снимок');return}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=title+' — '+new Date().toISOString().replaceAll(':','-').slice(0,19)+'.png'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    this.toast(tr('Снимок PNG')+' · '+c.width+' × '+c.height)
  }
  async action(k,v){
    const p=this.player,modal=this.modal
    if(this.guide.action(k,v))return
    switch(k){
      case 'escape':
        if(modal==='map'&&this.atlas.place)this.dismiss()
        else if(modal)this.close()
        else if(!$('fleet').hidden)$('fleet').hidden=true
        else if(!$('more').hidden)$('more').hidden=true
        else if(document.body.classList.contains('clean'))document.body.classList.remove('clean')
        else if(this.selected)this.dismiss()
        else if(this.tour)this.stopTour()
        else $('toast').hidden=true
        break
      case 'manual':
        this.stopTour();$('fleet').hidden=$('more').hidden=true
        if(this.selected)this.dismiss()
        break
      case 'fleet':$('toast').hidden=true;this.dismiss();fleetMenu(p.ride);break
      case 'board':
        if(v!==p.ride?.model)this.mode(v==='express'||v==='freight'?'train':'tram',v)
        break
      case 'mode':this.mode(v);break
      case 'resetCar':
        if(p.mode!=='drive')break
        this.close();this.dismiss()
        if(p.recoverCar()){this.rescan();this.toast('Машина снова на дороге',1700)}
        else this.toast('Поблизости нет свободной полосы')
        break
      case 'north':
        this.stopTour()
        if(['walk','fly','roof','skate'].includes(p.mode))p.yaw=0
        else{p.orbit=-p.yaw;p.lookTime=this.time}
        break
      case 'in':case 'out':
        if(this.atlas.active)this.atlas.scale(k==='in'?1.66:1/1.66)
        else{this.stopTour();p.zoom(k==='in'?-199:199)}
        break
      case 'all':this.atlas.all();this.dismiss();break
      case 'locate':this.atlas.locate();this.dismiss();break
      case 'view':this.stopTour();p.viewToggle();break
      case 'viewSaved':this.open('saved');break
      case 'search':case 'routes':case 'places':case 'saved':case 'map':case 'help':case 'about':case 'climate':case 'settings':this.open(k);break
      case 'pick':{
        const a=pickSite(this,v[0],v[1])
        if(!a&&!this.selected&&document.body.classList.contains('clean'))document.body.classList.remove('clean')
        else if(!document.body.classList.contains('clean'))this.inspect(a)
        break
      }
      case 'here':case 'interact':
        if(this.selected){this.dismiss();break}
        this.inspect(this.current||examine(p.x,p.z,this.cat));break
      case 'dismiss':this.dismiss();break
      case 'pin':this.save(this.selected);break
      case 'save':this.save();break
      case 'copy':{
        const q=this.atlas.active?this.atlas.place:this.selected
        const point=q.hit||q,s=formatPosition(point.x,point.z)
        try{await navigator.clipboard.writeText(s);this.toast('Координаты скопированы')}
        catch{this.toast(s,5400)}
        break
      }
      case 'mapGo':case 'visit':case 'onFoot':case 'sail':{
        const q=this.atlas.active?this.atlas.place:this.selected
        this.visit(q,k==='onFoot')
        if(k==='sail')this.mode('boat')
        break
      }
      case 'more':$('more').hidden=!$('more').hidden;break
      case 'home':this.visit(spot('sobor'));break
      case 'hide':
        this.close()
        document.body.classList.toggle('clean')
        if(document.body.classList.contains('clean'))this.toast('H — вернуть интерфейс',1650)
        break
      case 'share':case 'report':this.open(k);break
      case 'capture':case 'mail':await this.dispatchPostcard?.(v);break
      case 'photo':await this.photo();break
      case 'screen':
        this.close()
        try{
          if(!await toggleFullscreen(document))this.open('screenHelp')
          this.syncScreen()
        }catch{this.open('screenHelp')}
        break
      case 'cycleTime':{
        const a=Object.keys(climates)
        this.environment('light',a[(a.indexOf(this.view.light)+1)%a.length]);break
      }
      case 'language':{
        setLanguage(v)
        this.updateLabels();this.guide.updateLabels();this.syncScreen()
        const tag=document.querySelector('.channelTag')
        if(tag)tag.textContent=tr('Тест')
        const inbox=document.querySelector('.feedbackButton')
        if(inbox?.classList.contains('hasMail'))inbox.title=tr('Есть новый ответ')
        dock(p.mode);sunLabel(this.view);this.showInfo()
        if(this.selected)this.card(this.selected)
        if(this.tour)this.renderTrip()
        panel(this,'settings')
        $('panel').querySelector('[lang="'+language+'"]')?.focus({preventScroll:true})
        break
      }
      case 'adaptive':
        this.options.adaptive=v==='on'
        this.setQuality(this.options.quality)
        this.persist();panel(this,'settings');break
      case 'quality':case 'people':case 'traffic':
        if(k==='quality')this.setQuality(+v)
        else this.options[k]=v==='off'?0:v==='low'?.47:1
        if(!this.options.traffic&&p.ride){p.switchTo('fly');dock('fly')}
        this.persist();panel(this,'settings');break
      case 'cycle':{
        this.options.cycle=+v;this.nextFront=null;this.persist();panel(this,'climate');break
      }
      case 'light':case 'weather':case 'season':this.environment(k,v);break
      case 'stats':$('info').hidden=!$('info').hidden;break
      case 'trip':this.tour={route:tours[+v],paused:false};this.tripAt(0);break
      case 'next':this.tripAt(this.tour.i+1);break
      case 'prev':this.tripAt(this.tour.i-1);break
      case 'exitTour':this.stopTour();break
      case 'play':{
        const a=this.tour.paused=!this.tour.paused,b=$('trip').querySelector('.play')
        b.innerHTML=icon(a?'start':'pause',18);b.title=a?tr('Продолжить'):tr('Пауза');b.setAttribute('aria-label',b.title);break
      }
      case 'sound':{
        try{
          const active=await this.audio.toggle()
          $('hud').querySelector('[data-action="sound"]').innerHTML=icon(active?'sound':'mute')
          this.toast(active?'Звуки города включены':'Звук выключен',1800)
        }catch{this.toast('Браузер не разрешил воспроизведение звука')}
        break
      }
    }
  }
  update(t){
    const c=this.player.camera
    this.time=t
    if(this.mark&&!this.modal)positionPin(this.view,this.mark,$('aim'))
    const angle=c.yaw
    if(this.a!==angle){
      this.a=angle
      $('bearing').style.transform='rotate('+(-angle)+'rad)'
    }
    if(this.player.mode==='drive'&&!this.modal&&this.player.blockedFor>.84&&t>(this.nextRecoveryHint||0)){
      this.toast(isTouch()?'Путь занят. Круглая стрелка вернёт машину на дорогу.':'Путь занят. Нажмите Z, чтобы вернуться на дорогу.',3100)
      const el=document.querySelector('#rail .recover')
      el.classList.add('suggested')
      setTimeout(()=>el.classList.remove('suggested'),3100)
      this.nextRecoveryHint=t+18
    }
    if(t-this.lastInfo>.26){
      this.lastInfo=t
      this.showInfo()
      const ready=this.world.nearReady()
      const el=$('moveLoad')
      el.hidden=this.jumped===undefined||ready>.92||t-this.jumped<.16||t-this.jumped>8
      if(!el.hidden)el.firstElementChild.style.transform='scaleX('+(.1+ready*.9)+')'
    }
    if(!this.modal||this.modal==='map')this.atlas.update(t)
  }
}
