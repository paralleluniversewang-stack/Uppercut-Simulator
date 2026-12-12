import * as T from 'three'

// The channels hold grain, polishing streaks and scattered abrasion.
// Local coordinates keep detail attached throughout the move set.
function makeWear(){
  let seed=1049
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const n=1024,arr=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    arr[4*i]=Math.floor(rand()*255)
    arr[4*i+1]=128;arr[4*i+2]=0;arr[4*i+3]=255
  }
  for(let i=0;i<9200;i++){
    const x=Math.floor(rand()*n),y=Math.floor(rand()*n),v=24+196*rand()
    const len=15+rand()*240
    for(let j=0;j<len;j++)arr[(y*n+(x+j)%n)*4+1]=128+(v-128)*Math.sin(Math.PI*j/len)
  }
  for(let i=0;i<2200;i++){
    const x=rand()*n,y=rand()*n,angle=rand()*Math.PI*2
    const len=5+rand()**3*105,dx=Math.cos(angle),dy=Math.sin(angle)
    for(let j=0;j<len;j++){
      const k=(Math.floor(y+j*dy+n)%n*n+Math.floor(x+j*dx+n)%n)*4
      arr[k+2]=Math.round((80+rand()*175)*Math.sin(Math.PI*j/len))
    }
  }
  const tex=new T.DataTexture(arr,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
  tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
}
const wear=makeWear()
const metals={
  Sunset:[0xaa7934,.76,.355],Gilded:[0xe2bf80,.82,.32],Burnished:[0x603b1c,.77,.355],
  Copper:[0xb24c1d,.85,.27],Temper:[0x333442,.76,.32],Manganese:[0x37333a,.72,.32],
  Nickel:[0x625f62,.86,.29],Bright:[0xbac6cd,.89,.21],Seal:[0x131017,.13,.62],
  Ink:[0x0e0c14,.35,.56],Umber:[0x281714,.0,.65],Crimson:[0x4b1015,.01,.82],Vermilion:[0x301011,.01,.79]
}
export function finish(arms){
  const done=new Set()
  arms.traverse(o=>{
    if(!o.isMesh||done.has(o.material))return
    o.frustumCulled=false
    const m=o.material
    done.add(m)
    const type=m.name.split('.')[0]
    const params=metals[type]
    if(params){m.color.setHex(params[0]);m.metalness=params[1];m.roughness=params[2]}
    if(m.emissiveIntensity>1||/Pulse|Signal/.test(type))return
    const material=/Umber|Onyx/.test(type)?'skin':/Crimson|Binding|Vermilion/.test(type)?'wrap':'metal'
    m.customProgramCacheKey=()=>material
    m.onBeforeCompile=shader=>{
      shader.uniforms.finishMap={value:wear}
      shader.vertexShader='varying vec3 localPoint, localN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        localPoint=position; localN=normal;
      `)
      shader.fragmentShader='varying vec3 localPoint,localN; uniform sampler2D finishMap;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec3 weights=pow(abs(normalize(localN)),vec3(5.));
          weights/=max(dot(weights,vec3(1.)),.001);
          vec3 q=localPoint*3.1;
          vec3 gr=texture2D(finishMap,q.zy).rgb*weights.x+texture2D(finishMap,q.xz).rgb*weights.y+texture2D(finishMap,q.xy).rgb*weights.z;
          vec2 pore=texture2D(finishMap,q.xy*1.81+q.z*vec2(.45,1.31)).rg-.5;
          float grit=gr.x-.5;
          ${material==='metal'?`
          float scratch=gr.z;
          roughnessFactor=clamp(roughnessFactor+.105*grit+.18*(gr.y-.5)+.21*scratch,.14,.85);
          diffuseColor.rgb*=1.+.075*grit+.18*(gr.y-.5);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.69,.59),scratch*.36);
          `:material==='skin'?`
          diffuseColor.rgb*=1.+.165*grit;
          roughnessFactor+=.14*grit;
          `:`
          vec2 weave=q.xy*vec2(900.,580.)+q.z*vec2(131.,461.);
          float thread=sin(weave.x+weave.y)*cos(weave.y-weave.x);
          diffuseColor.rgb*=.94+.26*grit+.09*thread;
          `}
        `)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          normal=normalize(normal+vec3(pore.x,grit,pore.y)*${material==='metal'?'.032':'.076'});
        `)
        .replace('#include <opaque_fragment>',`
          float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
          outgoingLight+=rim*vec3(.065,.099,.14)*(.42+.58*max(0.,normal.y));
          #ifdef USE_COLOR
            outgoingLight*=mix(vec3(.08),vec3(1.),vColor.rgb);
          #endif
          #include <opaque_fragment>
        `)
    }
  })
}
