// Lower Mulyanka, from the confluence to the narrow upstream channel.
// Two mapped islets are independent land polygons, not holes in the
// water relation. The western islet already belongs to the relation.
export const islands=[
  [-6095.9,-637.1,-6066.4,-607.3,-6040.9,-591.7,-6026.7,-602.2,-6019.4,-616,-6021.6,-623.3,-6013.2,-623.7,-6010.3,-636.7,-5998.3,-636.7,-5994.2,-641.8,-6005.2,-651.7,-5996.1,-653.8,-5990.2,-649.1,-5984.4,-650.9,-5991.3,-662.6,-5988.1,-671.7,-6001.9,-673.5,-6008.8,-676.4,-6021.6,-668.4,-6025.6,-678.6,-6038.7,-670.9,-6068.6,-671.7,-6081.3,-668,-6093,-651.3],
  [-5886,755.4,-5883.9,760.3,-5881,760.4,-5880.2,758,-5881.7,755.8]
]
export const floodplain=(u,v)=>u>=-13&&u<=-11&&v>=-3&&v<=4
export const bankGrid={x:-6432,z:-1152,nx:273,nz:881,step:4}
export function backwater(s,contains){
  if(s[0]!==1||s[1]!==-300)return
  s[1]=0
  for(const p of islands)if(contains(s[2],p[0],p[1])){
    if(!s[3])s[3]=[]
    s[3].push(p)
  }
}
