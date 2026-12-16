// Run with node hanamura-walk-check.js. No browser or renderer is needed.
import {Vector3,Raycaster} from 'three'
import {Game} from './game.js'
import {toGarden,plankEnd,windowBay,lane,keepAngle} from './hanamura-layout.js'
import {inside,resolveBody,obstructed,floorHeight} from './field.js'
import {hanamura} from './hanamura.js'

// Build the real map and collision boxes. Only 2D painting is stubbed.
const noop=()=>{}
const gradient=()=>({addColorStop:noop})
globalThis.document={
  createElement(tag){
    if(tag!=='canvas')throw Error('Unexpected element '+tag)
    const ctx=new Proxy({
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      createLinearGradient:gradient,createRadialGradient:gradient
    },{get:(obj,key)=>obj[key]??noop})
    return {getContext:()=>ctx}
  }
}
globalThis.Path2D=class {}
const {field,group}=hanamura()
delete globalThis.Path2D
delete globalThis.document

const dt=1/120
const xyz=p=>p.toArray().map(n=>n.toFixed(3)).join(', ')
let failures=0,total=0
function check(name,fn){
  total++
  try { console.log('PASS',name,fn()) }
  catch(e){ failures++;console.error('FAIL',name,e.message) }
}
function fail(p,message,r=.4,height=1.84){
  const near=field.solids.filter(s=>inside(s,p.x,p.z,r+.08)&&s.h>p.y+.001&&(s.base??0)<p.y+height)
  throw Error(message+' @ ('+xyz(p)+') '+JSON.stringify(near.slice(0,4)))
}
function stand(g,p,r=.4,height=1.84){
  if(!Number.isFinite(p.lengthSq())||!g.onDeck(p))fail(p,'outside map')
  if(p.y>0&&!field.landingSolids.some(s=>inside(s,p.x,p.z)&&Math.abs(p.y-s.h)<1e-5))fail(p,'standing on a wall')
  const probe=p.clone()
  const hit=resolveBody(field.solids,probe,p.y,false,r,height)
  if(hit.blocked||hit.head||!hit.ground||probe.distanceTo(p)>1e-5)
    fail(p,'invalid spawn, resolved to ('+xyz(probe)+')',r,height)
}

const {locations}=field
for(const [name,location] of Object.entries(locations)){
  for(const human of [false,true])check(name+(human?' Ana':' targets'),()=>{
    const g=new Game()
    g.human=human
    g.setField({...field,...location})
    if(g.bots.length!==(human?1:3))throw Error('unexpected target count')
    stand(g,g.p)
    for(const b of g.bots)stand(g,b.p,human ? .32 : .45,human ? 1.72 : 2.1)
    const before=[g.p,...g.bots.map(b=>b.p)].map(p=>p.clone())
    // Only the gravel court at A uses the engine's implicit y=0 ground.
    const missing=before.find(p=>p.y===0&&name!=='a')
    if(missing)fail(missing,'no floor under spawn')
    for(let i=0;i<60;i++)g.step(dt)
    for(const [i,p] of [g.p,...g.bots.map(b=>b.p)].entries()){
      if(p.distanceTo(before[i])>1e-5)fail(p,'body '+i+' moved from ('+xyz(before[i])+')')
    }
    return 'feet y = '+before.map(p=>p.y.toFixed(2)).join(', ')
  })
}

// Each waypoint is [x,z,optional expected floor]. Walk continuously between
// points so a missing stair, an impassable door or a wrong level fails.
function walk(name,points){
  check(name,()=>{
    const [x,z,level]=points[0]
    const g=new Game()
    g.targets=false
    g.setField({...field,start:[x,z,0,0,level]})
    stand(g,g.p)
    g.input('KeyW',true)
    const p=g.p
    let ticks=0
    for(const [tx,tz,y] of points){
      const distance=()=>Math.hypot(tx-p.x,tz-p.z)
      const limit=ticks+Math.ceil((distance()/4+1)/dt)
      while(distance()>.04){
        if(++ticks>limit)fail(p,'stuck going to ['+tx+', '+tz+']')
        g.yaw=Math.atan2(p.x-tx,p.z-tz)
        g.step(dt)
        if(!g.onDeck(p)||p.y<0||!Number.isFinite(p.lengthSq()))fail(p,'fell off map')
      }
      if(y!==undefined&&Math.abs(p.y-y)>.01)fail(p,'expected floor y='+y)
    }
    return (ticks*dt).toFixed(2)+'s, end ('+xyz(p)+')'
  })
}

