import {ConvexGeometry} from 'three/examples/jsm/geometries/ConvexGeometry.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// A metre-scale patch of pale washed gravel. The grains share detail between
// the height and albedo maps; periodic cells avoid seams, even at grazing angles.
function gravel(random) {
  const size=512,count=55,n=size*size
  const cells=Array.from({length:count*count},()=>({
    x:random(),y:random(),z:random(),brightness:random(),scale:.74+random()*.54
  }))
  const height=new Float32Array(n),tones=new Uint8Array(n*4)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++) {
    const x=i*count/size,y=j*count/size,u=Math.floor(x),v=Math.floor(y),k=j*size+i
    let d1=4,d2=4,m
    for(let row=v-1;row<=v+1;row++)for(let col=u-1;col<=u+1;col++) {
      const c=cells[(row+count)%count*count+(col+count)%count]
      const dx=x-col-c.x,dy=y-row-c.y,d=(dx*dx+dy*dy)*c.scale
      if(d<d1){d2=d1;d1=d;m=c}
      else if(d<d2)d2=d
    }
    const bevel=Math.min(1,(Math.sqrt(d2)-Math.sqrt(d1))*3.1)
    const dust=random()-.5
    height[k]=Math.sqrt(bevel)*(.53+.64*m.z-.29*d1)+dust*.18
    const col=Math.min(255,103+81*m.brightness+74*bevel+44*dust)
    tones[4*k]=col
    tones[4*k+1]=col*(.89+.08*m.z)
    tones[4*k+2]=col*(.84+.12*m.z)
    tones[4*k+3]=255
  }
  const normals=new Uint8Array(n*4)
  const normal=new T.Vector3()
  for(let j=0;j<size;j++)for(let i=0;i<size;i++) {
    const k=j*size+i
    normal.set(height[j*size+(i+size-1)%size]-height[j*size+(i+1)%size],
      height[(k+n-size)%n]-height[(k+size)%n],.75).normalize()
    normals[k*4]=127.5+127.5*normal.x
    normals[k*4+1]=127.5+127.5*normal.y
    normals[k*4+2]=127.5+127.5*normal.z
    normals[k*4+3]=255
  }
  const texture=(data,space)=>{
    const t=new T.DataTexture(data,size,size)
    if(space)t.colorSpace=space
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(22.04*.375,15.95*.375)
    t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true
    return t
  }
  return {map:texture(tones,T.SRGBColorSpace),normalMap:texture(normals)}
}

