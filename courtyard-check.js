// Run node courtyard-check.js against the built, offline game.
import {toGarden,keepAngle} from './hanamura-layout.js'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'

const full={width:1440,height:810}
const transit={width:480,height:270}
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:transit,deviceScaleFactor:1})
  const errors=[]
  function report(error){
    errors.push(error)
    console.error(error)
  }
  page.on('request',r=>{if(/^https?:/.test(r.url()))report('Unexpected external request in offline game')})
  page.on('pageerror',e=>report(e.message))
  page.on('console',m=>{if(m.type()==='error')report(m.text().slice(0,420))})
  page.on('crash',()=>report('Renderer crashed'))
  page.setDefaultTimeout(120000)
  await page.addInitScript(()=>{
    let next,now=0,camera,hp=0,killed=false
    // Headless Edge can emit a pointer-lock recenter when the viewport
    // switches between traversal and capture sizes. Route turns below
    // supply their own timed mouse samples. Real input is tested separately.
    window.addEventListener('mousemove',e=>{
      if(e.isTrusted)e.stopImmediatePropagation()
    },true)
    const hud=CanvasRenderingContext2D.prototype
    const rect=hud.fillRect,text=hud.fillText
    hud.fillRect=function(x,y,w,h){
      if(this.canvas.id==='fx'&&this.fillStyle==='#ff382c'&&h===5)hp=w
      return rect.call(this,x,y,w,h)
    }
    hud.fillText=function(message,...args){
      if(this.canvas.id==='fx'&&String(message).includes('消灭了  安娜'))killed=true
      return text.call(this,message,...args)
    }
    window.requestAnimationFrame=fn=>{next=fn;return 1}
    const gfx=WebGL2RenderingContext.prototype
    const locations=new WeakSet(),get=gfx.getUniformLocation,write=gfx.uniformMatrix4fv
    gfx.getUniformLocation=function(program,name){
      const location=get.call(this,program,name)
      if(location&&name==='viewMatrix')locations.add(location)
      return location
    }
    gfx.uniformMatrix4fv=function(loc,transpose,m,...extra){
      if(locations.has(loc)){
        // Invert the rigid view matrix. Ignore the hand camera at the
        // origin and the elevated light cameras used by shadow passes.
        const pos=i=>-(m[i]*m[12]+m[i+1]*m[13]+m[i+2]*m[14])
        const y=pos(4)
        if(y>.8&&y<43)camera={
          x:pos(0),y,z:pos(8),yaw:Math.atan2(m[2],m[10]),pitch:Math.asin(-m[6])
        }
      }
      return write.call(this,loc,transpose,m,...extra)
    }
    function tick(ms=95){
      if(!next)throw Error('Game loop did not schedule its next frame')
      const fn=next
      next=null
      hp=0
      // Three.js caches unchanged view matrices on stationary frames.
      fn(now+=ms)
      if(!camera)throw Error('Missing world view matrix')
      return camera
    }
    function turn(yaw,pitch){
      const scale=+document.getElementById('sens').value*.000021
      const screen=document.getElementById('screen')
      for(let i=0;i<10;i++){
        const angle=camera.yaw-yaw
        const dx=Math.atan2(Math.sin(angle),Math.cos(angle)),dy=camera.pitch-pitch
        const len=Math.hypot(dx,dy)
        if(len<.004)return
        // Ordinary mouse samples stay below the cursor-warp filter.
        const factor=Math.min(1,.42/len)/scale
        const x=Math.round(dx*factor),y=Math.round(dy*factor)
        const count=Math.max(1,Math.ceil(Math.hypot(x,y)/65))
        for(let j=0;j<count;j++){
          const part=v=>Math.round(v*(j+1)/count)-Math.round(v*j/count)
          const e=new MouseEvent('mousemove',{bubbles:true,movementX:part(x),movementY:part(y)})
          Object.defineProperty(e,'timeStamp',{value:now})
          screen.dispatchEvent(e)
        }
        tick()
      }
      throw Error('Could not turn to waypoint '+JSON.stringify(camera))
    }
    function walk(x,z){
      const distance=()=>Math.hypot(camera.x-x,camera.z-z)
      turn(Math.atan2(camera.x-x,camera.z-z),0)
      const key=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',key:'w'}))
      key('keydown')
      try{
        for(let i=0;i<32;i++){
          const left=distance()
          if(left<.09)return
          tick(Math.min(95,1000*left/5.5))
          if(distance()>=left-.01)break
        }
      }finally{key('keyup')}
      throw Error('Blocked walking to '+[x,z]+' at '+JSON.stringify(camera))
    }
    function tap(code){
      for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code}))
    }
    window.courtyardProbe={
      start(){
        now=performance.now()
        tick()
        return tick()
      },
      climb(count,yaw,pitch){
        turn(yaw,pitch)
        tap('KeyF')
        for(let j=0;j<count;j++){
          tap('ShiftLeft')
          for(let i=0;i<6;i++)tick()
        }
        return tick()
      },
      resumeCooldown(){tap('KeyF')},
      walkRoute(points,yaw,pitch=0){
        for(const [x,z] of points)walk(x,z)
        if(yaw!=null)turn(yaw,pitch)
        return tick()
      },
      ana(){
        walk(4.35,8.63)
        walk(3.43,7.84)
        turn(Math.atan2(camera.x-3.35,camera.z-5.61)+.15,-.32)
        return tick()
      },
      drill(){
        tick()
        turn(Math.atan2(camera.x-3.35,camera.z-5.61),-.31)
        const full=hp
        window.dispatchEvent(new MouseEvent('mousedown',{button:0}))
        tick()
        const first=hp
        for(let i=0;i<14;i++)tick()
        window.dispatchEvent(new MouseEvent('mouseup',{button:0}))
        const empty=hp
        for(let i=0;i<30;i++)tick()
        const restored=hp
        tap('KeyT');tick()
        const hidden=hp
        tap('KeyT');tick()
        return {full,first,empty,restored,hidden,shown:hp,killed}
      },
      ultimate(){
        tap('KeyQ')
        for(let i=0;i<7;i++)tick()
        const high=camera
        tap('KeyQ')
        for(let i=0;i<16;i++)tick()
        return {high,landed:camera}
      },
      bridgeView(){
        walk(1.45,4.51)
        walk(-.46,4.35)
        turn(-1.39,.205)
        return tick()
      },
      facade(){
        tap('KeyT')
        turn(-1.33,.188)
        for(let i=0;i<12;i++)tick()
        return tick()
      },
      door(){
        walk(5.71,4.32)
        walk(5.71,-2.52)
        walk(6.68,-4.55)
        turn(-1.361,.174)
        return tick()
      },
      backToGarden(){
        walk(6.22,-3.37)
        walk(5.68,.52)
        walk(5.79,4.34)
        walk(-.46,4.35)
        tap('KeyT')
        return tick()
      },
      inside(){
        // Stay east of the large boulder until we reach the gravel strip
        // below it. Climb the right stair and line up with the open door.
        for(const [x,z] of [[-1.05,4.32],[-1.05,1.12],[-2.1,.85],[-2.1,-1.48],[-1.14,-1.48]])
          walk(x,z)
        turn(Math.atan2(camera.x+2.7,camera.z+5.1),.045)
        return tick()
      },
      stairs(){
        for(const [x,z] of [[.18,-1.48],[.18,-5.4],[9.1,-5.4],[11.65,-5.4],[11.65,-6.28],[13.7,-6.28]])
          walk(x,z)
        turn(Math.PI,.415)
        return tick()
      },
      window(){
        walk(13.7,1.02)
        walk(11.65,1.02)
        turn(Math.PI,-.118)
        return tick()
      },
      outlook(){
        walk(11.65,-3.84)
        walk(11.08,-3.84)
        turn(1.748,-.295)
        return tick()
      },
      bridge(){
        walk(11.65,-3.84)
        walk(11.65,5.2)
        turn(1.222,-.194)
        return tick()
      },
      bridgeEnd(){
        walk(11.24,11.8)
        return tick()
      },
      returnUnderBridge(){
        // Retrace the upper route without a jump, then enter the same
        // gatehouse from below and leave by the door facing the bell.
        for(const [x,z] of [[11.24,5.2],[11.65,1.02],[13.7,1.02],[13.7,-6.28],
          [11.65,-6.28],[11.65,-5.4],[6.22,-5.4],[6.22,-2.28],[5.68,.57],
          [5.68,4.76],[11.24,4.76],[11.24,11.81],[4.32,11.81]])walk(x,z)
        return tick()
      },
      west(){
        tap('KeyR')
        for(let i=0;i<10;i++)tick()
        // Clear the near boulder, then turn to face the balcony.
        walk(2.5,8.6);walk(-4.58,8.55)
        turn(1.07,.142)
        return tick()
      },
      gate(){
        walk(-5.6,6.49)
        turn(-2.69,.16)
        return tick()
      },
      boost(){
        turn(Math.PI/2,.05)
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
        tap('ShiftLeft')
        for(let i=0;i<10;i++)tick()
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
        for(let i=0;i<8;i++)tick()
        return camera
      },
      room(){
        walk(-15.1,6.49)
        turn(-1.28,-.27)
        return tick()
      },
      roof(){
        walk(-10.4,6.49)
        walk(-10.4,3.81)
        tap('KeyF')
        this.boost()
        tap('KeyF')
        turn(-1.06,-.424)
        return tick()
      },
      frame(){
        tick()
        const fx=document.getElementById('fx'),ctx=fx.getContext('2d')
        const center=ctx.getImageData(fx.width/2-2,fx.height/2-2,4,4).data
        const crosshair=center.some((alpha,i)=>i%4===3&&alpha>190)
        const playing=document.body.classList.contains('play')
        return {camera,crosshair,playing,width:fx.width,height:fx.height}
      }
    }
  })

  const wait=fn=>page.waitForFunction(fn,null,{polling:100})
  const ready=()=>wait(()=>document.querySelector('#start:enabled'))
  const click=id=>page.evaluate(id=>document.getElementById(id).click(),id)
  async function launch(){
    await ready()
    await click('start')
    await wait(()=>document.body.classList.contains('play')&&document.pointerLockElement)
    return page.evaluate(()=>window.courtyardProbe.start())
  }
  const scenic=new Set(['花村出门餐馆','花村街机厅三层','花村大殿挂画','花村后平台','花村石院门洞','花村上层转巷','花村货车街口','花村高廊转角'])
  async function photo(name){
    await page.setViewportSize(full)
    await wait(()=>document.getElementById('fx').width===1440)
    const clean=process.argv.includes('--compare')||scenic.has(name)
    if(clean){
      await page.keyboard.press('h')
      assert.equal(await page.isVisible('#hud'),false)
      assert.equal(await page.isVisible('#fx'),false)
    }
    const result=await page.evaluate(()=>window.courtyardProbe.frame())
    const path=fileURLToPath(new URL(name+'.jpg',import.meta.url))
    await page.screenshot({path,type:'jpeg',quality:96})
    if(clean){
      await page.keyboard.press('h')
      assert.equal(await page.isVisible('#hud'),true)
      assert.equal(await page.isVisible('#fx'),true)
    }
    console.log(name,JSON.stringify(result))
    assert.ok(result.playing&&result.crosshair,name+' HUD missing')
    assert.equal(result.height,full.height)
    await page.setViewportSize(transit)
    await wait(()=>document.getElementById('fx').width===480)
    return result.camera
  }

  await page.goto(new URL('Re-Hanamura.html',import.meta.url).href,{timeout:120000})
  await ready()
  assert.notEqual(await page.getAttribute('#island','aria-pressed'),'false','Island should be the default')
  await click('hanamura')
  await ready()
  assert.equal(await page.inputValue('#target'),'ana')
  if(['--route','--compare','--tour','--links','--sections','--interior'].some(a=>process.argv.includes(a))){
    const select=async origin=>{
      if(await page.evaluate(()=>!!document.pointerLockElement)){
        await page.evaluate(()=>document.exitPointerLock())
        await wait(()=>!document.body.classList.contains('play'))
      }
      await page.evaluate(value=>{
        const sel=document.querySelector('#origin')
        sel.value=value;sel.dispatchEvent(new Event('change',{bubbles:true}))
      },origin)
      await page.waitForTimeout(1250)
      return launch()
    }
    const follow=(points,yaw,pitch=0)=>page.evaluate(args=>window.courtyardProbe.walkRoute(...args),[points,yaw,pitch])
    const at=async (name,y)=>{
      const c=await photo(name)
      assert.ok(Math.abs(c.y-y-1.68)<.08,'Player elevation '+c.y)
    }
    const keep=(points,yaw,pitch)=>follow(points.map(toGarden),yaw==null?null:yaw+keepAngle,pitch)
    // From the garden enter through the main stair and turn into the
    // shoji hall. The ground-floor shortcut through the retaining wall
    // is closed. Replay this descent in both directions without jumping.
    const toFoyer=[[54.357,2],[54.357,10.2],[54.053,14.941]]
    const lowerDoor=[[58.674,14.941],[58.674,13.22],[58.29,12.984],[58.29,10.27],[58.208,8.75]]
    const toLowerDoor=async()=>{
      await follow([[27,3.3],[28,-.85],[37,-.85],[37.07,2.88],[39.5,4]])
      await keep([[45,2],[47,2],[53,2],...toFoyer,...lowerDoor])
    }
    const turnUpToPoint=()=>keep([[58.227,5.41],[62.57,5.41],[62.57,10.694],[64.64,10.315],
      [64.64,8.13],[66,8.13],[66.8,7.56]],.02,.056)
    const acrossPit=[[58.254,2],[57.899,-3.26]]
    const outToCliff=[[57.899,-11.984],[59.438,-11.984],[59.438,-13.86]]
    const cliffReturn=[[66.299,-10.215],[65.57,-9.662],[61.233,-9.662],[60.472,-11.644],
      [57.864,-11.644],[57.864,-7.39],[57.43,2]]
    const highFromCliff=()=>keep(cliffReturn,-1.57,-.17)
    const throughDiner=()=>follow([[-8,58.85],[-8,46.51],[4.219,46.51],[4.219,40.64],[4.219,36.58]],.76,.24)
    if(process.argv.includes('--interior')){
      // Record the exact turns at the two trouble spots while controlling
      // the compiled file with mouse and keyboard through the game loop.
      await select('b')
      await keep(toFoyer, -1.51, -.226)
      await at('花村纸廊下梯',1.9504)
      await keep([[58.674,14.941],[58.909,15.744]],.201,.041)
      await at('花村储物间回看',.22)
      await keep([[58.674,13.22],[58.29,11.91]],-3.056,.006)
      await at('花村双柜石室',.22)
      await keep([[58.29,10.27],[58.032,7.41]],-2.984,.088)
      await at('花村坑底看门',.22)
      await keep([[57.937,4.739]],-2.294,.155)
      await at('花村坑底木梯',.22)
      await keep([[58.227,5.41],[62.57,5.41]],Math.PI,.22)
      await at('花村折梯中段',1.56904)
      await keep([[62.57,10.315],[63.125,10.315]],-1.453,.043)
      await at('花村点旁小间',3.2944)
      await keep([[67.506,10.315],[64.64,10.315],[64.64,7.89],[66.19,7.89],[67.2,7.89],[67.2,-4.19],[70.09,-4.19],
        [70.09,-7.76],[70.09,-10.43],[67.022,-10.34]],2.774,-.02)
      await at('花村木台看小间',4.2352)
      await keep([[66.299,-8.715],[66.299,-6.94],[63.212,-6.94]],-1.529,-.038)
      await at('花村小间向外',4.2352)
      await keep([[66.299,-6.94],...cliffReturn.slice(0,4)],1.54,.037)
      await at('花村侧梯落脚',5.5624)
      await keep([...cliffReturn.slice(4),[57.37,-2.75]],-.127,-.019)
      await at('花村横廊回望',6.772)
      await keep([[57.864,-7.39],[57.864,-11.644],[60.472,-11.644],[61.233,-9.662],
        [65.57,-9.662],[66.299,-10.215],[66.299,-13.86],...[...outToCliff].reverse()],Math.PI,-.34)
      await at('花村木台下口',3.1096)
      await keep([...[...acrossPit].reverse(),[58.208,8.75],...[...lowerDoor].reverse(),
        ...[...toFoyer].reverse(),[58.62,1.71]],-1.618,.117)
      await at('花村下层回桥',4.3192)
    }else if(process.argv.includes('--sections')){
      // Check the full descent from the street loft and the lower
      // passages with real input. No camera repositioning inside a route.
      await select('town')
      await follow([[-8,55],[-8,44],[-6.3,41.2],[-6.3,33.01],[-9.16,32.92],[-21.82,32.92],
        [-21.82,26.61],[-12,26.61],[-12,37.79],[-2.87,37.79],[-2.87,33],[2.395,33]],.018,-.109)
      await at('花村左门实机',5.19)
      await follow([[2.395,27.42],[2.395,21]],Math.PI-.12,.57)
      await at('花村门前街实机',.86)
      await follow([[2.395,22],[-2.54,22],[-2.54,24.8]],Math.PI,.105)
      await at('花村厨房右门',.86)
      await follow([[-2.54,28.4],[-2.54,31.65],[4.08,31.65]],-1.57,-.143)
      await at('花村厨房过道',1.76)
      await follow([[9.23,31.65],[-2.54,31.65],[-2.54,22]],0,.04)
      await at('花村厨房出门',.86)
      await select('garden')
      await follow([[27,3.3],[28,-.85],[33.74,-.85],[33.74,1.18]],Math.PI,-.038)
      await at('花村亭内实机',1)
      await follow([[33.74,7.76]],0,.058)
      await at('花村亭外实机',.86)
      await follow([[33.74,3.29],[33.74,-.65]],0,.044)
      await at('花村小亭出门',.86)
      await select('garden')
      await follow([[27,3.3],[29.78,4.356],[30.547,5.509],[31.573,6.326],[31.947,7.645],[32.048,9.15],
        [32.048,15.06],[32.048,19.13],[45.03,19.13],[45.03,14.6],[45.03,9.21]],.07,.043)
      await at('花村桥底返庭',.86)
      await select('garden')
      await toLowerDoor()
      await keep([...[...lowerDoor].reverse(),[54.053,14.941]],0,.156)
      await at('花村储物间转身',1.9504)
      await keep([[54.357,10.2],[54.357,2]],-Math.PI/2,.066)
      await at('花村纸廊出门',3.748)
      await keep([...toFoyer.slice(1),...lowerDoor,...acrossPit],.05,.063)
      await at('花村低门横穿',.22)
      await keep(outToCliff,-1.57,.11)
      await at('花村低门出梯',3.1096)
      await keep([[66.299,-13.86],[66.299,-10.215]])
      await highFromCliff()
      await at('花村木架转高台',7.3432)
    }else if(process.argv.includes('--links')){
      await select('garden')
      await follow([[27,3.3],[26.62,6.28],[26.62,14.5],[32.05,14.5]],1.34,-.25)
      await at('花村石阶平台',5.976)
      await follow([[37,14.5],[46.3,14.5],[46.8,16.68],[48.8,16.68],[49.92,16.68],[49.92,15.36]])
      await keep([[46.3,14.5],[47.375,14.5],[47.375,19],[46.34,21.98]],-.15,-.16)
      await at('花村外墙实机',5.5624)
      await keep([[47.375,19],[47.375,14.5],[54.49,14.5],[57.43,14.5],[57.43,8.51],[57.43,2]],-1.57,-.17)
      await at('花村高台实机',7.3432)
      await keep([[57.864,-7.14],[57.864,-11.644],[60.472,-11.644]],-1.44,-.19)
      await at('花村木架实机',5.5624)
      await keep([[57.864,-11.644],[57.864,-7.14],[57.43,2],[57.43,8.51],[57.43,14.5],[47.375,14.5]],Math.PI,.02)
      await at('花村石庭入口',5.5624)
      await select('attack')
      await follow([[-1,67.9],[-11,67.9],[-16.8,67.9]],-.21,.04)
      await at('花村侧门实机',.86)
      await follow([[-16.8,58.85]])
      await throughDiner()
      await at('花村穿楼实机',1.76)
      await follow([[4.219,31.65],[9.35,31.65]],-3.035,.104)
      await at('花村面馆出门',.86)
    }else if(process.argv.includes('--compare')){
      const climb=(...args)=>page.evaluate(args=>window.courtyardProbe.climb(...args),args)
      await select('garden')
      await follow([[19.2,4.18]],-1.482,-.66)
      await climb(4,-1.482,-.744)
      await photo('花村庭院俯瞰')
      await page.evaluate(()=>window.courtyardProbe.resumeCooldown())
      await select('town')
      await follow([[-8,55],[-8,44],[-6.3,41.2],[-6.3,33.01],[-5,22]],-2.97,-.78)
      await climb(7,-2.97,-.78)
      await photo('花村町俯瞰')
      await page.evaluate(()=>window.courtyardProbe.resumeCooldown())
      await select('defense')
      await keep([[89.8,2],[80,2],[80,8],[77.5,8],[77.5,10.59],[67.21,10.59],[67.21,8.539]],1.03,-.066)
      await at('花村右上侧室',6.772)
      await keep([[63.47,8.539],[63.47,14.5],[57.44,14.5],[57.64,8.539],[57.64,2],[57.64,-2.91]],-2.33,-.236)
      await at('花村大殿全景',6.772)
      await keep([[57.64,2]],-Math.PI/2,.115)
      await at('花村双龙屏风',7.3432)
      await select('garden')
      await toLowerDoor()
      await keep([...[...lowerDoor].reverse(),[60.29,14.941]],1.46,.12)
      await at('花村右下侧室',.22)
      await keep(lowerDoor)
      await turnUpToPoint()
      await at('花村台基',3.2944)
    }else if(process.argv.includes('--tour')){
      for(const [key,name,y] of [['attack','街机厅',.86],['town','拉面街',.86],['garden','樱花庭院',.86],['b','天守阁',4.3192],['defense','灯笼厅',4.504],['tea','茶室',.86]]){
        await select(key)
        await at('花村'+name,y)
      }
    }else{
      await select('attack')
      await at('花村街机厅',.86)
      await follow([[-1,68.8],[-10.1,68.8],[-10.1,79.55],[-3.9,79.55],[-2.75,77.64]],-.157,-.145)
      await at('花村街机厅二层',4.21)
      await follow([[-3.9,79.55],[-10.1,79.55],[-10.1,81.8],[-1.6,81.8],[-1.6,78.8],[-2.8,78.15]],-.298,-.39)
      await at('花村街机厅三层',7.56)
      await follow([[-1.6,78.8],[-1.6,81.8],[-10.1,81.8],[-10.1,68.8],[-1,68.8],[-1,62.21]],0,.45)
      await at('花村出门餐馆',.86)
      await follow([[-8.46,60.28]],-.863,.377)
      await at('花村拉面街',.86)
      await follow([[-1,58.85]],Math.PI,.27)
      await at('花村街机厅外',.86)
      await throughDiner()
      await at('花村店内台阶',1.76)
      await follow([[4.219,40.64],[4.219,46.51],[-8,46.51],[-8,44],[-6.3,41.2]],-.084,.16)
      await at('花村货车街口',.86)
      await follow([[-6.3,33.01],[-5,22],[2.8,22],[2.8,14],[4.35,11.81],[11.24,11.81],
        [11.24,4.76],[18,4.76],[24.42,3.33]],-Math.PI/2,.205)
      await at('花村樱花庭院',.86)
      await follow([[27,3.3],[29.78,4.356],[30.547,5.509],[31.573,6.326],[31.947,7.645],[33.74,7.65],[33.74,3.29]],0,.03)
      await at('花村六角祠',1)
      await follow([[33.74,-.85],[37,-.85],[37.07,2.88],[39.5,4],toGarden([45,2])],-.936,.248)
      await at('花村庭院正门',.86)
      await keep([[47,2],[53,2]],-Math.PI/2,.21)
      await at('花村天守外廊',3.748)
      await keep([[53,2],[58.62,1.71]],-1.618,.117)
      await at('花村天守阁',4.3192)
      await keep([[66,2],[67.2,2],[67.2,-4],[76,-4],[80,-4],[80,2],[89.8,2],[90.86,-.95]],1.89,.134)
      await at('花村灯笼厅',4.504)
      await select('defense')
      await keep([[89.8,2],[80,2],[80,8],[77.5,8],[77.5,10.59],[67.21,10.59],[67.21,8.539],[65,8.539]],-.25,-.24)
      await at('花村大殿二层',6.772)
      await select('tea')
      await at('花村茶室',.86)
      await follow([[17.1,4.76],[24.35,3.3],[27,3.3],[26.62,6.28],[26.62,14.5],[38,14.5]],-.46,-.14)
      await at('花村高廊',5.5624)
      await follow([[46.8,14.5]])
      await keep([[45.5,14.5],[47.375,14.5],[47.375,18.37]],Math.PI,-.078)
      await at('花村高廊转角',5.5624)
      await keep([[47.375,14.5],[54,14.5],[63.47,14.5],[63.47,8.539]],-.25,-.24)
      const q=await page.evaluate(()=>window.courtyardProbe.ultimate())
      assert.ok(Math.abs(q.landed.y-8.452)<.05,'Q moved out of high gallery')
      await select('garden')
      await toLowerDoor()
      await keep([[58.208,2]],-1.57,.036)
      await at('花村桥下',.22)
      await turnUpToPoint()
      await keep([[66.8,2]],-1.57,.555)
      await at('花村大殿挂画',3.2944)
      await select('tea')
      await follow([[17.1,-8.625],[24.33,-8.625],[24.33,-13.805],[22.566,-13.805],[22.115,-12.29],[17.12,-12.23],[12.55,-11.99],[7,-11.99]],-1.57,.021)
      await at('花村石院门洞',.04)
      await follow([[2.95,-11.29],[-2.7,-11.29]],-1.51,.02)
      await at('花村后平台',.86)
      await follow([[2.95,-11.29],[7,-11.99],[12.55,-11.99],[17.12,-12.23],[22.115,-12.29],[22.566,-13.805],[24.33,-13.805],[24.33,-9.35]],-2.974,.025)
      await at('花村后门',2.98)
      const stair=[[24.33,-6.812],[27.548,-6.812],[27.548,-3.377],[30.862,-3.693]]
      await follow(stair,-2.91,-.215)
      await at('花村临窗实机',4.28)
      await follow([[27.548,-3.377],[27.548,-6.812],[32.944,-7.624],[32.944,-1.136]],0,.053)
      await at('花村院内看楼',.86)
      await follow([[32.944,-4.094],[32.944,-7.624],[27.548,-7.624],[27.548,-6.812]],1.553,.036)
      await at('花村折梯出巷',2.98)
      await follow([[24.33,-6.812],[24.33,-7.25]],Math.PI,-.084)
      await at('花村屋后尽头',2.98)
      await select('garden')
      await toLowerDoor()
      await keep([...acrossPit,outToCliff[0],[56.79,-11.984]],1.63,.065)
      await at('花村木台边缘',3.1096)
      await keep([...outToCliff,[66.299,-13.86],[66.299,-6.94]],1.53,-.032)
      await at('花村柜房实机',4.2352)
      await keep([[66.299,-10.215],[68.21,-12.79]],Math.PI,-.014)
      await at('花村木架双门',4.2352)
      await keep([[70.09,-10.43],[70.09,-7.76]],Math.PI,-.27)
      await at('花村门内下阶',4.2352)
      await keep([[70.09,-4.19],[67.2,-4.19],[67.2,2]],-2.936,.196)
      await at('花村木门进点',3.2944)
      await keep([[67.2,-4.19],[70.09,-4.19]],0,.13)
      await at('花村反向出门',3.2944)
      await keep([[70.09,-7.76],[70.09,-10.43],[66.299,-10.215]],1.57,.034)
      await at('花村木架返程',4.2352)
      await highFromCliff()
      await at('花村横梁实机',7.3432)
      await select('town')
      await follow([[-8,55],[-8,44],[-6.3,41.2],[-6.3,33.01],[-9.16,32.92],[-21.82,32.92],[-21.82,26.61],[-12,26.61],[-12,37.79]],-1.57,-.177)
      await at('花村上层转巷',5.19)
      await follow([[-2.87,37.79],[-2.87,33],[-2.87,37.79],[10.5,37.79]],1.57,-.048)
      await at('花村贯通天桥',5.19)
      await follow([[18.96,37.79],[18.96,49.55],[9.15,49.55]],1.57,.128)
      await at('花村桥东落街',.86)
    }
    assert.deepEqual(errors,[])
  }else{
  await launch()
  const start=await photo('花村实机')
  assert.ok(Math.hypot(start.x-4.35,start.z-11.19)<.5&&Math.abs(start.y-2.54)<.05,'Unexpected spawn point')
  assert.ok(Math.abs(start.yaw-.42)<.02&&Math.abs(start.pitch+.05)<.02,'Unexpected spawn orientation')

  try{
    await page.evaluate(()=>window.courtyardProbe.ana())
    const ana=await photo('花村安娜')
    assert.ok(Math.hypot(ana.x-3.35,ana.z-5.61)<2.4,'Ana is too far away')
    const shots=await page.evaluate(()=>window.courtyardProbe.drill())
    console.log('安娜伤害和刷新',shots)
    assert.ok(shots.full>shots.first&&shots.first>0&&shots.killed&&shots.empty===0)
    assert.equal(shots.restored,shots.full)
    assert.equal(shots.hidden,0)
    assert.equal(shots.shown,shots.full)
    await page.evaluate(()=>window.courtyardProbe.bridgeView())
    await photo('花村木桥')
    await page.evaluate(()=>window.courtyardProbe.facade())
    const facade=await photo('花村侧楼外景')
    assert.ok(Math.abs(facade.pitch-.188)<.02,'Courtyard roof out of frame')
    await page.evaluate(()=>window.courtyardProbe.door())
    await photo('花村楼梯入口')
    await page.evaluate(()=>window.courtyardProbe.backToGarden())
    await page.evaluate(()=>window.courtyardProbe.inside())
    const hall=await photo('花村钟楼')
    assert.ok(hall.z<-.9&&hall.y>2.3,'Did not reach the raised floor inside the bell tower')
    const q=await page.evaluate(()=>window.courtyardProbe.ultimate())
    console.log('室内 Q',q)
    assert.ok(q.high.y>hall.y&&q.high.y<6.16)
    assert.ok(Math.abs(hall.y-q.landed.y)<.03)
    await page.evaluate(()=>window.courtyardProbe.stairs())
    const stairs=await photo('花村室内楼梯')
    assert.ok(Math.abs(stairs.y-2.54)<.05,'Did not enter the stair hall')
    await page.evaluate(()=>window.courtyardProbe.window())
    const gallery=await photo('花村侧楼二层')
    assert.ok(Math.abs(gallery.y-6.13)<.05,'Did not climb the stairs to the open window')
    await page.evaluate(()=>window.courtyardProbe.outlook())
    await photo('花村二层窗口')
    await page.evaluate(()=>window.courtyardProbe.bridge())
    const bridge=await photo('花村桥上')
    assert.ok(Math.abs(bridge.y-6.13)<.05,'Did not reach the bridge deck')
    const end=await page.evaluate(()=>window.courtyardProbe.bridgeEnd())
    assert.ok(end.z>11.6&&Math.abs(end.y-6.13)<.05,'Did not cross the bridge into the gatehouse')
    const lower=await page.evaluate(()=>window.courtyardProbe.returnUnderBridge())
    assert.ok(lower.x<4.5&&Math.abs(lower.y-2.54)<.05,'Lower gatehouse route blocked')
    await page.evaluate(()=>window.courtyardProbe.west())
    await photo('花村左翼')
    await page.evaluate(()=>window.courtyardProbe.gate())
    await photo('花村大门')
    const balcony=await page.evaluate(()=>window.courtyardProbe.boost())
    console.log('Shift 上台',balcony)
    assert.ok(balcony.x<-8.55&&balcony.x>-12.6&&Math.abs(balcony.y-4.58)<.05,'Uppercut missed balcony')
    await page.evaluate(()=>window.courtyardProbe.room())
    const room=await photo('花村二楼')
    assert.ok(room.x<-14.9&&Math.abs(room.y-4.58)<.05,'Did not enter upper room')
    const second=await page.evaluate(()=>window.courtyardProbe.ultimate())
    console.log('楼内 Q',second)
    assert.ok(second.high.y>room.y&&second.high.y<5.43)
    assert.ok(Math.abs(room.y-second.landed.y)<.03,'Q landed on the wrong floor')
    await page.evaluate(()=>window.courtyardProbe.roof())
    const roof=await photo('花村屋顶')
    assert.ok(roof.x<-12.6&&roof.y>7.45,'Could not reach the tiled roof from the balcony')
    const top=await page.evaluate(()=>window.courtyardProbe.ultimate())
    assert.ok(Math.abs(roof.y-top.landed.y)<.03,'Q teleported through the roof')
  }finally{
    await page.evaluate(()=>document.exitPointerLock())
    await wait(()=>!document.body.classList.contains('play'))
    await click('island')
    // Edge temporarily disallows reacquiring pointer lock after release.
    await page.waitForTimeout(1350)
    const island=await launch()
    console.log('工坊岛屿',JSON.stringify(island))
    assert.ok(Math.hypot(island.x,island.z-12)<.5,'Switch back to island failed')
  }
  assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
