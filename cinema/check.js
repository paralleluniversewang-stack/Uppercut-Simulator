// Offline QA for the distributed file. No instrumented game bundle.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'

const root=resolve(process.argv[2]||'cinema/cache/check')
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('online request')})
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|incomplete framebuffer|program not valid|WebGL: INVALID/.test(m.text())){
      console.error(m.text().slice(0,640));errors.push(m.text().slice(0,90))
    }
  })
  await page.addInitScript(()=>{
    let fn,now=0
    window.requestAnimationFrame=f=>{fn=f;return 1}
    window.tick=()=>{fn(now+=16);return document.querySelector('#screen').getContext('webgl2').getError()}
  })
  page.setDefaultTimeout(90000)
  await page.goto(new URL('../Re-Hanamura.html#hanamura/garden',import.meta.url).href)
  await page.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:180})
  const fonts=await page.evaluate(()=>[...document.fonts].map(f=>[f.family,f.status]))
  console.log('fonts',fonts)
  assert.equal(fonts.filter(f=>f[1]==='loaded').length,3)
  for(const [name,mode,origin] of [['garden','fine','garden'],['hall','film','b'],
    ['arcade','film','attack'],['lantern','fast','defense'],['gate','film','a'],['street','fine','town']]){
    await page.evaluate(([mode,origin])=>{
      const set=(id,value)=>{const el=document.getElementById(id);el.value=value;el.onchange()}
      set('origin',origin);set('quality',mode)
      document.querySelector('#target').value='none'
      document.querySelector('#target').dispatchEvent(new Event('change'))
    },[mode,origin])
    assert.equal(await page.evaluate(()=>window.tick()),0)
    if(!errors.length&&name==='garden')await page.screenshot({path:join(root,'menu.png')})
    await page.evaluate(()=>document.body.classList.add('play','scenic'))
    assert.equal(await page.evaluate(()=>window.tick()),0)
    await page.screenshot({path:join(root,name+'.png')})
    console.log(name,mode,await page.locator('#screen').evaluate(c=>[c.width,c.height]))
    await page.evaluate(()=>document.body.classList.remove('play','scenic'))
  }
  for(const width of [1366, 960, 800, 640, 480]){
    await page.setViewportSize({width,height:600})
    const fits=await page.locator('#choices').evaluate(c=>c.getBoundingClientRect().left>=0&&
      c.getBoundingClientRect().right<=innerWidth&&c.scrollWidth<=c.clientWidth+1)
    assert.ok(fits,'menu overflows at '+width)
  }
  assert.deepEqual(errors,[])
  console.log('All quality modes passed')
}finally{await browser.close()}