function origin(name,y=.86){
  const [x,z]=locations[name].start
  return [x,z,y]
}
const street=origin('attack'),gate=origin('a'),tea=origin('tea')
const fork=[27,3.3,.86],point=toGarden([66,2,3.2944]),defense=origin('defense',4.504)
// The approach passes through the gap between the lantern plinths.
const keep=(...path)=>path.map(toGarden)
const back=[point,...keep([67.2,2],[67.2,-4],[80,-4],[80,2],[89.8,2,4.504]),defense]
const main=[street,[-1,58.85],[-8,58.85],[-8,44],[-6.3,41.2],[-6.3,33.01],[-5,22],
  [2.8,22],[2.8,14],gate,[4.35,11.81],[11.24,11.81],[11.24,4.76],
  [18,4.76],origin('garden'),fork,[28,-.85],[37,-.85],[37.07,2.88],[39.5,4],...keep([45,2],[47,2],[53,2,3.748]),origin('b',4.3192),...back]
walk('arcade to dojo',main)
walk('defender return',[...main].reverse())
walk('dojo side exit',[defense,...keep([89.8,2],[80,2],[80,8],[67.2,8],[67.2,2]),point])
const gallery=[fork,[26.62,6.28,.86],[26.62,14.5,5.5624],[32.05,14.5,5.976],[37,14.5,5.5624],
  [46.8,14.5,5.5624],...keep([45.5,14.5],[51,14.5,5.5624],[53.93,14.5,6.1672],[57,14.5,6.1672],[63.448,14.5],[63.448,8.546,6.772])]
const fishEntry=keep([46,14.5,5.5624],[47.375,14.5],[47.375,19,5.5624],[47.375,14.5],[57,14.5,6.1672])
const lowGarden=[fork,[29.78,4.356],[30.547,5.509],[31.573,6.326],[31.947,7.645],[37.18,7.546],[38.41,6.164],[39.45,5.7],[41.04,5.79],[41.71,6.051],[43.635,6.046],[43.991,8.75],
  ...keep([46,8.75],[51.96,8.75,.86])]
const pitStair=keep([57.61,9.24,.22],[58.227,5.41],[62.57,5.41,1.56904],[62.57,10.694,3.2944],[64.64,10.315],[64.64,8.13],[66,8.13],[66,7,3.2944])
// The trench exits at the foot of the open flight, not onto the high landing.
const pointDoor=keep([66.299,-10.215,4.2352],[70.09,-10.43,4.2352],[70.09,-7.76,4.2352],
  [70.09,-4.19,3.2944],[67.2,-4.19],[67.2,2,3.2944])
const lockerAlcove=keep([66.299,-6.94,4.2352],[62.85,-6.94,4.2352])
const pitToCliff=keep([58.254,8.71,.22],[58.254,2],[57.899,-3.26],[57.899,-11.984,3.1096],[59.438,-11.984],[59.438,-13.86],[66.299,-13.86,4.2352],[66.299,-10.215,4.2352])
const cliffUp=keep([66.299,-10.215,4.2352],[65.57,-9.662],[61.233,-9.662,5.5624],[60.472,-11.644],[57.864,-11.644,5.5624],[57.864,-7.39,6.772],[57.43,2,7.3432])
// Walk below the curved span, along the garden and back through the
// separate opening in the stonework without ever using the upper walk.
const underpass=[[32.048,9.15,.86],[32.048,15.06,.86],[32.048,19.13,.86],
  [45.03,19.13,.86],[45.03,14.6,.86],[45.03,9.21,.86]]
