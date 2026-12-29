// Camera is always a free view. Moving cars and traffic are not restored from links.
export function viewLink(origin,v,includePoint=true){
  const query=new URLSearchParams({p:v.pose.join(','),fov:v.fov,light:v.light,weather:v.weather,season:v.season,cycle:0})
  if(includePoint&&v.point)query.set('pin',v.point.join(','))
  return origin+'/?'+query.toString().replaceAll('%2C',',')
}
export const coordinates=([x,z])=>(58-z/111378).toFixed(5)+', '+(56.23+x/59133).toFixed(5)
export function mapsLink(x,z){
  const point=coordinates([x,z]).replace(' ','')
  return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(point)
}
export const categories={map:'Поправка',bug:'Ошибка',idea:'Идея',other:'Отзыв'}
export const states={new:'Новое',progress:'В работе',done:'Готово',archived:'В архиве'}
export function makeId(){
  const bytes=crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}
export const when=(t,lang='ru')=>new Date(t).toLocaleString(lang==='en'?'en-GB':'ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
