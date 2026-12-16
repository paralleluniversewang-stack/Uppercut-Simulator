import {Group} from 'three'

// The alley walls follow the town grid. Only the keep and its timber
// porch turn through 45 degrees. Pivot at the outside corner where the
// covered crossing meets the fish court, so the gallery stays connected.
const c=Math.SQRT1_2,s=c
export const keepAngle=Math.PI/4
export const galleryJoin=50.3
export const keepBase=galleryJoin-7*c,keepZ=17.5-24*c
export function toGarden([x,z,...rest]){
  return [keepBase+c*(x-53)+s*(z-2),keepZ+c*(z-2)-s*(x-53),...rest]
}
export function toKeep(x,z){
  return [53+c*(x-keepBase)-s*(z-keepZ),2+s*(x-keepBase)+c*(z-keepZ)]
}
// Local timber dimensions are slightly compressed vertically. Give the pit
// its own datum: at the bridge the bottom and the tatami differ by 3.07 m.
// Keep the garden paving and the pit floor at the same world heights as
// before. Only the upper storeys rise to clear the two full flights.
const rise=.84, pitFloor=.22
export const nave={low:-.54, court:3.12,deck:3.66,bridge:4.34,rear:4.56,high:7.26,lintel:7.94}
export const height=y=>pitFloor+(y-nave.low)*rise
export const gravel=nave.low+(.86-pitFloor)/rise
export const galleryFloor=5.82,innerLanding=6.54
export const galleryHeight=height(galleryFloor)
export const pit={turn:1.066, edge:61.3,back:63.84,near:4.26,corner:6.56,top:9.86,
  wall:11.53,door:[57.074,59.506],stairEnd:57.286,lockerTurn:1.52}
// The balcony, the lower alcove and the screened flight have different
// setbacks. Keep the upper floor and stair on a common centre line.
export const rightWing={
  edge:7.08,wall:11.92,lower:9.34,alcove:65.512,start:58.56,end:68.584,
  flightStart:74.025,flightLeft:9.39,flightRight:11.777,
  door:[62.13,64.87], landingStart:62.016,landingEnd:64.971,
}
// The two lamps stand just in front of the point, not in its centre.
export const pointB={x:67.49,z:2,side:6.68,lamps:62.721,offset:2.01}
export const cliff={foot:2.90,deck:4.24,landing:5.82,sideDoor:70.09,doorWidth:2.404,abutment:55.86,
  tunnel:[56.559,59.239],upper:[56.391,59.337],sill:-10.43}
// Both outer walls are straight along the alley. The planks at the
// back of the house meet its blind end at a mitre, not a stone terrace.
export const windowBay={west:26.38,east:34.9,north:-10.26,south:-2.55}
export const lane={west:22.45,east:windowBay.west,top:2.98,low:.86,
  rear:windowBay.north,front:-3.73,steps:11,run:3.465,teaDoor:-8.625,exit:-6.812}
export const gardenEdge=toGarden([55.83,-2.784])[0]
export const plankEnd=v=>53+(windowBay.east-keepBase)/c-(v-2)
// Move one completed assembly together with all its solids, light pools,
// labels and ornaments. Floor fills keep their original ground datum.
export function shiftPart(t,solids,dy,build,name){
  t.batch()
  const first=solids.length,offset=t.group.children.length
  build()
  t.batch(name)
  for(const node of t.group.children.slice(offset))node.position.y+=dy
  for(const b of solids.slice(first)){
    b.h+=dy
    if(b.base)b.base+=dy
  }
}
export function keepLocation([x,z,yaw,pitch,level],spawns){
  return {start:toGarden([x,z,yaw+keepAngle,pitch,height(level)]),
    spawns:spawns.map(([x,z,y])=>toGarden([x,z,height(y)]))}
}
export function placeKeep(group,solids,construct){
  const scale=rise,base=height(0)
  const offset=group.children.length,first=solids.length
  construct()
  const wing=new Group()
  wing.name='天守阁'
  wing.scale.y=scale
  const [x,z]=toGarden([0,0])
  wing.position.set(x,base,z)
  wing.rotation.y=keepAngle
  for(const node of group.children.slice(offset))wing.add(node)
  group.add(wing)
  for(const box of solids.slice(first)){
    box.h=base+box.h*scale
    if(box.base)box.base=base+box.base*scale
    const [x,z]=toGarden([box.x,box.z])
    const cos=box.cos??1,sin=box.sin??0
    Object.assign(box,{x,z,cos:c*cos-s*sin,sin:s*cos+c*sin})
  }
}
export function inKeep(x,z){
  const [u,v]=toKeep(x,z)
  if(x>=gardenEdge&&x<=galleryJoin&&z>=6.8&&z<=17.5)return true
  if(x>=windowBay.east&&u<=56&&v>=-13&&v< -4.8)return true
  if(x>=29.5&&z>=17.44&&z<=24.35&&x<=56)return true
  if(u>=45.36&&u<=57.82&&v>=17.5&&v<=25.63)return true
  if(u>=58.2&&u<=71.5&&v>=-16.35&&v<=-13)return true
  if(u>=55.4&&u<56&&v>=-6.91&&v<=-4.11)return true
  if(u>=44.5&&u<56)return v>=-4.8&&v<=17.7
  if(u>=56&&u<71.5)return v>=-13&&v<=17.7
  return u>=71.5&&u<=92.15&&v>=-8.2&&v<=(u<79?17.7:12.2)
}