const walkout=[[41.04,5.336,.86],[41.04,14.9,5.5624],[36.64,14.91],[26.62,14.91,5.5624],[26.62,4.99,.86]]
const seam=[[46.3,14.5,5.5624],[46.8,16.68],[48.8,16.68,5.5624],[49.92,16.68,5.5624],[49.92,15.36,5.5624],
  ...keep([46.3,14.5,5.5624],[47.375,14.5],[47.375,19,5.5624])]
// Descend both stairs on the far side without teleporting or jumping.
const loft=[[-9.16,32.92,.86],[-21.82,32.92,.86],[-21.82,26.61],[-12,26.61,5.19],
  [-12,37.79,5.19],[-2.87,37.79],[-2.87,33,5.19],[-2.87,37.79],[10.5,37.79,5.19],
  [18.96,37.79,2.25],[18.96,49.55],[9.15,49.55,.86]]
const restaurant=[[9.35,31.65,.86],[4.219,31.65,1.76],[4.219,36.58,1.76],
  [4.219,40.64,.86],[4.219,46.51],[-6.5,46.51,.86]]
const eastBack=[[9.56,29.46,.86],[19.28,29.46,2.25],[19.28,37.84],[19.28,49.54],[9.4,49.54,.86]]
for(const [name,path] of Object.entries({gallery,fishEntry,lowGarden,underpass,walkout,seam,loft,restaurant,eastBack})){
  walk(name,path)
  walk(name+' return',[...path].reverse())
}
const streetRoom=[[-2.87,37.79,5.19],[-2.87,33,5.19],[2.395,33,5.19],[2.395,27.42,5.19]]
walk('gate door to alley',[...streetRoom].reverse())
walk('alley to gate street',[...streetRoom,[2.395,21,.86]])
walk('kitchen',[[-8,49.863,.86],[-13,49.863,1.403],[-8,49.863,.86]])
const shrine=[[33.74,7.2,.86],[33.74,3.29,1],[33.74,-.45,.86]]
walk('garden gazebo',shrine)
walk('garden gazebo reverse',[...shrine].reverse())
for(const side of [-1,1]){
  walk('gazebo off centre '+side,shrine.map(([x,z,y])=>[x+side*.55,z,y]))
}
check('gazebo corner width, lintels and grilles',()=>{
  const ray=(x,y,z)=>({x:33.74+x,y,z:3.29+z})
  for(const side of [-1,1]){
    for(const y of [1.1,2.27,3.089,3.47])for(let i=-22;i<=22;i++){
      const x=i*.1
      const blocked=obstructed(field.solids,ray(x,y,0),ray(x,y,side*3.36))
      if(blocked!==(Math.abs(x)>1.05||y>3.29))throw Error('side '+side+' offset '+x+' at '+y)
    }
    if(!obstructed(field.solids,ray(0,2.29,0),ray(3*side,2.29,0)))throw Error('open shutters')
  }
  return 'centred openings, solid shoulders and closed slats'
})
const statue=keep([54.64,14.5,6.1672],[51.15,14.5,5.5624],[47.375,14.5],[47.375,19],[46.93,21.87,5.5624],[49.71,19.89],[56.64,19.89,6.22096])
walk('fish courtyard',statue)
walk('fish courtyard reverse',[...statue].reverse())
walk('tea to bridge',[tea,[17.1,4.76,.86]])
const teaOut=[tea,[17.1,lane.teaDoor],[24.33,lane.teaDoor,2.98]]
const laneToGarden=[[24.33,-4.6,2.98],[24.33,1.16,.86],[24.33,3.13,.86]]
walk('tea to garden',[...teaOut,...laneToGarden])
walk('garden to tea',[...teaOut,...laneToGarden].reverse())
const laneUp=[[22.115,-12.29],[22.566,-13.805],[24.33,-13.805,.86],[24.33,-9.35,2.98],[24.33,lane.teaDoor,2.98]]
walk('window house end',[...teaOut,...[...laneUp].reverse(),[20.291,-12.29,.86]])
walk('short wooden landing',keep([59.03,-11.98,3.1096],[53.01,-11.98,3.1096],[59.03,-11.98,3.1096]))
const backPath=[[-2.7,-9,.86],[-2.7,-11.29],[2.95,-11.29,.04],[7,-11.99,.04],[12.55,-11.99,.04],[17.12,-12.23,.86],...laneUp,...laneToGarden]
const rearSteps=[[6.27,-11.9,.04],[8.93,-10.44],[8.93,-5.4,.86],[11.5,-5.4,.86]]
const houseDoor=[[32.944,-1.136,.86],[32.944,-4.094,.86],[32.944,-7.624,1.824],[27.548,-7.624,2.98],[27.548,lane.exit,2.98]]
const intoLane=[...houseDoor,[24.33,lane.exit,2.98],...laneToGarden]
const turningStair=[...houseDoor,[27.548,-3.377,4.28],[31.582,-3.377,4.28]]
const windowToTea=[...houseDoor,[24.33,lane.exit,2.98],...[...teaOut].reverse()]
const stoneHouse=[[11.64,5.17,4.45],[11.64,-7.61],[19.22,-7.61,4.45],[19.22,-4.11],[21.38,-4.11,4.45]]
for(const [name,path] of Object.entries({rearSteps,turningStair,intoLane,windowToTea,stoneHouse})){
  walk(name,path)
  walk(name+' return',[...path].reverse())
}
walk('A rear deck direct to garden',backPath)
walk('garden direct to A rear deck',[...backPath].reverse())
const rearWest=[[-2.7,-11.29,.86],[-8.37,-11.29,.04],[-9.39,-11.29,.04],[-9.39,-5.26,.86],[-12.25,-4.1,.86],[-12.25,-9.4,2.75]]
walk('bell west stairs',rearWest)
walk('bell west return',[...rearWest].reverse())
const upperDeck=[[-10.1,70,.86],[-10.1,79,4.21],[-10.1,81.8,4.21],[-1.6,81.8,7.56],[-1.6,78.8,7.56],[-7.8,79.51],[-7.8,68.7],[.4,68.7,7.56]]
walk('arcade upper deck',upperDeck)
walk('arcade down',[...upperDeck].reverse())
walk('arcade loft',[[-10.1,70,.86],[-10.1,79,4.21],[-1,79,4.21]])
const alley=[[-1,67.9,.86],[-11,67.9],[-16.8,67.9],[-16.8,58.85],[-8,58.85,.86]]
walk('west exit to side street',alley)
walk('side street into arcade',[...alley].reverse())
const kitchenDoor=[[-2.54,22,.86],[-2.54,24.98,.86],[-2.54,27.72,1.76],[-2.54,31.65,1.76],[9.23,31.65,.86]]
walk('gate side to dining room',kitchenDoor)
walk('dining room to gate side',[...kitchenDoor].reverse())
walk('dining room to kitchen',[[9.23,31.64,.86],[-2.413,31.64,1.76],[-2.413,37.35,1.76]])
const eastLane=[street,[-1,69],[7.35,69],[7.35,54.6],[9.31,50],[9.23,26,.86],[3.12,25],[3.12,14,.86]]
walk('east exit under walkway',eastLane)
walk('return to east exit',[...eastLane].reverse())
walk('bell tower stairs',[[.18,-1.48,.86],[.18,-5.4],[11.65,-5.4],[11.65,-6.28],
  [13.7,-6.28],[13.7,1.02],[11.65,1.02],[11.65,5.17,4.45]])
