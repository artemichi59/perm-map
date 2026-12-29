import {button} from './icons'
import {tr} from './i18n'

// For commands only. Use the plain button helper for place names.
export function btn(key,ico,title,cl='',label='',size){
  return button(key,ico,tr(title),cl,tr(label),size)
}
