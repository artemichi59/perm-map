export const full=d=>!!(d.fullscreenElement||d.webkitFullscreenElement)
// Keep the request in the original activation event. On older WebKit the
// method returns void and the result arrives via webkitfullscreenchange.
export async function toggleFullscreen(d){
  if(full(d)){
    const exit=d.fullscreenElement?d.exitFullscreen:d.webkitExitFullscreen
    if(!exit)return false
    await exit.call(d)
  }else{
    const root=d.documentElement
    if(root.requestFullscreen&&d.fullscreenEnabled!==false)await root.requestFullscreen({navigationUI:'hide'})
    else if(root.webkitRequestFullscreen&&d.webkitFullscreenEnabled!==false)await root.webkitRequestFullscreen()
    else return false
  }
  return true
}
