import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import { Game, wall } from './game.js'
import {ultimateCamera,skillPose} from './motion.js'
import {LookInput} from './look.js'
import {cameraClearance,obstructed,landingArea,resolveBody} from './field.js'
import {createGuide} from './guide.js'

// Exercise the public input path and fixed simulation clock without WebGL.
function setup() {
  const events = []
  const g = new Game((...event) => events.push(event))
  const tap = code => { g.input(code,true); g.input(code,false) }
  const run = seconds => {
    for(let i=0; i<Math.round(seconds*120); i++) g.step(1/120)
  }
  const hold = (code,seconds) => { g.input(code,true); run(seconds); g.input(code,false) }
  const hits = () => events.filter(e=>e[0]==='hit').map(e=>[e[3],e[2]])
  return {g,events,tap,run,hold,hits}
}
const close = (actual,expected,tolerance=.001) =>
  assert.ok(Math.abs(actual-expected)<tolerance, `${actual} ≉ ${expected}`)

test('diagonal speed is normalized, jumping lands, and leaving the deck resets input',()=>{
  const {g,run,tap,hold} = setup()
  const origin = g.p.clone()
  g.input('KeyD',true); hold('KeyW',1); g.input('KeyD',false)
  close(g.p.distanceTo(origin),5.5)
  tap('Space'); run(.25)
  assert.ok(g.p.y>1 && !g.ground)
  run(.5)
  assert.equal(g.ground,true)
  hold('KeyS',6)
  assert.deepEqual(g.p,origin)
  assert.equal(g.keys.size,0)
})

test('a close body shot fires 11 pellets and restores one round after 650 ms',()=>{
  const {g,run,tap} = setup()
  g.p.z=3; g.pitch=-.3
  tap('LMB'); tap('LMB')
  assert.equal(g.shots.length,11)
  assert.equal(g.ammo,3)
  run(.6)
  assert.equal(g.bots[0].hp,134)
  assert.equal(g.shield,0)
  assert.equal(g.ammo,3)
  run(.07)
  assert.equal(g.ammo,4)
  tap('KeyV')
  assert.equal(g.bots[0].hp,104)
})

test('charge scales distance and a missed punch can be chained into a momentum jump',()=>{
  for(const [charge,distance] of [[0,6.5],[.7,13.25],[1.4,20]]) {
    const {g,tap,hold,run} = setup()
    tap('KeyT')
    hold('RMB',charge); run(.49)
    close(g.p.z,12-distance)
    assert.ok(g.cd.punch>3.5 && g.cd.punch<=4)
    if(charge===1.4) {
      tap('Space'); run(.24)
      assert.ok(g.p.z < -12 && g.p.y>1)
      run(.5)
      assert.ok(g.ground && g.p.z < -17)
    }
  }
})

test('primary fire cancels charge without spending ammo and free practice clears cooldowns',()=>{
  const {g,tap,run,events} = setup()
  g.input('RMB',true); run(.7); tap('LMB'); g.input('RMB',false)
  assert.equal(g.state,'walk')
  assert.equal(g.ammo,4)
  assert.equal(g.cd.punch,4)
  assert.ok(events.some(e=>e[0]==='cancel'))
  run(.3); tap('RMB')
  assert.equal(g.state,'walk')
  tap('KeyF'); tap('RMB'); run(.3)
  assert.equal(g.cd.punch,0)
  close(g.p.z,5.5)
})

test('a wall adds collision damage once and the eliminated target respawns',()=>{
  const {g,tap,run,hold,hits} = setup()
  tap('KeyB'); hold('RMB',1.4); run(.9)
  assert.deepEqual(hits(),[['punch',100],['wall',150]])
  assert.equal(g.kills,1)
  assert.equal(g.shield,30)
  assert.equal(g.active.length,2)
  run(2.5)
  assert.equal(g.active.length,3)
  assert.equal(g.bots[0].hp,200)
  assert.ok(g.shield<30)
})

