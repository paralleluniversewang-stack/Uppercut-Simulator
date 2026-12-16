import {prepareStage} from './stage.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {finish} from './surface.js'
import leftModel from './left.glb'
import rightModel from './right.glb'
import upperModel from './upperarms.glb'
import {skillPose,shoulderRig,ultimateCamera,homeR,homeL,smooth} from './motion.js'
import {arena} from './arena.js'
import {Game} from './game.js'
import {hanamura} from './hanamura.js'
import {courtyardPass} from './courtyard-pass.js'
import {cameraClearance} from './field.js'
import anaModel from './ana.glb'
import {makeRange} from './range.js'
import {sound} from './sound.js'
import {overlay} from './overlay.js'
import {LookInput} from './look.js'
const look=new LookInput()
const $=s=>document.getElementById(s),clamp=T.MathUtils.clamp
const screen=$('screen'),renderer=new T.WebGLRenderer({canvas:screen,antialias:true,powerPreference:'high-performance'})
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.autoClear=false
const scene=new T.Scene(),view=new T.Scene()
const camera=new T.PerspectiveCamera(70,1,.045,1000),armCam=new T.PerspectiveCamera(70,1,.015,6)
let background, courtyard, ocean, renderCourtyard
const island=new T.Group()
scene.add(island)
const rim=new T.DirectionalLight(0xddeaff,2.05),fill=new T.DirectionalLight(0xa8ccff,.95)
rim.position.set(-5,7,-5);fill.position.set(4,2,2)
view.add(rim,fill,new T.HemisphereLight(0xd6f1ff,0x51343b,.52))
view.environmentIntensity=.49
const light=new T.PointLight(0x144eff,0,1.3,1)
view.add(light)
const g=new Game(),range=makeRange(scene,g),hud=overlay(g,camera)
g.targets=false
let active=false,started=false,muted=false,time=0,sim=0,acc=0,last=performance.now()
let right,left,open,pulse,shake=0,swing=0,walk=0,swayX=0,swayY=0,first=true
const events={}
let rig,zoomHeight=12,armFraction=1
const ago=s=>sim-(events[s]??-100)
const fade=(s,len)=>Math.max(0,1-ago(s)/len)
function resize(){
  const aspect=innerWidth/innerHeight
  const quality=g.field?$('quality').value:'fine'
  const ratio=quality==='film'?Math.min(Math.max(1.33,devicePixelRatio),2,3840/innerWidth):
    quality==='fast'?Math.min(devicePixelRatio,1,1600/innerWidth):Math.min(devicePixelRatio,1.6,2100/innerWidth)
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=armCam.aspect=aspect
  camera.updateProjectionMatrix();armCam.updateProjectionMatrix()
  hud.resize()
}
onresize=resize;resize()
g.emit=(s,a,b,c)=>{
  events[s]=sim
  if(['reset','lift','fall','meteor'].includes(s))look.reset()
  if(s==='reset'){
    range.reset()
    for(const k of Object.keys(events))delete events[k]
    shake=swing=walk=0;first=true;zoomHeight=12
  }
  if(s==='hit'){
    if(c!=='shot'||!a.hitAt||sim-a.hitAt>.04){
      range.blast(a.p.clone().add(new T.Vector3(0,1.2,0)),0,12);a.hitAt=sim
      sound('hit')
    }
  }else sound(s,s==='land'?Math.abs(a)/12:typeof a==='number'?a:1)
  if(s==='kill'||s==='wall')range.blast(a,0,48)
  if(s==='meteor'||s==='slam'){
    range.shock(a,b)
    range.blast(a,s==='meteor'?9:0,85,0x30cfff)
  }
  if(s==='upper')range.blast(a,2,28,0xffae37)
  shake=Math.max(shake,({shot:.005,upper:.02,slam:.028,wall:.021,punch:.012,kill:.009,meteor:.045,land:.008})[s]||0)
  hud.event(s,a,b,c)
}
function settings(show){$('intro').hidden=show;$('info').hidden=!show}
function targetName(){
  return g.targets?(g.human?'ana':'bots'):'none'
}
function quality(){
  if(g.field){
    const preset=$('quality').value
    courtyard.shadows(Math.min(renderer.capabilities.maxTextureSize,
      preset==='film'?4096:preset==='fast'?1024:2048))
    renderCourtyard.quality=preset
  }
  resize()
}
$('quality').onchange=quality
function chooseMap(hana){
  if(hana&&!courtyard){
    courtyard=hanamura(island.userData.skyLut)
    renderCourtyard=courtyardPass(renderer)
    // Bake the static wood and sky into the courtyard's reflections once,
    // without the first-person arms or the moving target in the probe.
    const probe=new T.Scene(),pm=new T.PMREMGenerator(renderer)
    probe.add(courtyard.group)
    courtyard.reflections=pm.fromScene(probe,.035,.1,350,{
      size:128,position:new T.Vector3(0,2.6,4)
    }).texture
    pm.dispose()
    scene.add(courtyard.group)
  }
  if(courtyard)courtyard.group.visible=hana
  island.visible=!hana
  scene.fog=hana?new T.FogExp2(0xc1c9dc,.0076):island.fog
  scene.environment=hana?courtyard.reflections:null
  scene.environmentIntensity=hana?.29:.11
  renderer.toneMappingExposure=hana?1.18:1.12
  renderer.shadowMap.enabled=hana
  renderer.shadowMap.type=T.PCFSoftShadowMap
  background=hana?courtyard.animate:ocean
  g.targets=g.human=hana
  if(hana)Object.assign(courtyard.field,courtyard.field.locations[$('origin').value])
  g.setField(hana?courtyard.field:null)
  quality()
  started=false
  document.body.classList.remove('scenic')
  $('hanamura').setAttribute('aria-pressed',String(hana))
  $('island').setAttribute('aria-pressed',String(!hana))
  $('target').value=targetName()
  $('startText').textContent='进入训练'
  document.body.classList.toggle('hanamura',hana)
}
$('origin').onchange=()=>{if(g.field)chooseMap(true)}
$('island').onclick=()=>{if(g.field)chooseMap(false)}
$('hanamura').onclick=()=>{if(!g.field)chooseMap(true)}
$('target').onchange=e=>{
  const mode=e.target.value
  if(mode!=='none')g.human=mode==='ana'
  g.targets=mode!=='none'
  g.bots=g.spawnBots()
}
$('help').onclick=()=>settings(true)
$('back').onclick=()=>settings(false)
$('sens').oninput=e=>$('val').value=e.target.value+'%'
$('timing').oninput=()=>{
  g.chargeTime=$('timing').valueAsNumber
  $('seconds').value=g.chargeTime.toFixed(2)+' 秒'
}
$('timing').oninput()
$('sound').onclick=()=>{
  muted=!muted;sound('init');sound('mute',+muted)
  $('wave').setAttribute('d',muted?'M17 9l5 6m0-6-5 6':'M16 9q3 3 0 6M19 6q6 6 0 12')
  sound('reload')
}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function play(){
  if(active)return
  look.reset()
  active=started=true
  $('error').textContent='';document.body.classList.add('play')
  first=true;last=performance.now()
}
function pause(){
  if(!active)return
  look.reset()
  active=false;g.keys.clear();g.buffered=null;sound('cancel')
  if(g.state==='charge')g.change('walk')
  $('target').value=targetName()
  g.zoom=false
  document.body.classList.remove('play');$('startText').textContent='继续训练'
  if(document.pointerLockElement)document.exitPointerLock()
}
$('start').onclick=async()=>{
  sound('init')
  try{await screen.requestPointerLock({unadjustedMovement:true})}
  catch(err){
    if(err.name!=='NotSupportedError')return fallback()
    try{await screen.requestPointerLock()}catch{fallback()}
  }
}
function fallback(){
  if(!active)$('error').textContent='浏览器未锁定鼠标。请稍等两秒，再点击进入训练。'
}
document.onpointerlockerror=fallback
document.onpointerlockchange=()=>document.pointerLockElement===screen?play():pause()
window.addEventListener('blur',pause)
document.onvisibilitychange=()=>{if(document.hidden)pause()}
window.oncontextmenu=e=>e.preventDefault()
window.onmousemove=e=>{
  if(!active||document.pointerLockElement!==screen)return
  look.sample(e.movementX,e.movementY,+$('sens').value*.000021,e.timeStamp)
}
function applyLook(dt){
  const delta=look.consume(dt)
  if(!delta)return
  const {x,y}=delta
  if(g.aiming){
    if(g.state==='lift'&&!g.commit){
      g.focus.addScaledVector(g.f,-y*9).addScaledVector(g.f.cross(new T.Vector3(0,1,0)),x*9)
      g.limitFocus()
    }
    return
  }
  g.yaw-=x;g.pitch=clamp(g.pitch-y,-1.52,1.52)
  swayX=clamp(swayX+x*.124,-.042,.042)
  swayY=clamp(swayY-y*.124,-.032,.032)
}
for(const down of [true,false]){
  window.addEventListener(down?'keydown':'keyup',e=>{
    if(e.code==='Escape'){if(active)pause();else settings(false);return}
    if(!active||e.repeat)return
    if(!e.altKey&&!e.metaKey)e.preventDefault()
    if(e.code==='KeyH'&&g.field){
      if(down&&!e.altKey&&!e.ctrlKey&&!e.metaKey)document.body.classList.toggle('scenic')
      return
    }
    g.input(e.code,down)
  })
  window.addEventListener(down?'mousedown':'mouseup',e=>{
    if(!active||e.button===1)return
    e.preventDefault();g.input(e.button===2?'RMB':'LMB',down)
  })
}
const q=new T.Quaternion(),xyz=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ')
function pose(o,arr,a,bob){
  const [x,y,z,rx,ry,rz]=arr
  xyz.set(x*clamp(camera.aspect/1.777,.65,1.35)+swayX,y+bob+swayY,z)
  o.position.lerp(xyz,a)
  o.quaternion.slerp(q.setFromEuler(euler.set(rx,ry,rz,'YXZ')),a)
}
function arms(dt){
  const stride=Math.hypot(g.v.x,g.v.z)
  walk=T.MathUtils.damp(walk,g.ground&&stride>.2?1:0,14,dt)
  swing+=dt*8.3*walk
  const bob=.006*Math.sin(time*2)+walk*.021*Math.sin(swing)
  const recoil=fade('shot',.24)**2,land=fade('land',.22),up=ago('upper')
  const action=skillPose(g,ago)
  const charge=g.state==='charge',dash=g.state==='punch'
  const power=charge?g.power:dash?1:0
  const height=clamp(g.v.y*.003,-.037,.04)
  let R=homeR,L=homeL,spread=false
  if(action){
    R=action.R;L=action.L;spread=action.spread
  }else if(charge||dash&&g.age<.095){
    R=[.525,-.086+power*.09,-.50,-.29,.18,-.2]
    L=[-.207,-.197,-.652,.26,-.41,-.26];spread=true
  }else if(dash||ago('punch')<.33&&g.lock>0){
    R=[.104,-.114,-.93,.06,.25,.24];L=[-.48,-.36,-.53,.21,-.45,-.51]
  }else if(g.jumpWindow>0||g.cd.punch>3.8&&ago('punch')<.85){
    R=[.16,-.32,-.62,.05,1,.5]
  }
  if(g.state==='walk'&&ago('melee')<.195){
    L=[-.04,-.065,-.98,.03,-.18,-.3]
  }else if(g.state==='walk'&&recoil>0&&ago('shot')<Math.min(up,ago('slam'),ago('meteor'))){
    L=[-.196,-.146+recoil*.048,-.81+recoil*.15,.1+recoil*.24,-.21,-.21]
  }
  if(charge)R[0]+=.004*Math.sin(time*102)*power
  const a=first?1:1-Math.exp(-dt*(action?84:dash||recoil>0?34:19))
  pose(right,R,a,action?0:bob-height-.027*land)
  pose(left,L,a,action?0:-bob-height-.022*land)
  if(open){
    open.position.copy(left.position);open.quaternion.copy(left.quaternion)
    open.visible=spread;left.visible=!spread
  }
  rig(spread?open:left,right,clamp(camera.aspect/1.777,.65,1.35))
  const electric=g.aiming?1:g.state==='slam'?1-smooth(.2,.49,g.age/g.duration):
    Math.max(fade('meteor',.38),fade('slam',.24),smooth(0,.064,up)*(1-smooth(.32,.57,up)))
  light.position.copy(right.position).add(new T.Vector3(-.14,.08,.11))
  if(up<.56&&action)light.position.set(.02,.15,-.36)
  light.intensity=(charge||dash)?(.65+power*1.35)*(.9+.1*Math.sin(time*44)):electric*1.95
  if(pulse){
    const lit=charge||dash||electric>.25
    pulse.color.setHex(lit?0x013cfc:0x28030b)
    pulse.emissive.setHex(lit?0x116aff:0x981102)
    pulse.emissiveIntensity=lit?2+power*3:.27
  }
  swayX*=Math.exp(-dt*14);swayY*=Math.exp(-dt*14)
}
function frame(now){
  const dt=clamp((now-last)/1000,0,.1);last=now
  time+=dt
  if(active){
    applyLook(dt)
    acc+=dt
    while(acc>=1/120){g.step(1/120);sim+=1/120;acc-=1/120}
  }
  const step=active||!started?dt:0
  shake*=Math.exp(-step*14)
  let fov=g.field?62:70
  if(g.state!=='fall')zoomHeight=T.MathUtils.damp(zoomHeight,g.state==='lift'&&g.zoom?25:12,12,step)
  const path=ultimateCamera(g,ago,zoomHeight)
  if(path){
    if(g.aiming)camera.position.lerpVectors(g.takeEye,g.focus,path.u)
    else camera.position.copy(g.eye)
    camera.position.addScaledVector(g.f,-path.back)
    camera.position.y=path.y
    if(g.field){
      // In tight rooms the boom can be almost fully retracted. Start
      // its clearance test at eye height so the lift never dips down.
      const anchor=xyz.copy(g.focus).setY(g.focus.y+1.68)
      if(g.state==='lift')anchor.lerp(g.takeEye,1-path.u)
      const limit=cameraClearance(g.field.solids,anchor,camera.position)
      armFraction=Math.min(limit,T.MathUtils.damp(armFraction,1,10,step))
      camera.position.lerp(anchor,1-armFraction)
      if(g.aiming&&armFraction<1){
        const down=camera.position.y-g.focus.y-.83
        const back=Math.hypot(camera.position.x-g.focus.x,camera.position.z-g.focus.z)
        const weight=g.state==='lift'?path.u:1-smooth(0,.215,g.age)
        path.pitch=T.MathUtils.lerp(path.pitch,-Math.atan2(down,back),weight)
      }
    }
    camera.rotation.set(path.pitch+shake*(Math.random()-.5),g.yaw,path.roll+shake*(Math.random()-.5),'YXZ')
    fov=path.fov
  }else{
    armFraction=1
    camera.position.copy(g.eye)
    camera.position.y+=Math.sin(swing*2)*walk*.022
    camera.rotation.set(g.pitch+(Math.random()-.5)*shake+fade('shot',.14)*.012+fade('upper',.24)*.044-fade('slam',.14)*.06,g.yaw,shake*(Math.random()-.5),'YXZ')
    if(!started&&!g.field){camera.rotation.set(-.04,.02*Math.sin(time*.18),0,'YXZ')}
    if(g.state==='punch')fov=84
    if(g.state==='charge')fov-=g.power*5
    if(g.carry>0)fov+=10*g.carry
  }
  camera.fov=T.MathUtils.damp(camera.fov,fov,16,dt);camera.updateProjectionMatrix()
  arms(step);first=false
  view.environmentRotation.copy(camera.rotation)
  rim.position.set(-5,7,-5).applyQuaternion(camera.quaternion.clone().invert())
  range.update(active?dt:0,time,ago('meteor'));background(time,dt,camera)
  renderer.clear()
  if(g.field)renderCourtyard(scene,camera)
  else renderer.render(scene,camera)
  if((!path||path.visible)&&!document.body.classList.contains('scenic')){renderer.clearDepth();renderer.render(view,armCam)}
  hud.draw(active,dt,time,right,armCam,ago)
  requestAnimationFrame(frame)
}
async function init(){
  const loader=new GLTFLoader()
  const load=b=>loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  const [update,l,r,u,ana]=await Promise.all([arena(island,renderer),load(leftModel),load(rightModel),load(upperModel),load(anaModel),prepareStage()])
  scene.fog=island.fog
  background=ocean=update
  range.update(0,0)
  const pm=new T.PMREMGenerator(renderer)
  view.environment=pm.fromScene(scene,.015,.05,1000,{size:256,position:new T.Vector3(0,1.65,12)}).texture
  pm.dispose()
  range.setAna(ana.scene)
  const arms=new T.Group()
  arms.add(l.scene,r.scene,u.scene)
  rig=shoulderRig(u.scene)
  view.add(arms);right=arms.getObjectByName('Right');left=arms.getObjectByName('Left');open=arms.getObjectByName('LeftOpen')
  left.scale.set(1.2,1.46,1.19);open.scale.setScalar(1.18)
  finish(arms)
  right.traverse(m=>{if(m.material?.name==='Pulse')pulse=m.material})
  const [map,origin]=location.hash.slice(1).split('/')
  if(map==='hanamura'){
    if(Array.from($('origin').options).some(o=>o.value===origin))$('origin').value=origin
    chooseMap(true)
  }
  frame(performance.now())
  $('choices').disabled=false
  $('start').disabled=false;$('startText').textContent='进入训练'
}
init().catch(err=>{console.error(err);$('error').textContent=err.message})