// Keep the raking pattern in metres. Fade unresolved grooves before they
// turn into moire under the shallow first-person camera.
function sand(group,random,rocks){
  const mat=new T.MeshStandardMaterial({...gravel(random),roughness:.93})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.stones={value:rocks.map(([x,z,w,d])=>new T.Vector4(x,z,2/w,2/d))}
    shader.vertexShader='varying vec2 gravelP;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n gravelP=position.xz;')
    shader.fragmentShader=`
      varying vec2 gravelP;
      uniform vec4 stones[2];
      `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=gravelP;
      vec2 gradient=vec2(0.);
      float line=p.y+.037*sin(1.42*p.x)+.019*sin(3.*p.y);
      float straight=(1.-smoothstep(.038,.11,fwidth(line)));
      float light=.99+.16*cos(line*38.)*straight;
      float variation=texture2D(map,p*.065).r;
      float grit=texture2D(map,mat2(.29,.20,-.20,.29)*p*.45).r;
      light*=.78+.18*variation+.24*grit;
      gradient.y=.17*straight*sin(line*38.);
      for(int i=0;i<2;i++){
        vec2 r=(p-stones[i].xy)*stones[i].zw;
        float d=length(r);
        float amplitude=(1.-smoothstep(1.75,1.90,d))*smoothstep(1.,1.12,d);
        float anti=1.-smoothstep(.052,.14,fwidth(d));
        float angle=30.8*(d-1.)+.13*sin(7.*r.x+4.6*r.y)+.24*(grit-.5);
        float furrow=cos(angle);
        light*=.20+.80*smoothstep(.77,1.3,d);
        light*=1.-amplitude*anti*(.12+.40*furrow+.18*cos(2.*angle));
        gradient=mix(gradient,-.65*sin(angle)*r/max(d,.001),amplitude*anti);
        float lichen=(1.-smoothstep(.76,1.17,d))*smoothstep(.51,.73,.71*variation+.29*grit);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.165,.209,.055),lichen);
      }
      diffuseColor.rgb*=light;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(gradient.x,0.,gradient.y));
    `)
  }
  const floor=new T.Mesh(new T.PlaneGeometry(22.04,15.95).rotateX(-Math.PI/2).translate(-1,0,6.4),mat)
  floor.name='Raked gravel'
  floor.receiveShadow=true
  group.add(floor)
}

function stoneMaterial(){
  const mat=new T.MeshStandardMaterial({roughness:.71})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 rockLocal; varying vec3 rockP;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n rockP=rockLocal;')
    shader.fragmentShader=`
      varying vec3 rockP;
      float stoneHash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1931,.103,.11369));
        v+=dot(v,v.yzx+19.19);
        return fract((v.x+v.y)*v.z);
      }
      float stoneNoise(vec2 p){
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(stoneHash(i),stoneHash(i+vec2(1.,0.)),f.x),
                   mix(stoneHash(i+vec2(0.,1.)),stoneHash(i+vec2(1.)),f.x),f.y);
      }
      float vein(float v,float width,float aa){
        return (1.-smoothstep(width,width+aa,abs(v)))*min(1.,2.3*width/aa);
      }
      `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      // Local coordinates follow each outcrop's dip so the exposed bedding
      // plane and quartz seams line up across neighbouring faces.
      vec2 uvRock=vec2(rockP.x+.39*rockP.z,rockP.y-.48*rockP.z);
      float aaRock=max(.001,.66*length(fwidth(uvRock)));
      float cloud=stoneNoise(uvRock*3.);
      float mineral=stoneNoise(uvRock*8.+2.*cloud);
      float flake=stoneNoise(uvRock*31.);
      float grain=mix(stoneNoise(uvRock*117.),.5,smoothstep(.008,.035,aaRock));
      float fault=(cloud-.5)*.077+(mineral-.5)*.025+(flake-.5)*.008;
      float bed=rockP.y-.29*rockP.x-.49+fault;
      float quartz=fract(.88*uvRock.x+1.13*uvRock.y+fault+.23)-.5;
      float fracture=fract(1.65*uvRock.x-.57*uvRock.y-1.24*fault)-.5;
      float seam=vein(quartz,.005,aaRock)+.67*vein(quartz-.033+.018*mineral,.0028,aaRock);
      float hair=vein(fracture,.008,aaRock)*smoothstep(.21,.67,mineral);
      float chip=vein(fracture+.014,.003,aaRock)*smoothstep(.2,.63,mineral);
      float band=vein(bed,.019,aaRock);
      float ledge=vein(bed+.027,.005,aaRock);
      vec3 slate=mix(vec3(.059,.050,.076),vec3(.194,.223,.286),cloud);
      vec3 iron=mix(vec3(.105,.080,.072),vec3(.297,.229,.159),mineral);
      vec3 tint=mix(iron,slate,.19+.71*smoothstep(-.02,.025,bed));
      float weather=smoothstep(.59,.87,.5*mineral+.25*flake+.25*grain);
      tint=mix(tint,vec3(.36,.25,.15),weather*.61);
      tint*=.69+.31*grain+.32*flake;
      float moss=(1.-smoothstep(.05,.31,rockP.y))*smoothstep(.48,.69,.40*mineral+.4*flake+.2*grain);
      tint=mix(tint,vec3(.067,.099,.025)*(.67+grain),moss);
      tint*=1.-.68*hair;
      tint*=1.-.61*band;
      tint+=vec3(.31,.30,.28)*(seam*(.17+.63*mineral)+chip*.39+ledge*.14);
      diffuseColor.rgb=tint*(.24+.76*smoothstep(-.02,.29,rockP.y));
      float relief=.041*cloud+.018*mineral+.005*flake+.002*grain-.012*band-.006*hair+.004*seam;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Derive the bump gradient in eye space from the same weathering
      // fields. No UV discontinuities at the angular breaks.
      vec3 gx=dFdx(-vViewPosition),gy=dFdy(-vViewPosition);
      vec3 tx=cross(gy,normal),ty=cross(normal,gx);
      float area=dot(gx,tx);
      vec3 offsetRock=dFdx(relief)*tx+dFdy(relief)*ty;
      normal=normalize(normal-sign(area)*offsetRock/max(abs(area),.0000001));
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.68+.21*(mineral-.5)-.33*seam-.15*ledge,.28,.9);
    `)
  }
  return mat
}