test('the optional wall stops a full dash and blocks projectiles',()=>{
  const {g,tap,hold,run} = setup()
  tap('KeyB')
  g.p.z=-5; g.bots[0].p.z=-12
  hold('RMB',1.4); run(.6)
  assert.ok(g.p.z>wall.z+wall.d/2)
  // Without substeps the first two samples at 80 m/s straddle the entire wall.
  g.p.z=wall.z+1; g.pitch=0
  tap('LMB'); run(.2)
  assert.equal(g.bots[0].hp,200)
  assert.equal(g.shots.length,0)
})

test('ground slam, uppercut and primary fire connect in one airborne chain',()=>{
  const {g,tap,run,hits} = setup()
  tap('KeyE'); run(.6)
  close(g.p.z,3.78)
  assert.ok(g.cd.slam>5)
  tap('ShiftLeft'); run(.65)
  assert.ok(g.p.y>4 && g.bots[0].p.y>4)
  assert.deepEqual(hits(),[['slam',49],['upper',50]])
  assert.equal(g.shield,60)
  tap('LMB'); run(.16)
  assert.ok(g.bots[0].hp<101)
  run(1)
  assert.equal(g.ground,true)
  tap('ShiftLeft')
  assert.equal(g.ground,true)
})

test('targeted aerial slam caps distance at 15 m and damage at 125',()=>{
  const {g,tap,run,hits} = setup()
  g.p.set(0,9,19); g.ground=false; g.pitch=-.6
  tap('KeyE'); run(1.4)
  assert.deepEqual(g.p.toArray(),[0,0,4])
  assert.deepEqual(hits(),[['slam',125]])
})

test('ultimate moves the landing marker, zooms, damages by radius and caps shield',()=>{
  const {g,tap,run,hold,hits} = setup()
  g.bots[1].p.set(0,0,-3); g.bots[2].p.set(0,0,-5)
  tap('KeyQ'); g.input('RMB',true)
  assert.equal(g.zoom,true)
  hold('KeyW',.8); g.input('RMB',false)
  assert.equal(g.zoom,false)
  close(g.p.z,12); close(g.focus.z,.8)
  tap('LMB'); run(.9)
  close(g.p.z,.8)
  assert.deepEqual(hits(),[['meteor',300],['meteor',155],['meteor',105]])
  assert.equal(g.shield,150)
  assert.equal(g.kills,1)
  assert.equal(g.state,'walk')
})

test('automatic ultimate landing stays on the platform even at the edge',()=>{
  const {g,tap,run,hold} = setup()
  tap('KeyQ'); hold('KeyD',4.1)
  assert.equal(g.state,'fall')
  run(.8)
  close(g.p.x,19.8)
  assert.ok(g.ground && !g.aiming)
})

test('a close punch chains into the queued shot and quick melee',()=>{
  const {g,tap,run,hits}=setup()
  g.p.z=2.25;g.pitch=-.41
  tap('RMB'); tap('LMB'); tap('KeyV'); run(.22)
  const sources=hits().map(h=>h[0])
  assert.ok(['punch','shot','melee'].every(k=>sources.includes(k)))
  assert.equal(g.ammo,3)
})

test('uppercut pressed shortly before landing fires after the slam',()=>{
  const {tap,run,hits}=setup()
  tap('KeyE'); run(.38); tap('ShiftLeft'); run(.22)
  assert.deepEqual(hits(),[['slam',49],['upper',50]])
})

