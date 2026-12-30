import {esc,icon,button as btn} from './icons'
import {climates,weathers,seasons} from './render'
import {tr,language,fixedLabels} from './i18n'
import {modes} from './player'
import {$,heading} from './shell'
const timeIcon={gold:'sunset',dawn:'sunset',day:'sun',sunset:'sunset',dusk:'moon',night:'moon'}
const seasonIcon={summer:'sun',autumn:'leaf',winter:'snow'}
const skyIcon={clear:'sun',cloud:'cloud',mist:'mist',rain:'rain',storm:'storm',snow:'snow'}
export function sunLabel(v){
  const i=v.weather==='clear'?timeIcon[v.light]:skyIcon[v.weather]
  $('sun').title=[climates[v.light].label,weathers[v.weather],seasons[v.season]].map(tr).join(' · ')
  $('sun').innerHTML=icon(i,20)+'<span>'+tr(climates[v.light].label)+'</span>'+icon('down',15)
}
function group(name,items,current,icons){
  return '<div class="pills">'+Object.entries(items).map(([k,o])=>{
    const label=typeof o==='string'?o:o.label
    const pressed=String(current)===k
    const sky=name==='light'?'<i class="swatch '+k+'"></i>':icons?.[k]?icon(icons[k],19):''
    return '<button data-action="'+name+':'+k+'"'+(name==='language'?' lang="'+k+'"':'')+' aria-pressed="'+pressed+'">'+sky+label+'</button>'
  }).join('')+'</div>'
}
const smallTitle=txt=>'<h3 class="sub">'+txt+'</h3>'
function weather(v,cycle){
  return heading('Время и погода')+
    smallTitle('Время суток')+group('light',climates,v.light)+
    smallTitle('Погода')+group('weather',weathers,v.weather,skyIcon)+
    smallTitle('Сезон')+group('season',seasons,v.season,seasonIcon)+
    smallTitle('Смена погоды')+group('cycle',{0:'Вручную',60:'1 мин',300:'5 мин'},cycle)
}
const choices=(name,title,items,current,icons)=>smallTitle(title)+group(name,items,current,icons)
function slider(k,title,val,from,to,step,unit='%'){
  const fmt=unit==='%'?Math.round(val*100):val
  return '<label class="slider"><span>'+title+'</span><output>'+fmt+unit+'</output><input type="range" min="'+from+'" max="'+to+'" step="'+step+'" value="'+val+'" data-range="'+k+'" aria-label="'+title+'"></label>'
}
function settings(ui){
  const v=ui.view,o=ui.options
  return heading('Настройки')+
    '<div class="quick options displayActions">'+btn('screen','screen','Во весь экран (F)','soft','Полный экран',17)+btn('stats','speed','Показать статистику','soft','Кадры/с',17)+'</div>'+
    choices('language','Язык интерфейса',{ru:'Русский',en:'English'},language)+
    choices('quality','Детализация',{0:'Базовая',1:'Высокая',2:'Ультра'},o.quality)+
    choices('adaptive','Разрешение 3D',{on:'Авто',off:'Фиксированное'},o.adaptive?'on':'off')+
    choices('traffic','Транспорт',{off:'Выкл.',low:'Меньше',on:'Обычно'},!o.traffic?'off':o.traffic<1?'low':'on')+
    choices('people','Прохожие',{off:'Выкл.',low:'Меньше',on:'Обычно'},!o.people?'off':o.people<1?'low':'on')+
    '<div class="sliders">'+slider('sensitivity','Чувствительность',ui.sensitivity,.3,2.5,.05)+slider('flySpeed','Скорость полёта',ui.player.flySpeed,.25,3,.05)+slider('volume','Громкость',o.volume,0,1,.01)+'</div>'+
    '<div class="quick options">'+btn('hide','view','Скрыть интерфейс (H)','soft','Без панели',17)+btn('home','home','К началу (L)','soft','К началу',17)+'</div>'+
    '<div class="options links">'+btn('help','keyboard','Управление','soft','Управление',17)+btn('about','info','О проекте','soft','О проекте',17)+'</div>'
}
const controls=[
 ['Осмотреться','Зажмите левую кнопку мыши'],['Переместить камеру','Зажмите правую кнопку'],['Приблизить','Колесо мыши'],
 ['Двигаться','W A S D'],['Ускориться','Shift'],['Вверх или прыжок','Space'],['Вниз','C'],['Другой вид','V'],['Вернуть машину на дорогу','Z'],
 ['Поиск','K'],['Карта','M'],['Сохранить вид','B'],['Маршруты','R'],['Снимок','P'],['Время суток','T'],['Погода','G'],['Звук','X'],
 ['Скрыть интерфейс','H'],['Во весь экран','F'],['К началу','L'],['Ориентация на север','N'],['Закрыть','Esc']
]
function help(){
  return heading('Управление')+
    '<p class="copy">Нажмите на дом в городе или выберите точку на карте. На сенсорном экране ведите пальцем для обзора, управляйте движением джойстиком и сведите два пальца, чтобы отдалиться.</p>'+
    '<p class="copy">За рулём ведите руль влево или вправо. Удерживайте газ или R для заднего хода. Нажмите тормоз, чтобы остановиться. Если застряли, нажмите круглую стрелку.</p>'+
    '<div class="keys">'+controls.map(([txt,k])=>'<p><span>'+txt+'</span>'+(k.length<=7?'<span>'+k.split(' ').map(a=>'<kbd>'+a+'</kbd>').join('')+'</span>':'<small>'+k+'</small>')+'</p>').join('')+'</div>'+
    smallTitle('Режимы')+Object.values(modes).map(m=>'<div class="modeHelp">'+icon(m.icon,20)+'<span><strong>'+m.label+'</strong><small>'+m.hint+'</small></span><kbd>'+m.key+'</kbd></div>').join('')+
    btn('about','info','О проекте','soft full','О проекте',17)
}
function screenHelp(){
  return heading('Полный экран')+
    '<p class="copy">В этом окне браузер не разрешил перейти в полный экран. Можно открыть игру с домашнего экрана телефона.</p>'+
    smallTitle('iPhone и iPad')+
    '<p class="copy">В Safari нажмите «Поделиться», затем «На экран Домой». Если есть переключатель «Открывать как веб-приложение», включите его. Запустите игру с нового значка.</p>'+
    smallTitle('Android')+
    '<p class="copy">Откройте игру в Chrome. В меню ⋮ выберите «Установить и создать ярлык», затем «Установить», если этот пункт доступен. Откройте игру с нового значка.</p>'+
    btn('escape','check','Понятно','soft full','Понятно',17)
}
function about(){
  return heading('Пермь на Каме')+`<div class="about">
    <p>Интерактивная прогулка по семи районам и окрестностям Перми. Закладки и настройки сохраняются в этом браузере. Через форму обратной связи можно отправить команде координаты и снимок игры.</p>
    <h3>Из чего собран город</h3>
    <p>По контурам зданий, улиц, дворов и берегов программа строит объёмную модель. В городской черте представлено 66 928 строений. Для 17 642 из них указана высота или этажность. Остальные высоты рассчитаны приблизительно.</p>
    <p>Архитектурные детали, вывески и цвет фасадов воссозданы художественно. Микрорайоны отмечены ориентировочно. Люди, транспорт, погода и время суток смоделированы. Расписание транспорта условное.</p>
    <h3>Данные и материалы</h3>
    <p>Карта и адреса © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>, ODbL 1.0. Выгрузка OSM France, декабрь 2026 г.</p>
    <p>Рельеф по Copernicus DEM GLO-30. Contains modified Copernicus Sentinel data 2025. Небо и материалы — <a href="https://polyhaven.com/license" target="_blank" rel="noopener noreferrer">Poly Haven</a>, CC0.</p>
    <p>Приложение использует Three.js, fflate, шрифты Manrope и IBM Plex Mono. <a href="./licenses/data.txt" target="_blank" rel="noopener noreferrer">Данные и лицензии</a> · <a href="https://github.com/artemichi59/perm-map" target="_blank" rel="noopener noreferrer">Код проекта</a></p><p>Идея прогулки родилась после знакомства с <a href="https://ptikh.net/spb" target="_blank" rel="noopener noreferrer">Петербургом Петра Тихомирова</a>.</p>
    </div>`+btn('help','keyboard','Управление','soft full','Управление',17)
}
export function panel(ui,type){
  const p=$('panel')
  const pos=p.hidden||!p.classList.contains(type)?0:p.scrollTop
  p.hidden=false
  p.className=type
  p.innerHTML=type==='climate'?weather(ui.view,ui.options.cycle):type==='help'?help():type==='about'?about():type==='screenHelp'?screenHelp():settings(ui)
  fixedLabels(p)
  if(type==='settings')ui.syncScreen()
  p.setAttribute('aria-label',p.querySelector('h2').textContent)
  p.scrollTop=pos;p.querySelector('.close').focus({preventScroll:true})
}
