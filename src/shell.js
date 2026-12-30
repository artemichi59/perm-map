import {esc,icon,button as btn} from './icons'
import {tr,fixedLabels} from './i18n'
import {modes} from './player'
export const $=id=>document.getElementById(id)
const copyright='<a class="credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>'
const key=n=>'<kbd>'+esc(n)+'</kbd>'
const tap=(k,ico,t)=>'<button class="glass tap" data-hold="'+k+'" aria-label="'+t+'">'+icon(ico)+'</button>'
export function shell(){
  $('ui').innerHTML=`
    <div id="vignette"></div>
    <div id="hud">
      <header>
        <div class="glass findbar">
          <button data-action="places" title="Путеводитель" aria-label="Путеводитель" class="brand">${icon('logo',27)}Пермь</button>
          <button data-action="search" aria-label="Поиск по городу" title="Найти место или адрес (K)" class="openSearch">${icon('search',18)}<span>Улица, дом или место</span>${key('K')}</button>
        </div>
        <div class="right">
          <button class="glass" id="sun" data-action="climate" aria-label="Время и погода" title="Время и погода (G)"></button>
          <div class="glass tools">
            ${btn('sound','mute','Звук (X)')}
            ${btn('photo','camera','Сделать снимок (P)','quickPhoto')}
            ${btn('share','share','Поделиться видом и снимком','shareButton','Поделиться',19)}
            ${btn('settings','settings','Настройки')}
          </div>
        </div>
      </header>
      <div id="rail">
        <button data-action="north" title="Повернуть на север (N)" aria-label="Повернуть на север" class="glass compass">
          <svg id="bearing" viewBox="0 0 52 52" aria-hidden="true" width="50" height="50">
            <text x="26" y="12.5" fill="#fff" font-weight="800" font-size="9.5" text-anchor="middle">С</text>
            <path d="M26 15 32 28 20 28Z" fill="#ff6439"/><path d="M26 41 32 28H20Z" fill="white"/>
            <path d="M26 15V41L20 28Z" fill="#171a1f" opacity=".18"/>
            <path d="M7 28h2m34 0h2" stroke="#fff" opacity=".65" stroke-linecap="round"/>
          </svg>
        </button>
        <div class="glass zoom">${btn('in','plus','Приблизить')}${btn('out','minus','Отдалить')}</div>
        ${btn('screen','screen','Во весь экран (F)','glass square')}
        ${btn('view','view','Сменить вид (V)','glass square changeView')}
        ${btn('resetCar','refresh','Вернуть машину на дорогу (Z)','glass square recover')}
      </div>
      <div id="corner">
        <div class="miniTools">
        <button id="miniFrame" aria-label="Открыть карту (M)" data-action="map" title="Карта города (M)">
          <canvas id="mini"></canvas><i>${icon('expand',16)}</i>
        </button>
        <a id="googleMaps" target="_blank" rel="noopener noreferrer" aria-label="Открыть текущую позицию в Google Maps" title="Открыть текущую позицию в Google Maps">${icon('mapOut',17)}<span>Google Maps</span></a>
        </div>
        <button id="location" data-action="here" aria-label="Подробнее об этом месте">
          <span id="district"></span>
          <strong id="area"></strong>
          <small id="speed"></small>
        </button>
      </div>
      ${copyright}
      <footer>
        <div id="dock" role="group" aria-label="Способ передвижения" class="glass"></div>
        <div class="moreTools">
          ${btn('routes','routes','Маршруты (R)','glass routes','Маршруты')}
          ${btn('report','feedback','Поправка или отзыв','glass square feedbackButton','Обратная связь',21)}
          ${btn('help','help','Управление и сведения (F1)','glass square', '',22)}
        </div>
      </footer>
      <div id="joystick" aria-label="Джойстик"><i></i></div>
      <div id="touch">${tap('Space','lift','Вверх, прыжок или тормоз')}${tap('KeyC','sink','Снижение')}${tap('ShiftLeft','speed','Ускорить')}</div>
      <div id="drivePad" role="group" aria-label="Управление машиной">
        <div id="steer" class="glass" role="slider" tabindex="0" aria-label="Руль" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">
          ${icon('back',23)}<i>${icon('wheel',30)}</i>${icon('right',23)}
        </div>
        <div id="drivePedals">
          <div class="odometer glass"><strong id="driveSpeed"></strong></div>
          <button data-pedal="reverse" class="glass" aria-label="Задний ход" aria-pressed="false">R</button>
          <button data-pedal="brake" class="glass" aria-pressed="false">${icon('brake',24)}<span>Тормоз</span></button>
          <button data-pedal="gas" class="glass" aria-pressed="false">${icon('gas',24)}<span>Газ</span></button>
        </div>
      </div>
      <div id="more" class="pop glass" hidden></div>
      <div id="fleet" class="pop glass" role="group" aria-label="Выбор трамвая или поезда" hidden></div>
      <div id="trip" class="glass" hidden></div>
      <div id="aim" hidden></div>
      <div id="card" class="glass" hidden></div>
      <div id="cue" hidden></div>
    </div>
    ${btn('hide','view','Показать интерфейс (H)','glass square restore')}
    <div id="shade" hidden></div>
    <div id="map" hidden>
      <canvas id="atlas" aria-label="Карта Перми" tabindex="0"></canvas>
      <div class="mapHeader">
        <div class="glass">${btn('escape','back','Вернуться в город','','В город',17)}
          ${btn('search','search','Поиск по городу','mapFind','Поиск')}
        </div>
        ${btn('all','map','Показать всю Пермь','glass','Вся Пермь',19)}
      </div>
      <div id="mapRail">
        <div class="glass zoom">${btn('in','plus','Приблизить карту')}${btn('out','minus','Отдалить карту')}</div>
        ${btn('locate','target','Показать моё положение','glass square')}
      </div>
      <div id="mapCard" class="glass" hidden></div>
      ${copyright}
    </div>
    <aside id="drawer" role="dialog" aria-modal="true" aria-label="Путеводитель" hidden></aside>
    <aside id="panel" role="dialog" aria-modal="true" hidden></aside>
    <div id="moveLoad" aria-label="Загружаем кварталы" hidden><i></i></div>
    <div id="toast" class="glass" role="status" aria-live="polite" hidden></div>
    <div id="flash"></div>
  `
  return fixedLabels($('ui'))
}
export function dock(mode){
  let front=['fly','walk','drive','boat','tram']
  if(!front.includes(mode))front[4]=mode
  const create=(k,expanded)=>{
    const m=modes[k],name=tr(m.label)
    if(k===mode&&(mode==='tram'||mode==='train')){
      return '<button data-action="fleet" aria-pressed="true" aria-controls="fleet" aria-label="'+name+' · '+tr('Сменить вагон или поезд')+'" title="'+tr('Выбрать трамвай или поезд')+'">'+icon(m.icon,22)+'<span>'+name+'</span>'+icon('down',15)+'</button>'
    }
    const title=esc(name)+' ('+m.key+')'
    return '<button data-action="mode:'+k+'" aria-pressed="'+(k===mode)+'" aria-label="'+title+'" title="'+title+'">'+icon(m.icon,22)+'<span>'+esc(name)+'</span>'+(expanded?key(m.key):'')+'</button>'
  }
  $('dock').innerHTML=front.map(k=>create(k,false)).join('')+btn('more','more',tr('Другие способы передвижения'))
  $('more').innerHTML=Object.keys(modes).filter(k=>!front.includes(k)).map(k=>create(k,true)).join('')
  document.body.dataset.mode=mode
  document.querySelector('#touch [data-hold="Space"]').innerHTML=icon(['drive','boat','skate'].includes(mode)?'pause':'lift')
}
const fleetOptions=[
  ['452','tram452','ВЛ-1 · 452','Служебный'],
  ['061','tram061','Вагон 061','Оранжевый'],
  ['5865','tram5865','Лев · 5865','Три секции'],
  ['5876','tram5876','Львёнок · 5876','Новогодний · Зима'],
  ['express','electric','Электропоезд','Пять вагонов'],
  ['freight','freight','Грузовой поезд','Электровоз и 11 вагонов']
]
export function fleetMenu(ride){
  const panel=$('fleet')
  if(!panel.hidden||!ride){panel.hidden=true;return}
  panel.innerHTML=fleetOptions.map(([model,key,title,caption],i)=>{
    const img=window.POSTCARDS?.[key],active=model===ride.model
    const prefix=i===0?'<div>Трамваи</div>':i===4?'<div>Поезда</div>':''
    return prefix+'<button data-action="board:'+model+'" aria-pressed="'+active+'">'+
      (img?'<img alt="" src="'+img+'">':icon(i<4?'tram':'train'))+
      '<span>'+title+'<small>'+caption+'</small></span>'+(active?icon('check',18):model==='5876'?icon('snow',17):'')+'</button>'
  }).join('')
  fixedLabels(panel)
  panel.hidden=false
}
export function heading(title,action='escape'){
  return '<div class="heading"><h2>'+esc(tr(title))+'</h2>'+btn(action,'close',tr('Закрыть'),'close')+'</div>'
}
export function titleIcon(a){return ({area:'pin',district:'map',street:'routes',address:'home',spot:'camera',saved:'save'})[a.group]||'pin'}
