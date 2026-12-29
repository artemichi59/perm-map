import {icon,esc} from './icons'
import {states,categories,makeId,viewLink,coordinates,mapsLink,when} from './view-link'

const $=id=>document.getElementById(id)
const app=$('app'),test=location.host.startsWith('perm-map-test.')||location.hostname==='127.0.0.1'
const brand='<a class="brand" href="/" target="_blank" rel="noopener">'+icon('logo',29)+'Пермь</a><span class="channel">'+(test?'Тестовая версия':'Город на Каме')+'</span>'
const filters={all:'Все',unread:'Непрочитанные',new:'Новые',progress:'В работе',done:'Готово',archived:'Архив'}
let active='all',current=0,offset=0,sequence=0,selected=0,imageURL,timer,searchTimer,lastList,currentData
const drafts=new Map()
const ask=(msg)=>{
  $('toast').textContent=msg;$('toast').hidden=false
  clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3300)
}
const btn=(action,ico,title,cls='')=>'<button class="'+cls+'" data-do="'+action+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+icon(ico,18)+'</button>'
async function call(path,body,method=body?'POST':'GET'){
  const headers={'X-Perm-Admin':'1'}
  if(body&&!(body instanceof URLSearchParams)){
    headers['Content-Type']='application/json'
    body=JSON.stringify(body)
  }
  const res=await fetch('/api/'+path,{method,body,headers,cache:'no-store',credentials:'same-origin'})
  if(res.status===401){
    login(path==='login'?'Проверьте ключ доступа.':'')
    return
  }
  if(!res.ok)throw Error((await res.json().catch(()=>null))?.error||'Сервис временно недоступен')
  return path.endsWith('/image')?res.blob():res.json()
}
function releasePhoto(){
  $('zoom').close();$('zoom').querySelector('img').removeAttribute('src')
  if(imageURL)URL.revokeObjectURL(imageURL)
  imageURL=null
}
function login(error=''){
  current=0;selected++;sequence++;lastList=currentData=null;drafts.clear();releasePhoto()
  app.className='entry'
  app.innerHTML=`<section class="login">
    <div class="sky"><div class="logo">${brand}</div><small>© OpenStreetMap contributors</small></div>
    <form id="access">
      <h1>Обращения игроков</h1>
      <p>Откройте личный файл входа или укажите ключ администратора.</p>
      <label for="key">Ключ доступа</label>
      <input type="password" name="key" id="key" autocomplete="current-password" required placeholder="Введите ключ">
      <p class="error" role="alert">${esc(error|| (location.search.includes('error')?'Проверьте ключ доступа.':''))}</p>
      <button class="primary">Войти ${icon('arrow',18)}</button>
    </form></section>`
  app.ariaBusy='false'
  $('access').onsubmit=async e=>{
    e.preventDefault()
    try{
      const params=new URLSearchParams({key:$('key').value.trim()})
      $('key').value=''
      if(await call('login',params))await init()
    }catch(e){ask(e.message)}
  }
}
function shell(){
  app.className='inbox'
  app.innerHTML=`<header><div class="logo">${brand}</div><nav><a href="/" target="_blank" rel="noopener">${icon('fly',17)} В город</a>${btn('logout','arrow','Выйти')}</nav></header>
    <aside>
      <div class="inboxHead"><h1>Обращения</h1>${btn('refresh','refresh','Обновить список')}</div>
      <div class="search">${icon('search',18)}<input type="search" id="q" placeholder="Место, текст или номер" aria-label="Поиск по обращениям"></div>
      <div id="filters"></div>
      <div id="list"></div>
      <div class="page" id="pager"></div>
    </aside>
    <section id="thread" aria-live="polite"></section>`
  $('q').oninput=()=>{
    offset=0;clearTimeout(searchTimer)
    searchTimer=setTimeout(()=>update().catch(e=>ask(e.message)),250)
  }
  app.ariaBusy='false'
}
function counters(rows){
  const total={all:0,unread:0}
  for(const r of rows){total.all+=r.n;total[r.status]=r.n;total.unread+=r.unread}
  $('filters').innerHTML=Object.entries(filters).map(([name,label])=>
    '<button data-do="filter" data-key="'+name+'" aria-pressed="'+(active===name)+'">'+label+' <b>'+(total[name]||0)+'</b></button>').join('')
}
function renderList(data){
  lastList=data
  counters(data.counts)
  $('list').innerHTML=data.items.map(r=>`
    <button data-do="select" data-id="${r.id}" class="item" aria-pressed="${r.id===current}">
      <div><small>${r.seen_by_admin?'':'<i></i>'}№ ${r.id} · ${categories[r.category]}</small><time>${when(r.updated)}</time></div>
      <strong>${esc(r.place)}</strong><p>${esc(r.message)}</p>
      <div><span class="status ${r.status}">${states[r.status]}</span>${r.has_image?icon('camera',15):''}</div>
    </button>`).join('')||'<p class="muted">'+($('q').value||active!=='all'?'Подходящих обращений нет':'Пока нет обращений')+'</p>'
  $('pager').innerHTML=(offset||data.more)?btn('prev','back','Предыдущая страница')+'<span>Страница '+(offset/30+1)+'</span>'+btn('next','right','Следующая страница'):''
  if($('pager').firstChild){$('pager').firstChild.disabled=!offset;$('pager').lastChild.disabled=!data.more}
}
function placeholder(empty){
  selected++;current=0;currentData=null;releasePhoto()
  app.classList.remove('reading')
  $('thread').innerHTML='<section class="placeholder"><div>'+icon(empty?'feedback':'pin',33)+'</div><h2>'+(empty?'Здесь появятся отзывы':'Выберите обращение')+'</h2><p>'+(empty?'Игроки могут отметить место на снимке и прислать поправку прямо из игры.':'Вы увидите снимок, точку на карте и переписку с игроком.')+'</p><a href="/" target="_blank" rel="noopener">Открыть город '+icon('arrow',16)+'</a></section>'
}
async function update(reselect=true){
  const token=++sequence
  const params=new URLSearchParams({status:active,q:$('q').value.trim(),offset})
  const data=await call('reports?'+params)
  if(!data||token!==sequence)return
  if(!data.items.length&&offset){offset-=30;return update(reselect)}
  if(reselect&&!data.items.some(r=>r.id===current))placeholder(!data.items.length&&!$('q').value&&active==='all')
  renderList(data)
}
const line=(m,admin)=>`<article class="${admin?'mine':''}"><strong>${admin?'Вы':'Игрок'}</strong><time>${when(m.created)}</time><p>${esc(m.message)}</p></article>`
function show(r,replies){
  const point=coordinates(r.view.point)
  const url=viewLink(location.origin,r.view)
  const note=$('thread')
  currentData=r
  note.innerHTML=`
    <div class="title">
      ${btn('back','back','Вернуться','back')}
      <div><small>№ ${r.id} · ${categories[r.category]} · ${esc(r.district)}</small><h2>${esc(r.place)}</h2></div>
      <select id="status" aria-label="Статус обращения">${Object.entries(states).map(([k,v])=>'<option value="'+k+'" '+(k===r.status?'selected':'')+'>'+v+'</option>').join('')}</select>
      ${r.status==='archived'?btn('delete','trash','Удалить навсегда','danger'):''}
    </div>
    <div id="scroll">
      <section class="context">
        ${r.has_image?'<button id="image" data-do="zoom" disabled title="Развернуть снимок"><span>Загружаем снимок…</span></button>':''}
        <div class="place"><button data-do="copy" title="Скопировать координаты">${icon('pin',17)} ${point} ${icon('copy',15)}</button>
          <div><a href="${esc(mapsLink(...r.view.point))}" target="_blank" rel="noopener noreferrer">Google Maps</a>
          <a href="https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=${encodeURIComponent(point.replace(' ',''))}" target="_blank" rel="noreferrer">Панорама</a>
          <a href="${esc(url)}" class="link" target="_blank" rel="noopener noreferrer">${icon('fly',17)} Ракурс в игре</a></div>
        </div>
      </section>
      <section id="dialogue">${line(r,false)}${replies.map(m=>line(m,m.admin)).join('')}</section>
    </div>
    <form id="response">
      <textarea id="reply" rows="2" maxlength="2000" required aria-label="Ответ игроку" placeholder="Ответить игроку…"></textarea>
      <div><small>Ответ появится в игре</small><button id="submit" class="primary">Ответить ${icon('send',17)}</button></div>
    </form>`
  const reply=$('reply')
  reply.value=drafts.get(r.id)||''
  reply.oninput=()=>{drafts.set(r.id,reply.value);$('submit').disabled=!reply.value.trim()}
  reply.oninput()
  reply.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&reply.value.trim())$('response').requestSubmit()}
  const requestId=makeId()
  $('response').onsubmit=async e=>{
    e.preventDefault()
    if(!reply.value.trim()||reply.disabled)return
    reply.disabled=true;$('submit').disabled=true
    const message=reply.value.trim()
    try{
      if(!await call('reports/'+r.id+'/reply',{message,requestId}))return
      drafts.delete(r.id)
      if(current===r.id)await read(r.id,true)
      await update(false)
      ask('Ответ отправлен')
    }catch(err){ask(err.message)}
    finally{reply.disabled=false;if($('reply')===reply)reply.oninput()}
  }
  $('status').onchange=async e=>{
    const status=e.target.value
    e.target.disabled=true
    try{
      if(!await call('reports/'+r.id+'/status',{status}))return
      if(current===r.id)await read(r.id)
      await update(false)
      ask('Статус изменён')
    }catch(err){ask(err.message);e.target.value=r.status}
    finally{e.target.disabled=false}
  }
}
async function read(id,bottom=false){
  const token=++selected
  current=id
  app.classList.add('reading')
  releasePhoto()
  $('thread').innerHTML='<p class="muted">Загрузка…</p>'
  if(lastList)renderList(lastList)
  const data=await call('reports/'+id)
  if(!data||token!==selected)return
  const r=data.report
  show(r,data.replies)
  if(bottom)$('scroll').scrollTop=$('scroll').scrollHeight
  if(!r.seen_by_admin)call('reports/'+id+'/read',{}).then(()=>{if($('q'))return update(false)}).catch(e=>ask(e.message))
  if(!r.has_image)return
  const photo=await call('reports/'+id+'/image')
  if(!photo||token!==selected)return
  imageURL=URL.createObjectURL(photo)
  const b=$('image')
  b.innerHTML='<img src="'+imageURL+'" alt="Снимок игрока">'+icon('expand',20)
  b.disabled=false
  if(bottom)$('scroll').scrollTop=$('scroll').scrollHeight
}
app.addEventListener('click',async e=>{
  const target=e.target.closest('[data-do]')
  if(!target||target.disabled)return
  const op=target.dataset.do
  try{
    if(op==='select')await read(+target.dataset.id)
    if(op==='filter'){active=target.dataset.key;offset=0;await update()}
    if(op==='prev'||op==='next'){offset=Math.max(0,offset+(op==='prev'?-30:30));await update()}
    if(op==='refresh'){await update(false);if(current)await read(current);ask('Обновлено')}
    if(op==='back'){app.classList.remove('reading');await update()}
    if(op==='copy'){await navigator.clipboard.writeText(coordinates(currentData.view.point));ask('Координаты скопированы')}
    if(op==='zoom'&&imageURL){$('zoom').querySelector('img').src=imageURL;$('zoom').showModal()}
    if(op==='delete'&&currentData?.status==='archived'&&confirm('Удалить обращение № '+current+' вместе со снимком и ответами? Это действие нельзя отменить.')){
      await call('reports/'+current,null,'DELETE')
      if($('list')){placeholder(false);await update()}
    }
    if(op==='logout'){await call('logout',{});login()}
  }catch(e){ask(e.message)}
})
$('zoom').onclick=()=>$('zoom').close()
async function init(){
  try{
    const data=await call('reports')
    if(!data)return
    active='all';offset=0
    shell();placeholder(!data.items.length);renderList(data)
  }catch(e){login(e.message)}
}
init()
