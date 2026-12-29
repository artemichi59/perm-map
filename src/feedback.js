import {esc,icon} from './icons'
import {btn} from './ui-button'
import {tr,language} from './i18n'
import {heading,$} from './shell'
import {when,states,categories,makeId,viewLink} from './view-link'
import {apiOrigin,reportImage,repin,label,staging,sharingOrigin} from './postcard'

const savedKey='perm.inbox.v1'
let memoryKey,persistent=false
function browserKey(create){
  try{memoryKey=localStorage.getItem(savedKey)||memoryKey}catch{}
  if(!/^[0-9a-f]{64}$/.test(memoryKey||'')){
    if(!create)return null
    memoryKey=makeId()+makeId()
  }
  try{localStorage.setItem(savedKey,memoryKey);persistent=localStorage.getItem(savedKey)===memoryKey}catch{}
  return memoryKey
}
async function api(path,data){
  const key=browserKey(true)
  const headers={Authorization:'Bearer '+key}
  if(data)headers['Content-Type']='application/json'
  const ctl=new AbortController(),cancel=setTimeout(()=>ctl.abort(),22000)
  try{
    const res=await fetch(apiOrigin+'/api/'+path,{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined,credentials:'omit',signal:ctl.signal})
    if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Обратная связь доступна в онлайн-версии игры.')
    const result=await res.json()
    if(!res.ok)throw Error(result.error||'Запрос не выполнен.')
    return result
  }catch(e){
    if(e.name==='AbortError'||e instanceof TypeError)throw Error('Нет связи с сервером. Проверьте интернет и повторите попытку.')
    throw e
  }finally{clearTimeout(cancel)}
}
function badge(on){
  const b=document.querySelector('.feedbackButton')
  b?.classList.toggle('hasMail',on)
  if(b)b.title=tr(on?'Есть новый ответ':'Поправка или отзыв')
}
export function checkInbox(){
  if(!browserKey(false))return
  api('unread').then(r=>badge(r.unread)).catch(()=>{})
}
function title(){
  return heading('Обратная связь')+'<div class="inboxTabs">'+btn('mail:new','plus','Новое сообщение','','Написать',16)+btn('mail:mine','feedback','Мои сообщения','','Мои сообщения',16)+'</div><div id="mailBody"></div>'
}
const message=(body,admin,created)=>'<article class="note '+(admin?'author':'')+'"><small>'+(admin?tr('Команда проекта'):tr('Вы'))+' · '+when(created,language)+'</small><p>'+esc(body)+'</p></article>'

