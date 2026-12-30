import {esc,icon,button} from './icons'
import {btn} from './ui-button'
import {tr,language,fixedLabels,stops,countPlaces} from './i18n'
import {districts,neighbourhood,neighbourhoods,highlights,tours,spot} from './places'
import {$,heading,titleIcon} from './shell'
import {coords} from './geo'
const tabs={places:'Места',districts:'Районы',routes:'Маршруты',saved:'Закладки'}
function pic(key){
  const uri=window.POSTCARDS?.[key]
  return uri?'<img src="'+uri+'" alt="">':'<span class="etched">'+icon('camera',22)+'</span>'
}
const originals=['sobor','philharmonic','irbit','kirov','opera','park','dam','airport']
export const measure=(p,q)=>{
  const d=Math.hypot(p.x-q.x,p.z-q.z)
  return d<951?Math.round(d)+' '+tr('м'):(d/1000).toFixed(d>10000?0:1).replace('.',language==='en'?'.':',')+' '+tr('км')
}
const meta=(iconName,label)=>'<span class="meta">'+icon(iconName,15)+esc(label)+'</span>'
export class Guide{
  constructor(ui){
    this.ui=ui;this.cat=ui.cat;this.player=ui.player
    this.tab='places';this.active=0;this.query='';this.results=[]
    this.drawer=$('drawer')
    this.drawer.innerHTML=`<div class="drawerTop">
      <div class="heading"><h2>Путеводитель</h2>${button('escape','close','Закрыть','close')}</div>
      <label class="searchbox">${icon('search',20)}<input id="q" type="search" placeholder="Улица, дом или место" aria-label="Улица, дом или место" autocomplete="off" spellcheck="false" maxlength="160" aria-controls="results">
      ${button('clear','close','Очистить','clear','',17)}</label>
      <nav id="tabs"></nav>
    </div><div id="results"></div>`
    this.updateLabels=fixedLabels(this.drawer)
    const q=this.q=$('q')
    q.addEventListener('input',()=>{
      if(this.timer)clearTimeout(this.timer)
      this.timer=setTimeout(()=>this.find(),70)
    })
    q.addEventListener('search',()=>this.find())
    q.addEventListener('keydown',e=>{
      if(e.key==='Enter'){
        if(this.query!==q.value.trim())this.find()
        if(this.results[this.active])this.go(this.active)
        e.preventDefault();return
      }
      const dir=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0
      if(!dir||!this.results.length)return
      e.preventDefault()
      const i=this.active,n=this.results.length
      this.active=(this.active+dir+n)%n
      const list=$('results').querySelectorAll('.result')
      list[i]?.classList.remove('selected')
      list[this.active]?.classList.add('selected')
      list[this.active]?.scrollIntoView({block:'nearest'})
    })
  }
  open(tab,focus=false){
    if(tab)this.tab=tab
    clearTimeout(this.timer)
    this.q.value='';this.query=''
    this.drawer.hidden=false
    this.content()
    if(focus)this.q.focus({preventScroll:true})
    else this.drawer.querySelector('button').focus({preventScroll:true})
  }
  find(){
    const q=this.q.value.trim()
    if(q===this.query)return
    this.query=q;this.content()
  }
  go(j){
    const p=this.results[j]
    if(p)this.ui.visit(p)
  }
  action(k,v){
    if(k==='clear'){this.q.value='';this.find();this.q.focus();return true}
    if(k==='tab'){
      this.tab=v;this.query='';this.q.value='';this.content();return true
    }
    if(k==='go'){this.ui.visit(this.cat.resolve(v));return true}
    if(k==='result'){this.go(+v);return true}
    if(k==='bookmark'){const p=this.ui.saved[+v];if(p)this.ui.visit(p);return true}
    if(k==='unsave'){this.ui.unsave(+v);this.content(true);return true}
    return false
  }
  row(p,i=-1){
    const title=esc(p.title),detail=esc(this.cat.detail(p)),key=i<0?'go:'+p.id:'result:'+i
    return '<button class="result'+(i===this.active?' selected':'')+'" data-action="'+esc(key)+'"><i>'+icon(titleIcon(p),18)+'</i><span><strong>'+title+'</strong><small>'+detail+'</small></span><small>'+measure(p,this.player)+'</small></button>'
  }
  content(keepScroll=false){
    const results=$('results'),tabsBar=$('tabs'),q=this.query
    const old=keepScroll?results.scrollTop:0
    tabsBar.hidden=!!q
    this.drawer.querySelector('.clear').hidden=!q
    tabsBar.innerHTML=Object.entries(tabs).map(([id,t])=>'<button data-action="tab:'+id+'" aria-pressed="'+(this.tab===id)+'">'+tr(t)+'</button>').join('')
    this.active=0;this.results=[]
    let html=''
    if(q){
      this.results=this.cat.search(q,this.player.x,this.player.z,22)
      html=this.results.length?this.results.map((p,i)=>this.row(p,i)).join(''):'<div class="empty">'+icon('search',31)+'<h3>'+tr('Такого места не нашлось')+'</h3><p>'+tr('Попробуйте название без сокращений или координаты. Например, 58.016, 56.234.')+'</p></div>'
    }else if(this.tab==='places'){
      const quick=['Закамск','Крым','Гайва','Новые Ляды','Мотовилиха','Балатово'].map(neighbourhood)
      html+='<div class="quick">'+quick.filter(Boolean).map(p=>button('go:'+p.id,'',p.title,'chip',p.title)).join('')+'</div>'
      const near=highlights.filter(p=>Math.hypot(p.x-this.player.x,p.z-this.player.z)<1600).sort((a,b)=>Math.hypot(a.x-this.player.x,a.z-this.player.z)-Math.hypot(b.x-this.player.x,b.z-this.player.z)).slice(0,3)
      // Follow the waterfront between the two artworks. Include the other
      // viewpoint even where several closer landmarks fill the short list.
      const dx=this.player.x,dz=this.player.z
      if(dx> -665&&dx<1430&&Math.abs(dz+1832+dx*.393)<214){
        for(const id of ['letters','nowart'])if(!near.includes(spot(id)))near.push(spot(id))
      }
      html+='<h3 class="sub">'+tr('Виды города')+'</h3><div class="gallery">'+highlights.map(p=>'<button class="photo" data-action="go:'+p.id+'" aria-label="'+esc(p.title)+'">'+pic(p.id)+'<strong>'+esc(p.title)+'</strong></button>').join('')+'</div>'
      if(near.length)html='<h3 class="sub">'+tr('Рядом с вами')+'</h3>'+near.map(p=>this.row(p)).join('')+'<h3 class="sub">'+tr('Микрорайоны')+'</h3>'+html
    }else if(this.tab==='districts'){
      const di=this.cat.districtAt(this.player.x,this.player.z)
      html+='<p class="sub">'+tr('Семь районов')+' · '+countPlaces(neighbourhoods.length)+'</p>'
      html+=[4,1,3,5,0,2,6].map(i=>{
        const d=districts[i],key=d.id
        return '<details class="region" '+(i===4||di===i?'open':'')+'><summary><span>'+esc(d.title)+'</span><small>'+d.places.length+'</small>'+icon('down',16)+'</summary>'+
          '<div class="quick">'+btn('go:'+key,'fly','Облететь район','chip orange','Панорама',15)+d.places.map(p=>button('go:'+p.id,'',p.title,'chip',p.title)).join('')+'</div></details>'
      }).join('')
    }else if(this.tab==='routes'){
      html+='<div class="routeCards">'+tours.map((t,i)=>
        '<button class="routeItem" data-action="trip:'+i+'"><div class="preview">'+pic(originals[i])+'<i>'+icon('start',18)+'</i></div>'+
        '<span><strong>'+esc(tr(t.name))+'</strong><small>'+esc(tr(t.desc))+'</small>'+meta('routes',stops(t.places.length))+'</span></button>').join('')+'</div>'
    }else{
      if(!this.ui.saved.length)html+='<div class="empty">'+icon('save',35)+'<h3>'+tr('Здесь будут ваши виды')+'</h3><p>'+tr('Сохраните вид клавишей B или нажмите на название места в углу экрана и выберите закладку.')+'</p></div>'
      else html+=this.ui.saved.map((p,i)=>'<div class="savedRow"><button class="result" data-action="bookmark:'+i+'"><i>'+icon('save',18,true)+'</i><span><strong>'+esc(p.title)+'</strong><small>'+coords(p.x,p.z).map(v=>v.toFixed(5)).join(', ')+'</small></span></button>'+btn('unsave:'+i,'close','Убрать из закладок','close','',18)+'</div>').join('')
      html+=btn('save','save','Сохранить текущий вид','soft full','Сохранить текущий вид',18)
    }
    results.innerHTML=html;results.scrollTop=old
  }
}
