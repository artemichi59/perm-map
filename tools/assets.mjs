// Pack CC0 textures, satellite-derived terrain weights and offline type into the local build.
import fs from 'node:fs'
import sharp from 'sharp'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { FloatType } from 'three'
const r = name => fs.readFileSync('raw/'+name)
const save = (name,data) => fs.writeFileSync('public/'+name,data)
const uri = buf=>'data:image/webp;base64,'+buf.toString('base64')
const skies={}
const assets={materials:[]}
for (let [name,target] of Object.entries({amber:.66, sunset:.63, blue:.67, clouds:.66, dawn:.66, night:.15, twilight:.49})) {
  const buf=r(name+'.hdr')
  const {width,height,data}=new HDRLoader().setDataType(FloatType).parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength))
  // Store a half-dome, with reference azimuth and elevation of its brightest texel.
  const out=Buffer.alloc(width*height*1.5)
  let max=0,az=0,el=0
  const samples=[]
  for (let i=0;i<out.length/3;i++) {
    const l=.24*data[i*4]+.7*data[i*4+1]+.06*data[i*4+2]
    if(l>max) {max=l;az=(i%width)/width;el=90-Math.floor(i/width)*180/height}
    if(i%97===0) samples.push(l)
  }
  samples.sort((a,b)=>a-b)
  const median=samples[Math.floor(samples.length*.55)]
  const exposure=target**2.2/((1-target**2.2)*median)
  for(let i=0;i<out.length/3;i++){
    let a=data[i*4]*exposure,b=data[i*4+1]*exposure,c=data[i*4+2]*exposure
    const lum=(a*.24+b*.7+c*.06)
    for (let j=0;j<3;j++) {
      const v=j===0?a:j===1?b:c
      const t=v/(1+(.52*v+.48*lum))
      out[i*3+j]=Math.min(255,Math.round(255*Math.pow(t,1/2.2)))
    }
  }
  console.log(name, 'sun',az,el,'median',median.toFixed(3),'exposure',exposure.toFixed(3))
  const img=await sharp(out,{raw:{width,height:height/2,channels:3}}).webp({quality:90}).toBuffer()
  skies[name]={az,el,src:uri(img)}
  await sharp(img).resize(690).png().toFile('qa/'+name+'.png')
}
for(const m of ['leafy_grass','asphalt_02','brick_pavement_02','gravelly_sand','red_bricks_02','rough_plaster_03','brushed_concrete','bark_brown_02','aerial_grass_rock','snow_02','weathered_brown_planks','pavement_03']){
  const img=sharp(r(m+'.jpg')).resize(512,512)
  const s=await img.stats()
  console.log(m,s.channels.map(c=>c.mean.toFixed(1)).join(' '))
  assets.materials.push(uri(await img.webp({quality:90}).toBuffer()))
}
assets.surface=uri(await sharp(r('surface.rgb'),{raw:{width:3584,height:2624,channels:3}}).webp({quality:96}).toBuffer())
fs.mkdirSync('public/fonts',{recursive:true})
for(let [name,sizes] of [['manrope',[500,700,800]],['ibm-plex-mono',[500]]]){
  for(let style of sizes)for(let subset of ['cyrillic','latin']){
    const file=name+'-'+subset+'-'+style+'-normal.woff2'
    fs.copyFileSync('node_modules/@fontsource/'+name+'/files/'+file, 'public/fonts/'+file)
  }
}
save('assets.js','window.ASSETS='+JSON.stringify({...assets,skies})+';')