walk('defender gallery',keep([75,8,4.504],[77.5,8],[77.5,10.59],[67.21,10.59,6.772],[59.448,10.59,6.772]))
const lintel=keep([50,14.5,5.5624],[54.11,14.5,6.1672],[57.43,14.5,6.1672],[57.43,8.51,6.772],[57.43,2,7.3432],[57.864,-7.12,6.772],[57.864,-11.644,5.5624],[60.472,-11.644,5.5624])
walk('gallery to exterior scaffold',lintel)
walk('scaffold to gallery',[...lintel].reverse())
walk('upper room',keep([57,14.5,6.1672],[63.448,14.5],[63.448,8.546],[63.448,10.59],[77.5,10.59,4.504]))
const balconyTurn=keep([67.8,10.59,6.772],[63.529,10.59],[63.529,14.431],[57.43,14.431,6.1672],[57.43,8.51,6.772],[57.43,2,7.3432])
const cubby=keep([67.684,10.312,3.2944],[64.547,10.312],[64.547,7.74],[66.049,7.74],[66.049,2,3.2944])
const lowerRoom=keep([58.208,8.75,.22],[58.29,10.27],[58.29,12.984],[58.674,13.22],[58.674,14.941],[54.053,14.941,1.9504],[54.357,10.2,3.748],[54.357,2,3.748],[58.327,2,4.3192],[67.3,2,3.2944])
const crossPit=keep([58.29,13.0,.22],[58.29,10.3],[58.227,8.75],[58.227,2,.22],[58.227,-5,.22])
const rearReturn=keep([68.11,7.429,3.2944],[74.89,7.429,4.504],[77.534,7.429],[77.534,10.59],[66.845,10.59,6.772])
for(const [name,path] of Object.entries({balconyTurn,cubby,pitStair,lowerRoom,crossPit,rearReturn,cliffUp,pointDoor,pitExit:[...pitToCliff,...lockerAlcove]})){
  walk(name,path)
  walk(name+' return',[...path].reverse())
}

