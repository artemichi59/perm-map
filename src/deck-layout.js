// OSM gives centre lines. A few paths along the rail viaducts fall inside
// the default road widths. Reconcile shared endpoints before generating the
// vertical profiles so that the same paths drive people, search and geometry.
// Keys and values are in map decimetres.
const align=new Map([
  // Karbysheva. The footway crosses the upper road at the north end.
  ['54890,-127825',[54906,-127826]], ['54900,-127721',[54925,-127722]],
  ['54919,-127446',[54941,-127447]], ['54927,-127350',[54933,-127350]],
  // Keep both handrails just outside the corner of Соликамская, 329.
  ['55018,-127168',[54985,-127130]],
  // Svetlogorskaya. Walk behind the traffic barrier, including the merge.
  ['-108267,-46548',[-108262,-46541]], ['-109012,-46139',[-109008,-46132]],
  ['-109049,-46114',[-109043,-46104]], ['-110216,-45489',[-110207,-45466]],
  ['-109696,-45773',[-109684,-45755]], ['-109594,-45825',[-109579,-45807]],
  ['-110467,-45345',[-110456,-45325]]
])
export function alignDeck(w){
  const p=w[4]
  if(w[0]===5&&(p[0]>52700&&p[0]<55500&&p[1]<-125000||p[0]<-106000&&p[0]>-112500&&p[1]<-44800&&p[1]>-47500)){
    for(let i=0;i<p.length;i+=2){
      const fixed=align.get(p[i]+','+p[i+1])
      if(fixed){p[i]=fixed[0];p[i+1]=fixed[1]}
    }
  }
  if(w[0]===1&&w[1]===76&&p[0]<-108000&&p[0]>-110000&&p[1]<-45000&&p[1]>-46700){
    // Two parallel two-lane decks with 6.25–6.5 m between their axes.
    if(p[0]===-108337||p[0]===-109040||p[0]===-109082||p[0]===-109717)w[1]=62
  }
}
