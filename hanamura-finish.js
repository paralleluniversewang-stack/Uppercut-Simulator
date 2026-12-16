import * as T from 'three'
import {stageImage} from './stage.js'
import {finishes} from './surface-library.js'

export function palette(){
  const maps=new Map(),light={value:null},origin={value:null},scale={value:null}
  function texture(name){
    if(!maps.has(name)){
      const image=stageImage(name)
      if(!image)return null // The collision-only Node tests have no DOM.
      const map=new T.Texture(image)
      map.name=name
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=name.endsWith('Diffuse')?8:4
      map.needsUpdate=true
      maps.set(name,map)
    }
    return maps.get(name)
  }
  function make(kind){
    const {id,rough,normal,mix,mean,metalness=0}=finishes[kind]
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:rough,
      metalness,side:T.DoubleSide})
    mat.name=kind
    mat.userData.surface=kind
    if(id){
      // Scans are read as ratios relative to each channel's mean, in the
      // same encoded space used to measure that mean. Tint is scene linear.
      mat.map=texture(id+'_Diffuse')
      mat.normalMap=texture(id+'_nor_gl')
      mat.normalScale.setScalar(normal)
      mat.roughnessMap=mat.aoMap=texture(id+'_arm')
      mat.aoMapIntensity=.62
    }
    mat.customProgramCacheKey=()=>kind
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{lightField:light,fieldOrigin:origin,fieldScale:scale})
      const wood=kind==='wood'||kind==='boards'
      const decl='varying vec3 stagePosition;\n'+(wood?'varying vec3 wear;\n':'')
      shader.vertexShader=decl+(wood?'attribute vec3 finishData;\n':'')+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        stagePosition=(modelMatrix*vec4(transformed,1.)).xyz;
        ${wood?'wear=finishData;':''}`)
      shader.fragmentShader=decl+`
        uniform highp sampler3D lightField;
        uniform vec3 fieldOrigin, fieldScale;
      `+shader.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        vec3 Nworld=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
        vec3 tc=(stagePosition+.49*Nworld-fieldOrigin)*fieldScale;
        vec3 field=texture(lightField,tc).rgb;
        float inside=1.-smoothstep(.465,.5,max(max(abs(tc.x-.5),abs(tc.y-.5)),abs(tc.z-.5)));
        float sky=mix(1.,field.r,inside);
        float bounce=field.g*field.g*inside;
        float shelter=(1.-sky)*inside;
        reflectedLight.indirectDiffuse*=mix(vec3(1.06,1.10,1.15),vec3(.43,.329,.30),shelter);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(
          bounce*vec3(1.15,.48,.158)+shelter*vec3(.083,.039,.021));
        reflectedLight.indirectSpecular*=1.-.72*shelter;
        reflectedLight.indirectSpecular+=bounce*material.specularColor*vec3(.48,.22,.09);
      `)
      if(!mat.map)return
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 captured=texture2D(map,vMapUv).rgb;
        vec3 ratio=captured*vec3(${mean.map(v=>(255/v).toFixed(4)).join(',')});
        float grain=dot(ratio,vec3(.28,.58,.14));
        diffuseColor.rgb*=mix(vec3(1.),clamp(ratio,vec3(.41),vec3(1.72)),${mix.toFixed(3)});
      `).replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=roughness*clamp(.58+.64*texture2D(roughnessMap,vRoughnessMapUv).g,.62,1.14);
        ${wood?`
          float edgeDist=min(wear.x,wear.y);
          float aa=max(.001,fwidth(edgeDist));
          float edge=(1.-smoothstep(.001,.005+aa,edgeDist))*.008/(.008+aa);
          float scuff=smoothstep(.74,1.33,grain)*edge;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.269,.108),scuff*(.12+.31*wear.z));
          roughnessFactor*=1.-.2*wear.z+.16*scuff;
        `:''}
        ${kind==='paving'||kind==='boards'?`
          float pool=texture2D(map,stagePosition.xz*.136).g;
          float damp=1.-smoothstep(.37,.52,pool+.07*(grain-1.));
          roughnessFactor*=1.-.41*damp;
          diffuseColor.rgb*=1.-.126*damp;
        `:''}
        ${kind==='wall'||kind==='stone'?`
          float damp=(1.-smoothstep(.25,1.55,stagePosition.y+.47*(grain-1.)));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.72,.67),damp);
          roughnessFactor*=1.-.12*damp;
        `:''}
      `)
    }
    return mat
  }
  return {...Object.fromEntries(Object.keys(finishes).map(k=>[k,make(k)])),
    illuminate(field){
      light.value=field.texture;origin.value=field.origin;scale.value=field.scale
    }}
}