test('quick double Q pulls back, aims obliquely, holds the low view and returns after impact',()=>{
  const {g,run,tap,events}=setup()
  g.pitch=.35
  tap('KeyQ')
  const start=ultimateCamera(g,()=>100,17)
  close(start.y,1.68);close(start.pitch,.35)
  run(.08);tap('KeyQ')
  assert.equal(g.state,'lift')
  const launch=ultimateCamera(g,()=>100,17)
  assert.ok(launch.back>1&&launch.y>start.y&&!launch.visible)
  run(.46)
  assert.equal(g.state,'fall')
  const apex=ultimateCamera(g,()=>100,17)
  assert.ok(apex.back>10&&apex.y>10&&apex.pitch<-.6&&apex.pitch>-.9)
  run(.82)
  const nearFloor=ultimateCamera(g,()=>100,17)
  close(nearFloor.y,1.83);close(nearFloor.back,5.2)
  assert.equal(nearFloor.visible,false)
  run(.04)
  assert.equal(g.state,'walk')
  assert.equal(events.filter(e=>e[0]==='meteor').length,1)
  const contact=ultimateCamera(g,()=>0,17)
  close(nearFloor.y,contact.y,.08)
  close(nearFloor.pitch,contact.pitch,.035)
  const returning=ultimateCamera(g,()=>.47,17)
  assert.ok(returning.back<1&&returning.visible)
  assert.equal(ultimateCamera(g,()=>.53,17),undefined)
})

test('charge slider changes power, timing and sound, with a 1.4 second default',()=>{
  for(const seconds of [1,1.4,1.73,2]){
    const {g,events,run}=setup()
    close(g.chargeTime,1.4)
    g.chargeTime=seconds
    g.input('RMB',true)
    assert.ok(events.some(e=>e[0]==='charge'&&e[1]===seconds))
    run(seconds/2);close(g.power,.5,.005)
    run(seconds/2);g.input('RMB',false)
    assert.equal(g.state,'punch');close(g.strength,1,.005)
    g.reset();close(g.chargeTime,seconds)
  }
})

test('ground and aerial frames follow the actual landing point and respect walls and edges',()=>{
  const {g,tap}=setup()
  g.pitch=-.62
  assert.equal(g.canTargetSlam,true)
  close(g.slamTarget().z,3.78)
  g.ground=false;g.p.y=5
  assert.equal(g.canTargetSlam,true)
  g.pitch=-.15;assert.equal(g.canTargetSlam,true)
  close(g.slamTarget().z,-3)
  g.pitch=-.62;g.yaw=Math.PI
  assert.equal(g.canTargetSlam,false)
  g.yaw=0;g.p.z=-3;g.barrier=true
  assert.equal(g.canTargetSlam,false)
  g.barrier=false
  assert.equal(g.canTargetSlam,true)
  const preview=g.slamTarget()
  tap('KeyE')
  close(g.dest.distanceTo(preview),0)
  assert.equal(g.canTargetSlam,true)
})

test('flat, jump and uppercut produce increasing actual damage consistent with HUD',()=>{
  const values=[]
  for(const key of [null,'Space','ShiftLeft']){
    const {g,tap,run,hits}=setup()
    if(key){tap(key);run(key==='Space'?.29:.59)}
    assert.equal(g.canTargetSlam,true)
    const preview=g.slamTarget()
    g.bots[0].p.copy(preview).addScaledVector(g.f,2)
    tap('KeyE');run(.3)
    close(g.slamTarget().distanceTo(preview),0)
    const mid=g.slamDamage
    run(1.1)
    assert.equal(g.canTargetSlam,false)
    assert.ok(mid<=g.slamDamage)
    assert.deepEqual(hits(),[['slam',g.slamDamage]])
    assert.equal(g.bots[0].hp,200-g.slamDamage)
    values.push(g.slamDamage)
  }
  assert.equal(values[0],49)
  assert.ok(values[1]>49&&values[1]<125)
  assert.equal(values[2],125)
})

test('pointer-lock outliers and relocking cannot inject a large turn',()=>{
  const look=new LookInput()
  for(const [x,y] of [[2000,-1700],[NaN,30],[0,Infinity],[370,0]]){
    look.sample(x,y,.0021,12)
    assert.equal(look.consume(.016),null)
  }
  look.sample(6,-2,.0021,17)
  const m=look.consume(.016)
  close(m.x,.0126);close(m.y,-.0042)
  look.sample(280,0,.0021,21);look.reset()
  look.sample(280,0,.0021,23)
  assert.equal(look.consume(.016),null)
})