// A missing collider can make a route pass just as easily as an open door.
for(const [name,x,z,y] of [
  ['gate plaster bay',-2.824,27.4,5.19],['gate plaster end',-3.717,27.4,5.19],
  ['restaurant',0,53,.86],['workshop frontage',3.74,53,.86],['blind corner',1.71,36.1,1.76],
  ['shop side wall',6.39,44.98,.86],['median support',-8.19,37.82,1.03],
  ['closed rear stairs',...toGarden([68,10.65,.22])],['upper stairs screen',...toGarden([72.6,9.15,3.748])],
  ['bell',-2.7,-5.1,.86],['shrine',31.05,3.29,1],['lantern',...toGarden([62.721,-.01,3.2944])],
  ['arcade wall',-5,64,.86],['dojo wall',...toGarden([79,2,3.748])],
  ['plinth',...toGarden([67,2,.86])],['upper wall',...toGarden([67.44,11.92,6.772])],
  ['point foundation',...toGarden([61.45,-3.3,.22])],['enclosed lower stair',...toGarden([60.78,-5.25,.22])],
  ['point door right stud',...toGarden([68.784,-7.52,3.2944])],
  ['point door left stud',...toGarden([71.394,-7.52,3.2944])],
  ['wall beside guardian stair',...toGarden([68.6,8.58,6.772])],
  ['locker room back wall',...toGarden([64,-5.27,4.2352])],['locker room partition',...toGarden([63.55,-8.17,4.2352])],
  ['right alcove divider',...toGarden([64.11,14.86,3.2944])],['shoji partition',...toGarden([55.794,12.45,1.46])],
  ['low wall',...toGarden([62.9,11.53,.22])]
])check(name+' collision',()=>{
  const p={x,y,z}
  if(!resolveBody(field.solids,p,y,false).blocked)throw Error('missing collider at '+[x,y,z])
  return 'blocked'
})

