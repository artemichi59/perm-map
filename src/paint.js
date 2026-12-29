import {GRAPHIC} from './mesh'
export const glyphs=[...' АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.,/()№«»!?:+–•—@%&₽#°★=²_']
export const graph=(f,x,y,z,w,h,index,color=0xffffff)=>f.face(x,y,z,w,h,color,GRAPHIC+index*256)
export function print(f,x,y,z,text,h,w,c=0xffffff,lit=false){
  const a=Array.from(String(text).toUpperCase().replaceAll(' ',' '))
  const unit=ch=>'.,!I: '.includes(ch)?.36:'ФМШЩЫЮЖW№'.includes(ch)?.9:.69
  const width=a.reduce((n,ch)=>n+unit(ch),0)
  const step=Math.min(h,w/width)
  let k=x-width*step*.5
  for(const ch of a){
    const i=glyphs.indexOf(ch),s=unit(ch)
    if(i>0){
      const xx=i%32,yy=Math.floor(i/32)
      f.face(k+s*step*.5,y,z,step,h,c,lit?53:52,[xx/32,(57+yy)/64,(xx+1)/32,(56+yy)/64])
    }
    k+=s*step
  }
}