test('consistent fast flicks retain their turn angle across frames',()=>{
  const look=new LookInput()
  look.sample(221,0,.0021,32)
  look.sample(210,0,.0021,41)
  let turn=0
  for(let i=0;i<4;i++){
    const m=look.consume(.016)
    if(m){assert.ok(m.x<=.46001);turn+=m.x}
  }
  close(turn,431*.0021)
})

test('uppercut drives fist overhead while slam withdraws and swings down',()=>{
  const {g,tap}=setup()
  tap('ShiftLeft')
  const upper=t=>skillPose(g,key=>key==='upper'?t:100).R
  assert.ok(upper(.09)[1]<0&&upper(.25)[1]>.39&&upper(.68)[1]<0)
  tap('KeyR');tap('KeyE')
  const sample=t=>{g.age=g.duration*t;return skillPose(g,()=>100)}
  assert.ok(sample(.46).spread&&sample(.46).R[0]>.7)
  assert.ok(sample(.715).R[1]>.3&&sample(.9).R[1]<-.4)
})

test('switching fields restores spawn and targets without losing options',()=>{
  const {g,tap,events}=setup()
  g.human=true;g.chargeTime=1.72
  tap('KeyB');tap('KeyF');g.input('KeyW',true)
  g.setField({start:[-3,11,.25,-.14],spawns:[[2,2],[3,5]],solids:[{x:2,z:2,w:4,d:4,h:1}]})
  assert.deepEqual(g.p.toArray(),[-3,0,11])
  close(g.pitch,-.14);close(g.yaw,.25)
  assert.deepEqual(g.bots.map(b=>b.p.toArray()),[[2,1,2]])
  assert.equal(g.keys.size,0)
  tap('KeyB')
  assert.equal(g.barrier,false)
  assert.deepEqual(events.at(-1),['option','花村可直接使用建筑练习撞墙'])
  tap('KeyT');assert.equal(g.active.length,0)
  tap('KeyT');assert.equal(g.active.length,1)
  g.human=false;assert.equal(g.active.length,2)
  g.setField()
  assert.deepEqual(g.p.toArray(),[0,0,12])
  assert.equal(g.bots.length,3)
  assert.equal(g.chargeTime,1.72)
  assert.ok(g.free)
})

test('the cliff ends at the gallery, including Q and E previews',()=>{
  const {g,hold,run}=setup()
  g.setField({start:[0,-9],spawns:[],solids:[],landingSolids:[],minZ:x=>Math.abs(x)<3?-12.3:-10.3})
  assert.equal(g.canTargetSlam,false)
  g.focus.set(0,0,-16)
  close(g.limitFocus().z,-11.9)
  g.focus.set(4,0,-16)
  close(g.limitFocus().z,-9.9)
  hold('KeyW',.84)
  assert.ok(!g.ground&&g.p.y<0)
  run(1.1)
  assert.deepEqual(g.p.toArray(),[0,0,-9])
})

test('stairs work both ways while a higher ledge requires jumping',()=>{
  const {g,tap,hold}=setup()
  const solids=Array.from({length:4},(_,i)=>({x:0,z:10-i*.4,w:4,d:.4,h:.26*(i+1)}))
  solids.push({x:0,z:6.6,w:4,d:4,h:1.04},{x:0,z:3.1,w:4,d:3,h:1.96})
  g.setField({solids})
  hold('KeyW',1);close(g.p.y,1.04);assert.ok(g.ground)
  hold('KeyS',1);close(g.p.y,0);assert.ok(g.ground)
  hold('KeyW',1.5);close(g.p.z,5);close(g.p.y,1.04)
  tap('Space');hold('KeyW',.64)
  close(g.p.y,1.96);assert.ok(g.ground)
})