// A misplaced batch can leave an invisible floor with perfectly valid
// collision boxes. Cast onto the actual opaque geometry from eye level,
// including the rotated/scaled keep, and check the upper face underfoot.
group.updateMatrixWorld(true)
const surfaces=[]
group.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.material.transparent||!o.visible)return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  surfaces.push(o)
})
const down=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,2.2)
function meshPath(name,points){
  check(name+' floor mesh',()=>{
    const bad=[]
    for(const [x,z,level] of points){
      // Sample the closed footprint at shared edges. The visual boards
      // have 6 mm seams with a recessed backing. A ray down a seam must
      // find the backing, and another on the plank must match the solid.
      const floor=floorHeight(field.solids,x,z,level+.05,.002)
      const cast=(a,b)=>{
        down.ray.origin.set(a,level+1.68,b)
        return down.intersectObjects(surfaces,false)[0]
      }
      const hit=cast(x,z)
      const flush=h=>h&&Math.abs(h.point.y-floor)<.035
      if(Math.abs(floor-level)>.045||!hit||Math.abs(hit.point.y-floor)>.125||
        (!flush(hit)&&!flush(cast(x+.018,z+.011))))
        bad.push([x,z,level,floor,hit?.point.y].map(n=>n?.toFixed(3)).join(',')+' '+(hit?.object.name??'absent'))
    }
    if(bad.length)throw Error(bad.length+' mismatches (x,z,expected,solid,mesh): '+bad.slice(0,5).join(' / '))
    return points.length+' samples'
  })
}
meshPath('town',[
  [-1,64,.86],[-8,46.5,.86],[4.2,36.58,1.76],[-11.71,32.92,.967],
  [-12,27.03,5.19],[-12,37.79,5.19],[-8.18,37.79,5.19],[-2.87,33,5.19],
  [3,37.79,5.19],[9.38,37.79,5.19],[18.96,37.79,2.25],[18.96,49.55,2.25]
])
meshPath('garden',[
  [33.74,3.29,1],[33.74,.61,1],[33.74,5.98,1],
  [6.94,-11.99,.04],[10,-11.99,.04],[23.44,-5.33,2.98],...houseDoor,...laneUp.slice(2),[28.12,-3.63,4.28],...keep([53.25,-11.984,3.1096]),
  [26.62,14.5,5.5624],[32.05,14.5,5.976],[32.05,14.5,.86],[39.65,14.5,5.5624],
  [45.03,14.6,.86],[45.03,14.6,5.5624],[46.8,16.68,5.5624],[48.8,16.68,5.5624],[49.92,15.36,5.5624]
])
meshPath('pit and galleries',keep([58.254,8.71,.22],[58.254,2,.22],[57.899,-3.26,.22],[57.899,-5.9,.22],
  [58.254,2,4.3192],[66,2,3.2944],[62.57,5.37,1.56904],[66.39,10.483,3.2944],[59.42,14.941,.22],
  [54.053,14.941,1.9504],[54.053,10.6,3.748],[48.04,19,5.5624],[57.43,14.5,6.1672],
  [57.864,-7.14,6.772],[60.472,-11.644,5.5624],[57.899,-11.984,3.1096],[66.299,-10.215,4.2352],[64.17,-6.94,4.2352]))
for(const [name,x,z,a,b,y,h,count] of [
  ['bridge front',55.54,2,56.82,2,3.748,4.3192,4],['bridge back',61.3,2,59.68,2,3.2944,4.3192,6],
  ['left underground',57.899,-6.415,57.899,-10.974,.22,3.1096,18],
  ['porch',61.187,-13.849,63.856,-13.849,3.1096,4.2352,9],
  ['point side entrance',70.09,-5.68,70.09,-7.62,3.2944,4.2352,6],
  ['defender flight',74.025,10.59,68.584,10.59,4.504,6.772,16],
  ['upper room entrance',60.586,14.456,62.016,14.456,6.1672,6.772,4],
  ['cliff turn',64.847,-9.677,62.188,-9.677,4.2352,5.5624,9],
  ['lintel left',57.29,-2.294,57.29,-.934,6.772,7.3432,4],
  ['lintel right',57.29,6.294,57.29,4.934,6.772,7.3432,4],
  ['beam door',57.864,-10.43,57.864,-8.38,5.5624,6.772,7],
  ['right lower',58.645,5.41,61.3,5.41,.22,1.56904,9],
  ['right return',62.57,6.56,62.57,9.86,1.56904,3.2944,12],
  ['locker room',57.286,14.979,55.024,14.979,.22,1.9504,10],
  ['shoji room',54.012,13.684,54.012,10.856,1.9504,3.748,10]
])meshPath(name,Array.from({length:count},(_,i)=>toGarden([
  x+(a-x)*(i+.5)/count,z+(b-z)*(i+.5)/count,y+(h-y)*(i+1)/count
])))

