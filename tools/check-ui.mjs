import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {language,tr,setLanguage,stops,countPlaces} from '../src/i18n.js'
import {mapsLink,coordinates,viewLink,states,categories} from '../src/view-link.js'
const storage=new Map()
global.localStorage={setItem:(k,v)=>storage.set(k,v)}
global.document={documentElement:{},getElementById:()=>null}
assert.equal(language,'ru')
assert.equal(stops(4),'4 остановки')
assert.equal(countPlaces(21),'21 место')
setLanguage('en')
assert.equal(document.documentElement.lang,'en')
assert.equal(storage.get('perm1.language'),'en')
assert.equal(tr('Настройки'),'Settings')
assert.equal(stops(3),'3 stops')
assert.equal(countPlaces(1),'1 place')
for(const name of ['Закамская, 2Б','Кировский район','Соборная мечеть','Кама','улица Маршала Рыбалко','Пермь'])assert.equal(tr(name),name)
for(const label of Object.values({...states,...categories}))assert.notEqual(tr(label),label)
const places=readFileSync('src/places.js','utf8').split('const list=[').at(-1).split('export const highlights')[0]
for(const line of places.split('\n').filter(l=>l.trimStart().startsWith("['"))){
  const parts=line.split("'")
  assert.equal(tr(parts[3]),parts[3])
  assert.notEqual(tr(parts.at(-2)),parts.at(-2))
}
const view={pose:[-16289.33,303.95,28.87,-1.15055,-.38708],point:[-16351.97,290.39],light:'gold',weather:'clear',season:'summer',fov:59}
const link=new URL(mapsLink(...view.point))
assert.equal(link.hostname,'www.google.com')
assert.equal(link.searchParams.get('api'),'1')
assert.equal(link.searchParams.get('query'),'57.99739,55.95347')
assert.notEqual(mapsLink(...view.pose),link.href)
assert.equal(coordinates(view.point),'57.99739, 55.95347')
const url=new URL(viewLink('https://example.org',view))
for(const [k,v] of Object.entries({p:view.pose,pin:view.point,light:'gold',weather:'clear',season:'summer',fov:59,cycle:0}))assert.equal(url.searchParams.get(k),String(v))
assert(!new URL(viewLink('https://example.org',view,false)).searchParams.has('pin'))
setLanguage('ru')
assert.equal(tr('Настройки'),'Настройки')
console.log('Settings, bilingual UI, place names, tour hints and coordinate links passed.')

import {DriveInput} from '../src/drive-pad.js'
const pad=new DriveInput()
pad.turn(13,.05)
assert.equal(pad.steer,0)
pad.turn(13,.48)
assert.ok(pad.steer>.1&&pad.steer<.4)
pad.press(21,'gas')
pad.turn(21,-1)
assert.ok(pad.gas===1&&pad.steer>0)
pad.press(21,'brake')
pad.release(21)
assert.ok(pad.braking&&!pad.gas&&pad.steer>0)
pad.release(13)
pad.press(15,'reverse')
assert.ok(!pad.braking&&pad.gas===-1&&!pad.steer)
pad.press(16,'brake')
pad.press(18,'gas')
pad.release(16)
assert.ok(pad.braking&&pad.gas===0)
pad.clear()
assert.ok(!pad.used&&!pad.braking&&pad.gas===0&&pad.held.size===0)
console.log('Independent steering, pedal changes and latched brake passed.')

import {full,toggleFullscreen} from '../src/fullscreen.js'
const d={documentElement:{requestFullscreen:()=>{d.fullscreenElement=d.documentElement}},exitFullscreen:()=>{d.fullscreenElement=null}}
assert.ok(await toggleFullscreen(d)&&full(d))
assert.ok(await toggleFullscreen(d)&&!full(d))
d.fullscreenEnabled=false
assert.equal(await toggleFullscreen(d),false)
d.documentElement.webkitRequestFullscreen=()=>{d.webkitFullscreenElement=d.documentElement}
d.webkitExitFullscreen=()=>{d.webkitFullscreenElement=null}
assert.ok(await toggleFullscreen(d)&&full(d))
assert.ok(await toggleFullscreen(d)&&!full(d))
const manifest=JSON.parse(readFileSync('public/manifest.webmanifest'))
assert.equal(manifest.display,'fullscreen')
for(const {src,sizes} of manifest.icons){
  const png=readFileSync('public/'+src)
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes)
}
console.log('Fullscreen enter / exit, WebKit, fallback and home screen icons passed.')