test('an elevated beam permits walking below, stops rising and supports landing',()=>{
  const {g,tap,run,hold}=setup()
  g.setField({solids:[{x:0,z:8,w:3,d:5,base:2.7,h:3.1}],spawns:[[0,8,1]]})
  close(g.floorAt(0,8),3.1);close(g.floorAt(0,8,2),0)
  close(g.bots[0].p.y,0)
  hold('KeyW',.7);close(g.p.z,8.15)
  tap('ShiftLeft');run(.12)
  assert.ok(g.p.y+.1<1 && g.v.y<=0)
  assert.ok(g.bots[0].p.y+2.1<=2.7)
  run(.8);close(g.p.y,0)
  g.p.set(0,4,8);g.ground=false
  run(.42);close(g.p.y,3.1);assert.ok(g.ground)
})

test('thin walls stop melee, shots, slam and dash',()=>{
  const {g,run,tap,hold,hits}=setup()
  g.setField({solids:[{x:0,z:10.9,w:4,d:.03,h:5}],spawns:[[0,10]]})
  assert.equal(g.clear(g.bots[0]),false)
  tap('LMB');run(.1)
  assert.equal(g.shots.length,0)
  tap('KeyV');run(.5)
  const dest=g.slamTarget()
  assert.ok(dest.z>11.3 && dest.z<11.5)
  tap('KeyE');run(.6)
  close(g.p.distanceTo(dest),0)
  hold('RMB',1.4);run(.5)
  assert.ok(g.p.z>11.3)
  tap('ShiftLeft');run(.4)
  assert.deepEqual(hits(),[])
})

test('elevated E and Q previews match actual landings and damage uses height difference',()=>{
  const {g,run,tap,hold}=setup()
  g.setField({solids:[{x:0,z:5,w:10,d:18,h:.9}]})
  close(g.p.y,.9)
  const initial=g.slamTarget()
  tap('KeyE');run(.6)
  close(g.p.distanceTo(initial),0);close(g.p.y,.9)
  assert.equal(g.slamDamage,49)
  tap('KeyR');tap('ShiftLeft');run(.59)
  g.pitch=-.65
  const preview=g.slamTarget()
  close(preview.y,.9)
  close(preview.z,g.p.z-(g.eye.y-.9)/Math.tan(.65))
  tap('KeyE');run(1.4)
  close(g.p.distanceTo(preview),0)
  assert.equal(g.slamDamage,125)
  g.p.set(0,0,17);tap('KeyQ');hold('KeyW',.7)
  const target=g.focus.clone()
  close(target.y,.9)
  tap('LMB');run(.9)
  close(g.p.distanceTo(target),0);assert.ok(g.ground)
})

test('a human target takes wall impact damage and respawns on its original platform',()=>{
  const {g,run,hold,hits}=setup()
  g.human=true
  g.setField({solids:[{x:0,z:4,w:8,d:19,h:.8},{x:0,z:-5,w:6,d:1,h:6}],spawns:[[0,1],[3,2]]})
  hold('RMB',1.4);run(1)
  assert.deepEqual(hits(),[['punch',100],['wall',150]])
  assert.equal(g.active.length,0)
  run(2.5)
  assert.deepEqual(g.active.map(b=>b.p.toArray()),[[0,.8,1]])
})

test('human projectile hit volume is narrower and shorter than the drone',()=>{
  const {g,run,hits}=setup()
  g.human=true
  for(const [x,y] of [[.35,1.2],[0,1.73],[.30,1.2],[.21,1.59],[.19,1.65]]){
    g.shots.push({p:g.p.clone().set(x,y,2),v:g.f,t:0})
  }
  run(.1)
  assert.deepEqual(hits(),[['shot',6],['shot',12]])
})

