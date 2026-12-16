// Run after npm run build. Exercise the actual offline page, including
// rendered E pixels, HUD text and the view matrix delivered to WebGL.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await page.addInitScript(()=>{
    let now=0,labels=[],camera=null
    const probe=document.createElement('canvas')
    probe.width=960;probe.height=540
    const ctx=probe.getContext('2d',{willReadFrequently:true})
    window.requestAnimationFrame=fn=>{window.tick=fn;return 1}
    const gfx=WebGL2RenderingContext.prototype,locations=new WeakSet()
    const get=gfx.getUniformLocation,write=gfx.uniformMatrix4fv
    gfx.getUniformLocation=function(program,name){
      const result=get.call(this,program,name)
      if(result&&name==='viewMatrix')locations.add(result)
      return result
    }
    gfx.uniformMatrix4fv=function(loc,transpose,m,...extra){
      // Ignore the separate arm camera at the origin.
      if(locations.has(loc)&&Math.hypot(m[12],m[13],m[14])>.5){
        camera=[Math.atan2(m[2],m[10]),Math.asin(-m[6])]
      }
      return write.call(this,loc,transpose,m,...extra)
    }
    const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText
    proto.fillText=function(s,x,y,...args){
      if(this.canvas.id==='fx'&&Math.abs(x-480)<40&&y>265&&y<400)labels.push(String(s))
      return fill.call(this,s,x,y,...args)
    }
    const step=ms=>{
      while(ms>0){
        const dt=Math.min(30,ms)
        window.tick(now+=dt);ms-=dt
      }
      if(!camera)throw Error('World camera uniform was not observed')
      return camera
    }
    function key(code){
      for(const name of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(name,{code}))
    }
    function mouse(movementX,movementY){
      const e=new MouseEvent('mousemove',{movementX,movementY,bubbles:true})
      Object.defineProperty(e,'timeStamp',{value:now})
      document.getElementById('screen').dispatchEvent(e)
    }
    function guide(airborne=false){
      // Read the WebGL layer alone. The fixed cyan ammo HUD must never
      // count as a visible preview. Exclude the hands and sky.
      ctx.drawImage(document.getElementById('screen'),0,0,960,540)
      // From the uppercut apex the far edge is lower in the picture.
      // Keep the sampling rectangle entirely below the waterline.
      const pixels=ctx.getImageData(312,airborne?320:264,336,airborne?100:57).data
      let left=0,right=0
      for(let i=0;i<pixels.length;i+=4){
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
        if(b>170&&b-r>78&&b-g>32){
          const x=(i/4)%336
          if(x<162)left++
          if(x>174)right++
        }
      }
      return [left,right]
    }
    function damage(){
      labels=[]
      key('KeyE');step(1580)
      const values=labels.map(Number).filter(Number.isFinite)
      return {max:Math.max(...values),last:values.at(-1)}
    }
    const distance=(a,b)=>Math.hypot(Math.atan2(Math.sin(a[0]-b[0]),Math.cos(a[0]-b[0])),a[1]-b[1])
    function cameraProbe(){
      now=performance.now()
      const initial=step(230)
      mouse(2000,-1700)
      const spike=distance(initial,step(75))
      let previous=camera,largest=0
      for(let i=0;i<7;i++){
        mouse(22,0)
        const next=step(17)
        largest=Math.max(largest,distance(previous,next));previous=next
      }
      const turn=distance(initial,step(75))
      return {spike,largest,turn}
    }
    window.check={
      slam(){
        now=performance.now()
        key('KeyR');step(300)
        const ground=guide(),flat=damage()
        key('KeyR');step(150);key('ShiftLeft');step(590)
        const air=guide(true),aerial=damage()
        key('KeyR');step(200)
        return {ground,air,flat,aerial}
      },
      cameraProbe
    }
  })
  const launch=async()=>{
    await page.evaluate(()=>document.getElementById('start').click())
    await page.waitForFunction(()=>document.body.classList.contains('play'),null,{polling:100,timeout:4000})
  }
  await page.goto(new URL('Re-Hanamura.html',import.meta.url).href)
  await page.waitForFunction(()=>!document.getElementById('start').disabled,null,{polling:100})
  await launch()
  const slam=await page.evaluate(()=>window.check.slam())
  const first=await page.evaluate(()=>window.check.cameraProbe())
  await page.evaluate(()=>document.exitPointerLock())
  await page.waitForFunction(()=>!document.body.classList.contains('play'),null,{polling:100})
  await page.waitForTimeout(1350)
  await launch()
  const resumed=await page.evaluate(()=>window.check.cameraProbe())
  console.log(JSON.stringify({slam,first,resumed,errors}))
  assert.deepEqual(errors,[])
  for(const name of ['ground','air'])assert.ok(slam[name].every(n=>n>45),name+' E preview missing')
  assert.deepEqual(slam.flat,{max:49,last:49})
  assert.deepEqual(slam.aerial,{max:125,last:125})
  for(const result of [first,resumed]){
    assert.ok(result.spike<.12,'Isolated mouse event moved the camera')
    assert.ok(result.turn>.25&&result.turn<.40,'Normal fast turn was lost or amplified')
    assert.ok(result.largest<.12,'One frame contained a large unexpected turn')
  }
}finally{await browser.close()}
