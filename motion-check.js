import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,500))})
 // Manually advance the browser animation clock to compare corresponding frames.
 await page.addInitScript(()=>{
   window.requestAnimationFrame=fn=>{window.tick=fn;return 1}
 })
 await page.goto(pathToFileURL(resolve('Re-Hanamura.html')).href)
 await page.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:100})
 await page.evaluate(()=>document.querySelector('#start').click())
 await page.waitForFunction(()=>document.body.classList.contains('play'),null,{polling:100,timeout:3000})
 const url=await page.evaluate(()=>{
   const full=document.createElement('canvas')
   full.width=1600;full.height=900
   const c=full.getContext('2d')
   let now=performance.now(),t=0,count=0
   const key=code=>{
     window.dispatchEvent(new KeyboardEvent('keydown',{code}))
     window.dispatchEvent(new KeyboardEvent('keyup',{code}))
   }
   const frame=at=>{
     while(t<at){
       const dt=Math.min(25,at-t);t+=dt;now+=dt
       window.tick(now)
     }
     const x=count%5*320,y=Math.floor(count/5)*180
     for(const id of ['screen','fx'])c.drawImage(document.getElementById(id),x,y,320,180)
     const name=({4:'slam-guide',11:'launch',14:'target',18:'landing'})[count]
     if(name){
       const shot=document.createElement('canvas')
       shot.width=960;shot.height=540
       for(const id of ['screen','fx'])shot.getContext('2d').drawImage(document.getElementById(id),0,0)
       window.shots??={}
       window.shots[name]=shot.toDataURL('image/jpeg',.95)
     }
     count++
   }
   const seq=(code,times)=>{
     key('KeyR'); window.tick(now+=25);t=0;key(code)
     times.forEach(frame)
   }
   seq('ShiftLeft',[90,160,295,525])
   for(let i=0;i<11;i++)window.dispatchEvent(new MouseEvent('mousemove',{movementY:25}))
   frame(735)
   seq('KeyE',[125,205,300,355,455])
   seq('KeyQ',[110,190,285,371,730])
   key('KeyQ');t=0
   ;[183,740,912,1070,1350].forEach(frame)
   key('KeyR');window.tick(now+=25);t=0
   key('KeyV');frame(119)
   window.dispatchEvent(new MouseEvent('mousedown',{button:0}));frame(470)
   window.dispatchEvent(new MouseEvent('mouseup',{button:0}))
   window.dispatchEvent(new MouseEvent('mousedown',{button:2}));frame(1030)
   window.dispatchEvent(new MouseEvent('mouseup',{button:2}));frame(1240);frame(1800)
   return full.toDataURL('image/jpeg',.93)
 })
 assert.deepEqual(errors,[])
 for(const [key,data] of Object.entries(await page.evaluate(()=>window.shots)))
   writeFileSync(key+'.jpg',Buffer.from(data.split(',')[1],'base64'))
 writeFileSync('motion-check.jpg',Buffer.from(url.split(',')[1],'base64'))
 console.log('25 motion frames checked')
}finally{await browser.close()}