test('a charged dash traverses all five short stair treads at different starting offsets',()=>{
  const solids=Array.from({length:5},(_,i)=>({x:0,z:3.612-i*.336,w:1.64,d:.336,h:(i+1)*.172}))
  solids.push({x:0,z:0,w:4,d:4.2,h:.86})
  for(const z of [4.34,4.36,4.4,4.53]){
    const {g,run,hold}=setup()
    g.targets=false
    g.setField({solids,start:[0,z]})
    hold('RMB',1.4);run(.1)
    assert.ok(g.p.z<.1)
    close(g.p.y,.86)
  }
})

test('Q uses the indoor floor, stops at a pillar and retracts its camera before the roof',()=>{
  const {g,run,tap,hold}=setup()
  const solids=[{x:0,z:0,w:10,d:10,h:.86},{x:0,z:0,w:10,d:10,base:6,h:9.8},
    {x:0,z:-2,w:1,d:1,h:3.6}]
  g.setField({start:[0,0,0,0,1],solids,maxLanding:2.4})
  tap('KeyQ');hold('KeyW',.6)
  close(g.focus.y,.86);close(g.focus.z,-1.1)
  const anchor=g.focus.clone().setY(1.84),eye=anchor.clone().set(0,8.4,4.1)
  const fraction=cameraClearance(solids,anchor,eye)
  assert.ok(fraction>.45&&fraction<.7)
  assert.equal(obstructed(solids,anchor,anchor.clone().lerp(eye,fraction)),false)
  tap('KeyQ');run(.9);close(g.p.y,.86)
  close(g.p.distanceTo(g.focus),0)
})

test('Q keeps either indoor storey and selects stepped roofs from outdoors',()=>{
  const {g}=setup()
  const surfaces=[
    {x:0,z:0,w:10,d:10,h:.86},
    {x:0,z:0,w:10,d:10,base:2.74,h:2.9},
    {x:0,z:0,w:8,d:8,base:5.25,h:6.2},
    {x:0,z:0,w:4,d:4,base:6.2,h:6.9}
  ]
  const field={solids:surfaces,landingSolids:surfaces,maxLanding:2.4}
  for(const y of [.86,2.9,6.9]){
    g.p.set(0,y,0)
    close(landingArea(field,g.focus.set(1,0,0),g.p).y,y)
  }
  g.p.set(0,0,9)
  for(const [x,y] of [[4.6,2.9],[3,6.2],[0,6.9]]){
    const point=landingArea(field,g.focus.set(x,0,0),g.p)
    close(point.y,y)
    close(landingArea(field,point,g.p).y,y)
  }
  close(landingArea({solids:surfaces},g.focus.set(0,0,0)).y,.86)
})

test('Q excludes low rails and rejects insufficient headroom and narrow gaps',()=>{
  const {g}=setup()
  const deck={x:0,z:0,w:10,d:10,h:.86}
  const rail={x:0,z:2,w:6,d:.12,h:1.8}
  const beam={x:0,z:-2,w:6,d:.4,base:2.6,h:3}
  const field={solids:[deck,rail,beam],landingSolids:[deck]}
  g.p.set(0,.86,4)
  for(const [z,expected] of [[2.1,2.46],[-1.9,-1.4]]){
    const point=landingArea(field,g.focus.set(0,0,z),g.p)
    close(point.y,.86);close(point.z,expected)
    close(landingArea(field,point,g.p).z,expected)
  }
  for(const x of [-.5,.5])field.solids.push({x,z:0,w:.4,d:2,h:4})
  const fallback=landingArea(field,g.focus.set(0,0,0),g.p)
  close(fallback.distanceTo(g.p),0)
})

// Build fixtures with the renderer's convention, independently of field.js.
function rotatedRoom(angle){
  const axis=new Vector3(0,1,0),offset=new Vector3(3,0,-1)
  const world=(x,y,z)=>new Vector3(x,y,z).applyAxisAngle(axis,angle).add(offset)
  const box=(u,v,w,d,h,base=0)=>{
    const {x,z}=world(u,0,v)
    return {x,z,w,d,h,base,cos:Math.cos(angle),sin:Math.sin(angle)}
  }
  return {world,box}
}