check('one raised crossing over main road',()=>{
  for(const z of [23,27.45,29.4,33.2,44.7,49.32]){
    if(floorHeight(field.solids,-7.68,z,5.65)>.98)throw Error('phantom bridge at z='+z)
  }
  for(let x=-13.1;x<11.6;x+=.1){
    if(Math.abs(floorHeight(field.solids,x,37.83,5.22,.005)-5.19)>.001)throw Error('gap across lane at '+x)
  }
  return 'both spans joined through alley, gate court clear'
})
check('gate door and blind wall',()=>{
  const blocked=(x,y)=>obstructed(field.solids,{x,y,z:26.65},{x,y,z:28.1})
  for(const y of [5.24,5.73,6.48,7.44]){
    for(let x=.85;x<4;x+=.09)if(blocked(x,y))throw Error('blocked left door at '+[x,y])
    for(let x=-4.6;x<.55;x+=.09)if(!blocked(x,y))throw Error('open right wall at '+[x,y])
  }
  for(const y of [1.825,2.87,4.108]){
    for(let x=-3.59;x< -1.5;x+=.09)if(blocked(x,y))throw Error('first floor kitchen blocked at '+[x,y])
    for(let x=-1;x<6.31;x+=.17)if(!blocked(x,y))throw Error('unexpected opening beside kitchen '+[x,y])
  }
  return 'ground right open, upper left open, solid remaining wall'
})

