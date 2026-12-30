// Local coordinates in the Kirov embankment frame, +v faces the Kama.
export const stoneY=11.84,axis=-141.36,monumentStair=-149.81
export const memorialRuns=[[0,12],[4.17,12],[8.34,12],[12.51,11]],tread=.284
export function memorialObstacle(u,v,r){
  if(u< -167||u> -117||v< -106||v>8)return false
  // Vehicle plinth, relief, commemorative stone and eternal flame.
  if(Math.abs(u+151.27)<4.84+r&&Math.abs(v+74.17)<2.81+r)return true
  if(Math.abs(u+123.96)<1.84+r&&Math.abs(v+78)<11.44+r)return true
  if(Math.hypot(u+159.1,v+99.7)<.835+r||Math.hypot(u-axis,v+75.98)<.804+r)return true
  if(Math.abs(u-axis-.79)<2.54+r&&Math.abs(v+14.38)<1.53+r)return true
  if(u>=-157.14-r&&u<=-125.8+r&&Math.abs(v+9.62)<.174+r)return Math.abs(u-monumentStair)>=2.32-r
  if(v>=-9.62-r&&v<=5.94+r&&Math.abs(Math.abs(u-monumentStair)-2.36)<.133+r)return true
  return false
}
export function memorialBase(u,v,h,blend){
  const w=blend((u+173)/16)*blend((-110-u)/16)*blend((v+65)/29)
  const top=stoneY+(12.99-stoneY)*blend((-v-20)/42)
  const shore=top+(4.32-top)*blend((v+9.62)/15.74)
  return h+(shore-h)*w
}
export function memorialPad(u,v){
  return v>=-9.62&&v<=6.12&&Math.abs(u-monumentStair)<2.439
}