// Each outcrop comprises two oblique, intersecting slabs. The dark upper
// block overhangs the ochre foot at the break, with a chipped sunny edge.
function outcrop(parts,x,z,w,d,h,sign){
  const dz=11.8-z,dx=6.8-x,len=Math.hypot(dz,dx)
  const fx=dx/len,fz=dz/len
  const rim=[[-.94,.23],[-.75,.61],[-.32,.93],[.36,.89],[.85,.61],
             [.95,.14],[.70,-.60],[.21,-.91],[-.55,-.78],[-.92,-.33]]
  const lower=[],upper=[]
  rim.forEach(([u,v],i)=>{
    const cut=.49+.29*u+.032*Math.sin(i*3.7)
    lower.push([u,v,-.12],[u*.98,v*.99,cut])
    upper.push([u+.028,v*1.014,cut-.017])
  })
  lower.push([.18,1.03,.15],[-.56,.89,.075])
  upper.push([-.51,.45,.78],[-.28,.59,.91],[.22,.54,.988],
             [.69,.39,.927],[.82,.17,.86],[.67,-.41,.954],
             [.28,-.62,1.],[-.34,-.44,.90],[-.56,-.14,.73])
  for(const slab of [lower,upper]){
    const points=slab.map(([u,v,t])=>{
      const a=u*sign*w/2,b=v*d/2
      return new T.Vector3(x+fz*a+fx*b,t*h,z-fx*a+fz*b)
    })
    const geo=faceted(points,.11)
    const pos=geo.attributes.position,local=new Float32Array(pos.count*3)
    for(let i=0;i<pos.count;i++){
      const ax=pos.getX(i)-x,az=pos.getZ(i)-z
      local[i*3]=sign*(ax*fz-az*fx)*2/w
      local[i*3+1]=pos.getY(i)/h
      local[i*3+2]=(ax*fx+az*fz)*2/d+(sign<0?.81:0)
    }
    geo.setAttribute('rockLocal',new T.BufferAttribute(local,3))
    parts.push(geo)
  }
}

function stoneHull(x,z,w,d,h,lean,random){
  const points=[],turn=random()*Math.PI
  // The low broken skirt is embedded in gravel. The crown is sheared,
  // truncated and chipped rather than a uniformly scaled round primitive.
  for(const [elevation,size,shift] of [[-.16,.88,0],[.21,1,0],[.7,.84,.6],[.965,.53,1]]){
    for(let i=0;i<9;i++){
      const a=turn+(i+random()*.57)*Math.PI*2/9
      const u=Math.cos(a),v=Math.sin(a)
      const r=size*(.88+.16*random())
      const y=elevation+(random()-.5)*(shift===1?.06:.20)+.03*v
      points.push(new T.Vector3(x+w*(u*r*.52+shift*lean),y*h,z+d*(v*r*.52-shift*.035)))
    }
  }
  const geometry=faceted(points,.16)
  const local=geometry.attributes.position.clone()
  for(let i=0;i<local.count;i++)local.setXYZ(i,local.getX(i)*1.8,local.getY(i)*2,local.getZ(i)*2)
  geometry.setAttribute('rockLocal',local)
  return geometry
}

function faceted(points,softness){
  const geometry=new ConvexGeometry(points)
  // Blend separate facet normals with the normals of their shared corners.
  const pos=geometry.attributes.position,n=geometry.attributes.normal
  const normals=new Map(),keys=[]
  for(let i=0;i<pos.count;i++){
    const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].join('/')
    const sum=normals.get(key)||new T.Vector3()
    normals.set(key,sum.add(new T.Vector3().fromBufferAttribute(n,i)))
    keys.push(key)
  }
  const tmp=new T.Vector3()
  for(let i=0;i<pos.count;i++){
    tmp.fromBufferAttribute(n,i).lerp(normals.get(keys[i]).normalize(),softness).normalize()
    n.setXYZ(i,tmp.x,tmp.y,tmp.z)
  }
  return geometry
}