// A walkable seam must not leave a hole between the two wall meshes.
check('courtyard elbow screen',()=>{
  for(let x=47.49;x<=49.78;x+=.04){
    if(!obstructed(field.solids,{x,y:7.24,z:16.71},{x,y:7.24,z:18.31}))
      throw Error('open wall at '+x)
  }
  return 'screened'
})
check('defender stair sightline',()=>{
  const eye=(u,y,v)=>{const [x,z]=toGarden([u,v]);return {x,y,z}}
  // Aim just above the real surface of each step, never inside a riser.
  for(const u of [73.852,73.324,72.456,70.854,69.122]){
    const tread=eye(u,0,10.59)
    tread.y=floorHeight(field.solids,tread.x,tread.z,6.8)+.05
    for(const a of [63,67,70.8])for(const b of [1.8,6.9]){
      if(!obstructed(field.solids,eye(a,4.976,b),tread))throw Error('stair visible from '+a+','+b)
    }
    if(u>73&&obstructed(field.solids,eye(78.61,6.184,7.28),tread))
      throw Error('first steps hidden from defender exit')
    if(u>72&&obstructed(field.solids,eye(77.52,6.184,10.31),tread))
      throw Error('stair hidden at entrance')
  }
  return 'screened from B, visible on turn'
})
// The two structures touch all the way across the short wooden return.
// Check both bearings at foot level as well as the blind end wall.
function eye(u,y,v){
  const [x,z]=toGarden([u,v])
  return {x,y,z}
}
check('alley faces and window alignment',()=>{
  const {west,east,north,south}=windowBay
  if(Math.abs(keepAngle-Math.PI/4)>.001||west-lane.west<3.5||west-lane.west>4.1)throw Error('alley proportion')
  const across=(x,y,z)=>obstructed(field.solids,{x:x-.39,y,z},{x:x+.39,y,z})
  for(let z=north+.3;z<south-.31;z+=.12){
    if(!across(east,3.854,z))throw Error('open rear corner at '+z)
    if(Math.abs(z-lane.exit)<.925&&across(west,4.63,z))throw Error('stair exit at '+z)
    if(z< -3.112&&z> -5.284&&(across(west,5.95,z)||across(lane.west,5.95,z)))throw Error('opposed windows at '+z)
    if(Math.abs(z-lane.teaDoor)<1.003&&across(lane.west,4.659,z))throw Error('tea door blocked at '+z)
    if(Math.abs(z-lane.exit)<.49&&!across(lane.west,4.66,z))throw Error('tea door should be on the right at '+z)
    if(z> -5.643&&!across(west,4.3,z))throw Error('missing west plinth at '+z)
  }
  for(let x=23;x<25.9;x+=.26)for(let z=-9.81;z< -4.16;z+=.21)
    if(Math.abs(floorHeight(field.solids,x,z,3,.005)-2.98)>.002)throw Error('lane gap at '+[x,z])
  return '3.93 m wall to wall, west door and windows, diagonal keep'
})
check('planks terminate against window house',()=>{
  let count=0
  for(let v=-12.91;v<=-11.03;v+=.04){
    const u=plankEnd(v)
    if(Math.abs(toGarden([u,v])[0]-windowBay.east)>1e-6)throw Error('wrong rake')
    for(let a=u+.025;a<56.47;a+=.068){
      const [x,z]=toGarden([a,v])
      if(!field.contains(x,z)||Math.abs(floorHeight(field.solids,x,z,3.11,.0001)-3.1096)>.001)
        throw Error('no board at '+[a,v])
    }
    for(const y of [2.04,3.6,5.03])if(!obstructed(field.solids,eye(u+.6,y,v),eye(u-.46,y,v)))
      throw Error('open seam at '+[v,y])
    count++
  }
  return count+' cross sections'
})
check('no stone apron or path behind window house',()=>{
  const empty=[]
  for(let x=26.58;x<34.88;x+=.13)for(let z=-14.7;z< -10.43;z+=.16)empty.push([x,z])
  for(let v=-16.85;v< -13.15;v+=.14)for(let u=plankEnd(v)+.12;u<55.84;u+=.15)empty.push(toGarden([u,v]))
  for(let u=55.97;u<58.13;u+=.16)for(let v=-16.85;v< -13.15;v+=.16)empty.push(toGarden([u,v]))
  for(const [x,z] of empty){
    if(field.contains(x,z)||floorHeight(field.landingSolids,x,z,6,.001)>0)
      throw Error('unexpected landing at '+[x,z])
  }
  return empty.length+' open samples'
})
check('alcove door on the short return',()=>{
  for(const y of [3.376,4.167,4.99,5.466]){
    for(let u=65.56;u<68.356;u+=.097)
      if(!obstructed(field.solids,eye(u,y,8.91),eye(u,y,10.34)))throw Error('open long wall at '+[u,y])
    for(let v=9.719;v<11.174;v+=.089)
      if(obstructed(field.solids,eye(64.858,y,v),eye(67.38,y,v)))throw Error('closed side door at '+[v,y])
  }
  return 'solid facing B, open across the top landing'
})
check('door 4 directly overlooks the fish courtyard',()=>{
  for(const v of [14.1,14.5,14.9]){
    const a=eye(54.64,7.8472,v)
    for(const b of [eye(47.92,7.226,v),eye(49.93,7.056,16.02)])
      if(obstructed(field.solids,a,b))throw Error('additional wall outside door at '+v)
    for(let u=48.02;u<51.55;u+=.05){
      const [x,z]=toGarden([u,v])
      if(Math.abs(floorHeight(field.solids,x,z,5.636,.002)-5.5624)>.001||
        obstructed(field.solids,eye(u,5.599,v),eye(u,12.55,v)))throw Error('covered or missing patio at '+[u,v])
    }
  }
  return 'four treads, open sky to the statue'
})
check('cliff and map edges',()=>{
  for(const [x,z] of [[27.1,-12.9],[31,-12],[35,-12.25],[37.45,-14.5],...keep([50,-18.64],[53,-16.1],[56.1,-13.5],[57.9,-14],[55.3,-15.85],[62,-16.8],[86,14]),[-16,77]]){
    if(field.contains(x,z))throw Error('unexpected floor at '+[x,z])
  }
  return 'open drops'
})

console.log((total-failures)+'/'+total+' checks passed')
if(failures)process.exitCode=1
