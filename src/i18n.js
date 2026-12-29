// UI copy only. Names, addresses, signs and player messages never pass through
// this table. Russian doubles as the fallback when storage is unavailable.
import en from './en.json' with {type:'json'}
export let language='ru'
try{if(typeof window!=='undefined'&&localStorage.getItem('perm1.language')==='en')language='en'}catch{}
export function tr(s){
  return language==='en'&&Object.hasOwn(en,s)?en[s]:s
}
export function setLanguage(code){
  language=code==='en'?'en':'ru'
  try{localStorage.setItem('perm1.language',language)}catch{}
  applyLanguage()
}
export function applyLanguage(){
  document.documentElement.lang=language
  document.title=tr('Пермь · Город на Каме')
  document.getElementById('view')?.setAttribute('aria-label',tr('Трёхмерная модель Перми'))
}
// Capture only the controls in the empty shell. Subsequent map results, locations,
// player text and the animated canvas stay intact when the language changes.
export function fixedLabels(root){
  const labels=[]
  function record(node){
    const original=node.nodeValue,key=original.trim()
    if(Object.hasOwn(en,key))labels.push(()=>{node.nodeValue=original.replace(key,tr(key))})
  }
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT)
  let el=root
  do{
    if(el.nodeType===Node.TEXT_NODE)record(el)
    else for(const attr of ['aria-label','title','placeholder','alt']){
      const a=el.getAttributeNode(attr)
      if(a)record(a)
    }
  }while((el=walker.nextNode()))
  const update=()=>{for(const f of labels)f()}
  update()
  return update
}
export function stops(n){
  if(language==='en')return n+(n===1?' stop':' stops')
  const plural=new Intl.PluralRules('ru').select(n)
  return n+(plural==='one'?' остановка':plural==='few'?' остановки':' остановок')
}
export function countPlaces(n){
  if(language==='en')return n+(n===1?' place':' places')
  const plural=new Intl.PluralRules('ru').select(n)
  return n+(plural==='one'?' место':plural==='few'?' места':' мест')
}