test('rotated stairs support both directions and a diagonal wall slides along its face',()=>{
  for(const yaw of [.65,-.74,Math.PI/2]){
    const {world,box}=rotatedRoom(yaw)
    const {g,hold}=setup(),start=world(0,0,3)
    const solids=Array.from({length:5},(_,i)=>box(0,1.8-i*.4,3,.4,(i+1)*.2))
    solids.push(box(0,-2,3,4,1))
    g.setField({start:[start.x,start.z,yaw],solids,spawns:[]})
    hold('KeyW',1)
    close(g.p.distanceTo(world(0,1,-2.5)),0)
    hold('KeyS',1)
    close(g.p.distanceTo(start),0)
    const wall=box(2,0,.2,9,6),p=world(1.72,1,-2.3)
    assert.equal(resolveBody([wall],p,1,true).blocked,true)
    close(p.distanceTo(world(1.5,1,-2.3)),0)
    assert.equal(resolveBody([wall],p,1,true).blocked,false)
  }
})

test('a thin rotated wall stops a sight line, camera and E beyond its unrotated bounds',()=>{
  const yaw=.65,{world,box}=rotatedRoom(yaw),{g,tap,run}=setup()
  const solids=[box(0,0,18,.06,5)]
  const a=world(7,1,2),b=world(7,1,-2)
  assert.ok(obstructed(solids,a,b))
  assert.ok(!obstructed(solids,world(-3,1,1),world(3,1,1)))
  assert.ok(!obstructed(solids,world(7,6,2),world(7,6,-2)))
  const fraction=cameraClearance(solids,a,b)
  assert.ok(fraction>.4&&fraction<.49)
  g.setField({start:[a.x,a.z,yaw],solids,spawns:[]})
  const target=g.slamTarget()
  close(target.distanceTo(world(7,0,.43)),0,.13)
  tap('KeyE');run(.6)
  close(g.p.distanceTo(target),0)
})

test('Q respects rotated upper floors, headroom and rails on the lower storey',()=>{
  const yaw=-.61,{world,box}=rotatedRoom(yaw),{g,tap,hold,run}=setup()
  const deck=box(0,0,18,8,.86),roof=box(0,0,18,8,4,3.25)
  const solids=[deck,roof,box(0,0,18,.12,2,.86)],start=world(7,.86,3)
  g.setField({solids,landingSolids:[deck,roof],start:[start.x,start.z,yaw,0,1],spawns:[]})
  assert.ok(resolveBody(solids,world(7,2,3),.86,false).head)
  tap('KeyQ');hold('KeyW',.6)
  close(g.focus.distanceTo(world(7,.86,.46)),0)
  tap('KeyQ');run(.9)
  close(g.p.distanceTo(g.focus),0)
  close(landingArea(g.field,start.clone(),world(7,0,9)).y,4)
})

test('E surface mask follows the rotated deck and excludes empty corners',()=>{
  const {world,box}=rotatedRoom(.64),scene=new Scene(),{g}=setup()
  const field={solids:[box(0,0,20,2,.86)],minZ:()=>-20,halfSize:96,spawns:[]}
  g.setField(field)
  g.change('slam')
  g.dest=world(0,.86,0)
  createGuide(scene,g)(0)
  const {width,data}=scene.children[0].material.uniforms.onLevel.value.image
  const index=v=>Math.floor((.5+v/(2*field.halfSize))*width)
  const sample=p=>data[index(p.z)*width+index(p.x)]
  assert.equal(sample(world(8,.86,0)),255)
  assert.equal(sample(world(-8,.86,0)),255)
  assert.equal(sample(new Vector3(9,.86,-1)),0)
})
