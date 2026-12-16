import {build} from 'esbuild'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
import {FloatType} from 'three'
import {gzipSync} from 'node:zlib'
// The display dome uses the upper hemisphere. Store log radiance, retaining
// bright cloud detail for the water and the prefiltered specular reflections.
if(!existsSync('dome.gz')){
  const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(readFileSync('sky.hdr').buffer)
  const packed=Buffer.alloc(width*height/2*3)
  for(let i=0;i<packed.length;i++){
    packed[i]=Math.min(255,Math.round(58*Math.log2(1+data[i+Math.floor(i/3)]*4)))
  }
  writeFileSync('dome.gz',gzipSync(packed))
}
import {stageDefines,notices} from './stage-assets.js'
const bundle=await build({entryPoints:['main.js'],define:stageDefines(),bundle:true,write:false,minify:true,loader:{'.glb':'binary','.gz':'binary'},target:'es2020',legalComments:'inline'})
const html=readFileSync('ui.html','utf8')
const license=(readFileSync('node_modules/three/LICENSE','utf8')+'\n'+notices()).replaceAll('--','- -')
const offline=html.replace('<!--script-->',()=>'<script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>\n<!--'+license+'-->')
writeFileSync('Re-Hanamura.html',offline)
// Existing local bookmarks keep working without shipping a second large bundle.
if(existsSync('上勾拳模拟器.html'))writeFileSync('上勾拳模拟器.html',offline)