// Sub-centimetre contact shadows stay visible below the shadow-map bias.
function contacts(group,footprints){
  const geo=new T.CircleGeometry(1,18)
  const shade=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
  for(let i=1;i<shade.count;i++)shade.setXYZ(i,1,1,1)
  geo.setAttribute('color',shade)
  geo.rotateX(-Math.PI/2)
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    blending:T.MultiplyBlending,premultipliedAlpha:true,toneMapped:false})
  const mesh=new T.InstancedMesh(geo,mat,footprints.length)
  footprints.forEach(([x,z,s],i)=>{
    mesh.setMatrixAt(i,new T.Matrix4().makeScale(s*.82,1,s*.62).setPosition(x,.002,z))
  })
  mesh.name='Shingle contact on gravel'
  group.add(mesh)
}

// Isolated, slightly larger pebbles break the plane's silhouette and catch
// raking light. Most of the aggregate is still just the tiled normal map.
function grit(group,random){
  const shape=new T.DodecahedronGeometry(1,0)
  const colors=new Float32Array(shape.attributes.position.count*3)
  for(let i=0;i<shape.attributes.position.count;i++){
    const v=.74+.39*shape.attributes.position.getY(i)
    colors.set([v,v,v],i*3)
  }
  shape.setAttribute('color',new T.BufferAttribute(colors,3))
  const chips=new T.InstancedMesh(shape,new T.MeshStandardMaterial({roughness:.96,vertexColors:true}),1300)
  const t=new T.Object3D(),c=new T.Color()
  for(let i=0;i<chips.count;i++){
    const r=.012+.025*random()
    t.position.set(-8.45+16.8*random(),0,.34+11.47*random())
    t.rotation.set(.29*random(),random()*6.28,.2*random())
    t.scale.set(r,r*.47,r*.74)
    t.updateMatrix()
    chips.setMatrixAt(i,t.matrix)
    chips.setColorAt(i,c.setHex(i%4===1?0xb6adb1:0xdfc9b6).multiplyScalar(.57+.68*random()))
  }
  chips.name='Raised gravel'
  chips.receiveShadow=true
  group.add(chips)
}

function blossom(group,random){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    0,.1,-.6,-.28,.04,-.08,-.26,.06,.31,-.12,.13,.44,
    0,.13,.34,.12,.12,.43,.29,.07,.25,.27,.04,-.08,0,0,0
  ],3))
  const indices=[]
  for(let i=0;i<8;i++)indices.push(8,i,(i+1)%8)
  geometry.setIndex(indices)
  const petals=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}),340)
  const t=new T.Object3D(),color=new T.Color()
  for(let i=0;i<petals.count;i++){
    const a=random()*2*Math.PI,r=.1+Math.sqrt(random())*.9
    t.position.set(Math.sin(a)*r*8.44,.004,5.93+Math.cos(a)*r*5.73)
    t.rotation.y=random()*2*Math.PI
    t.scale.setScalar(.028+random()*.043)
    t.updateMatrix()
    petals.setMatrixAt(i,t.matrix)
    petals.setColorAt(i,color.setHex(i%3===0?0xffc4d1:0xf193ab).multiplyScalar(.8+random()*.6))
  }
  petals.name='Fallen petals'
  group.add(petals)
}

export function garden(group,solids){
  let seed=113508
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const rocks=[[-1.98,6.46,2.22,1.97,1.25,1],[7.37,2.15,2.2,1.65,1.1,-1]]
  sand(group,random,rocks)
  const parts=[],footprints=[]
  for(const [x,z,w,d,h,sign] of rocks){
    outcrop(parts,x,z,w,d,h,sign)
    solids.push({x,z,w,d,h})
    for(let i=0;i<20;i++){
      const a=i*2.40+.18*random(),dist=.89+.27*random()
      const s=i===0?.56:i===6?.48:i<8?.19+.18*random():.06+.133*random()
      const px=x+Math.sin(a)*w*.5*dist,pz=z+Math.cos(a)*d*.5*dist
      parts.push(stoneHull(px,pz,s,s*.83,s*(.32+.23*random()),(random()-.5)*.35,random))
      footprints.push([px,pz,s])
    }
  }
  const stones=new T.Mesh(mergeGeometries(parts),stoneMaterial())
  for(const geometry of parts)geometry.dispose()
  stones.castShadow=stones.receiveShadow=true
  stones.name='Veined garden boulders'
  group.add(stones)
  contacts(group,footprints)
  grit(group,random)
  blossom(group,random)
}
