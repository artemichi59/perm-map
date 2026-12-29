// Local +X is the direction of travel and +Z the boarding side.
// length, width and distance between bogie pivots in metres.
export const stock={
  '452':[15.1,2.55,7.5],
  '061':[15.62,2.5,7.35],
  '5865':[11.46,2.50,6.72],middle:[10.18,2.5,6.07],reverse:[11.46,2.5,6.72],
  '5876':[16.71,2.51,8.08],
  express:[25.4,3.46,17.23],coach:[23.9,3.46,17.23],rear:[25.4,3.46,17.23],
  loco:[16.53,3.13,8.85],booster:[16.53,3.13,8.85],
  tank:[12.27,3.06,7.8],gondola:[13.37,3.04,8.65],container:[14.23,3.03,9.74]
}
export const captions={
  '452':'ВЛ-1 · 452','061':'Вагон 061','5865':'Лев · 5865','5876':'Львёнок · 5876',
  express:'Электропоезд',freight:'Грузовой поезд'
}
export const consist={
  '452':['452'],'061':['061'],'5865':['5865','middle','reverse'],'5876':['5876'],
  express:['express','coach','coach','coach','rear'],
  freight:['loco','booster','gondola','gondola','tank','tank','tank','container','container','gondola','gondola','tank','container']
}
export const carsFor=(train,winter)=>train?['express','freight']:winter?['452','061','5865','5876']:['452','061','5865']
export const railColors=[0x476a5d,0x395952,0x983d30,0x556d86,0x3e7380,0x733b30,0x42576c,0x796753]
export const deckHeight=.184
export const LED=67,RAILGLASS=68,GLITTER=69,PAINT=70,DOOR=71,DOORGLASS=72,TRAMGLASS=73
