// Run from the project root with node cinema/export.js <working directory>.
// A real canvas is required for the dynamic shop signs, paper and rake marks.
// Only local memory crosses the browser bridge. No HTTP server is started.
import {mkdirSync,writeFileSync,openSync,writeSync,closeSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {stageDefines} from '../stage-assets.js'
import {finishes} from '../surface-library.js'

const out=resolve(process.argv[2]||'cinema/cache')
mkdirSync(join(out,'maps'),{recursive:true})
const bundle=await build({entryPoints:['cinema/extract.js'],write:false,bundle:true,
  define:stageDefines(),minify:true,target:'es2022'})
const browser=await chromium.launch({channel:process.env.FILM_BROWSER||'msedge',headless:true})
const file=openSync(join(out,'data.bin'),'w')
try{
  const page=await browser.newPage()
  page.on('pageerror',err=>console.error(err))
  await page.route('**/*',route=>route.abort())
  await page.exposeFunction('writeBlock',block=>writeSync(file,Buffer.from(block,'base64')))
  await page.exposeFunction('writeMap',(id,base64)=>{
    if(!Number.isInteger(id))throw Error('unexpected map id')
    writeFileSync(join(out,'maps',id+'.png'),Buffer.from(base64,'base64'))
  })
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  const data=await page.evaluate(()=>window.extractScene())
  writeFileSync(join(out,'scene.json'),JSON.stringify({...data,finishes}))
  console.log(data.meshes.length,'meshes,',data.materials.length,'materials,',
    data.lamps.length,'lamps,',data.maps,'maps,',data.length,'bytes')
}finally{
  closeSync(file)
  await browser.close()
}