export function composeReport(ui,shot){
  const panel=$('panel')
  panel.setAttribute('aria-label',tr('Обратная связь'))
  panel.innerHTML=title()
  const el=$('mailBody')
  let draft='',category='map',attach=true,requestId=makeId(),ticket=0,thread=0,offset=0
  const current=n=>el.isConnected&&ui.modal==='report'&&n===ticket
  function tab(isNew){
    panel.querySelectorAll('.inboxTabs button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.action==='mail:new')===isNew)))
    panel.scrollTop=0
    return ++ticket
  }
  function preview(){
    $('mailShot').src=reportImage(shot)
    $('mailLocation').innerHTML=label(shot)
  }
  function write(){
    tab(true)
    browserKey(true)
    el.innerHTML=`
      <div id="mailLocation"></div>
      <div class="reportShot"><img id="mailShot" alt="${tr('Снимок игры. Нажмите, чтобы указать точку')}"><span>${tr('Нажмите на снимок, чтобы поставить метку')}</span></div>
      <label class="switchPhoto"><input id="attach" type="checkbox" ${attach?'checked':''}>${tr('Приложить снимок игры')}</label>
      <div class="pills reportTypes">${Object.entries(categories).map(([k,v])=>'<button data-action="mail:category-'+k+'" aria-pressed="'+(k===category)+'">'+tr(v)+'</button>').join('')}</div>
      <textarea id="comment" maxlength="2000" rows="3" aria-label="${tr('Ваше сообщение')}" placeholder="${tr('Что здесь стоит изменить?')}"></textarea>
      <p class="privacy">${staging?tr('Тестовая версия.')+' ':''}${tr('Команда проекта увидит текст, точку, ракурс и выбранный снимок. Не указывайте личные данные. Ответ придёт в «Мои сообщения» в этом браузере. Переписка хранится до 180 дней после последнего изменения.')}</p>
      ${persistent?'':'<p class="warn">'+tr('Хранилище браузера недоступно. Ответы сохранятся только до перезагрузки.')+'</p>'}
      <p id="mailError" role="alert"></p>${btn('mail:send','send','Отправить сообщение','action full','Отправить',17)}`
    const field=$('comment'),send=el.querySelector('[data-action="mail:send"]')
    field.value=draft
    field.oninput=()=>{draft=field.value;send.disabled=!draft.trim()}
    field.oninput()
    $('attach').onchange=e=>{attach=e.target.checked}
    $('mailShot').onclick=e=>{if(repin(ui,shot,e))preview()}
    try{preview()}catch(e){$('mailError').textContent=tr(e.message);attach=$('attach').checked=false}
    if(!matchMedia('(pointer:coarse)').matches)field.focus({preventScroll:true})
  }
  async function list(){
    const token=tab(false)
    el.innerHTML='<p class="emptyMail">'+tr('Загружаем переписку…')+'</p>'
    try{
      const data=browserKey(false)?await api('reports?offset='+offset):{items:[]}
      if(!current(token))return
      if(!data.items.length&&!offset){
        el.innerHTML='<div class="emptyMail">'+icon('feedback',34)+'<h3>'+tr('Пока нет сообщений')+'</h3><p>'+tr('Здесь появятся ваши обращения и ответы команды. Открывайте их в этом же браузере.')+'</p>'+btn('mail:new','plus','Написать','soft full','Написать',17)+'</div>'
        return
      }
      el.innerHTML=data.items.map(r=>`<button class="mailRow" data-action="mail:open-${r.id}"><div><strong>${esc(r.place)}</strong><small>${when(r.updated,language)}</small></div><span>${esc(r.message)}</span><small class="${r.seen_by_owner?'':'fresh'}">${r.seen_by_owner?tr(states[r.status]):tr('Новый ответ')} · № ${r.id}</small></button>`).join('')+
        '<div class="shareRow">'+(offset?btn('mail:prev','back','Назад','soft','Назад',17):'')+(data.more?btn('mail:next','right','Далее','soft','Далее',17):'')+'</div>'
    }catch(e){if(current(token))el.innerHTML='<p class="emptyMail">'+esc(tr(e.message))+'</p>'+btn('mail:mine','','Повторить','soft full','Повторить')}
  }
  async function conversation(id,sent=false){
    const token=tab(false)
    thread=id
    el.innerHTML='<p class="emptyMail">'+tr('Загружаем сообщение…')+'</p>'
    try{
      const {report:r,replies}=await api('reports/'+id)
      if(!current(token))return
      if(!r.seen_by_owner)api('reports/'+id+'/read',{}).then(checkInbox).catch(()=>{})
      el.innerHTML=`
        ${sent?'<div class="accepted">'+icon('check',19)+''+tr('Отправлено. Ответ появится здесь.')+'</div>':''}
        <div class="conversationHead">${btn('mail:mine','back','Все сообщения','close','',20)}<div><strong>${esc(r.place)}</strong><small>№ ${id} · ${tr(states[r.status])}</small></div><a href="${esc(viewLink(sharingOrigin,r.view))}" target="_blank" rel="noopener noreferrer" aria-label="${tr('Открыть место')}" title="${tr('Открыть место')}">${icon('pin',20)}</a></div>
        ${r.has_image?'<img hidden id="myShot" alt="'+tr('Приложенный снимок игры')+'">':''}
        <div class="mailNotes">${message(r.message,false,r.created)}${replies.map(m=>message(m.message,m.admin,m.created)).join('')}</div>
        <textarea id="replyText" maxlength="2000" rows="2" aria-label="${tr('Ваш ответ')}" placeholder="${tr('Добавить уточнение')}"></textarea><p id="mailError" role="alert"></p>
        ${btn('mail:reply','send','Ответить','action full','Ответить',17)}`
      const field=$('replyText'),send=el.querySelector('[data-action="mail:reply"]')
      field.oninput=()=>{send.disabled=!field.value.trim()};field.oninput()
      const notes=el.querySelector('.mailNotes')
      notes.scrollTop=notes.scrollHeight
      if(r.has_image){
        const img=$('myShot')
        fetch(apiOrigin+'/api/reports/'+id+'/image',{headers:{Authorization:'Bearer '+browserKey(false)},credentials:'omit'}).then(res=>res.ok?res.blob():null).then(b=>{
          if(!b||!current(token))return
          const url=URL.createObjectURL(b)
          img.onload=img.onerror=()=>URL.revokeObjectURL(url)
          img.src=url;img.hidden=false
        }).catch(()=>{})
      }
    }catch(e){if(current(token))el.innerHTML='<p class="emptyMail">'+(sent?tr('Отправлено.')+' ':'')+esc(tr(e.message))+'</p>'+btn('mail:mine','','Все сообщения','soft full','Все сообщения')}
  }
  async function submit(reply){
    const field=$(reply?'replyText':'comment')
    if(!field||!field.value.trim()||field.disabled)return
    const token=ticket,buttons=[...el.querySelectorAll('button'),...panel.querySelectorAll('.inboxTabs button')],enabled=buttons.filter(b=>!b.disabled)
    field.disabled=true;enabled.forEach(b=>b.disabled=true)
    const error=$('mailError')
    error.textContent=tr('Отправляем…')
    const payload={requestId,message:field.value.trim()}
    try{
      if(!reply)Object.assign(payload,{place:shot.place,district:shot.district,view:shot.view,image:attach?reportImage(shot):null,category})
      const {id}=await api(reply?'reports/'+thread+'/reply':'reports',payload)
      requestId=makeId()
      if(!reply)draft=''
      if(current(token))conversation(id,true)
      else ui.toast('Сообщение отправлено')
    }catch(e){if(current(token))error.textContent=tr(e.message);else ui.toast(e.message)}
    finally{field.disabled=false;enabled.forEach(b=>b.disabled=false)}
  }
  write()
  return a=>{
    if(a==='new')write()
    else if(a==='mine'){offset=0;list()}
    else if(a==='prev'||a==='next'){offset=Math.max(0,offset+(a==='next'?30:-30));list()}
    else if(a.startsWith('open-'))conversation(+a.slice(5))
    else if(a.startsWith('category-')){
      category=a.slice(9)
      el.querySelectorAll('.reportTypes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action==='mail:'+a)))
    }
    else if(a==='send'||a==='reply')submit(a==='reply')
  }
}
