import {gardenTrees,pavilion} from './hanamura-mid.js'
import {windowBay} from './hanamura-layout.js'
import * as T from 'three'

const {cos,sin,PI}=Math, tau=2*PI
const V=T.Vector3, C=T.Color, smooth=T.MathUtils.smoothstep

function makeMesh(parent,geometry,material,name){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  parent.add(mesh)
  return mesh
}

function surface(vertices,indices,colors,uvs){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(uvs)g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  if(indices)g.setIndex(indices)
  return g
}

// Two cloud decks, projected along the eye ray. Draw only in pixels left
// uncovered by the courtyard, even when the camera rises above its roofs.
function daylight(group,random,time,skyLut){
  const grain=Uint8Array.from({length:256*256},()=>random()*256)
  const map=new T.DataTexture(grain,256,256,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  const sky=makeMesh(group,new T.SphereGeometry(1,24,12),new T.ShaderMaterial({
    side:T.BackSide,toneMapped:false,depthWrite:false,
    uniforms:{clock:time,grain:{value:map},skyLut:{value:skyLut||map}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D grain,skyLut;
      uniform float clock;
      float n(vec2 st){return texture2D(grain,st/256.).r;}
      float clouds(vec2 p){
        mat2 r=mat2(1.89,.78,-.78,1.89);
        return .42*n(p)+.25*n(r*p)+.16*n(r*r*p)+.11*n(r*r*r*p)+.06*n(r*r*r*r*p);
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        vec3 horizon=vec3(.68,.76,1.09);
        vec3 c=mix(horizon,vec3(.113,.285,1.075),1.-exp(-4.82*h));
        c=mix(c,vec3(.038,.155,.656),smoothstep(.4,1.,h));
        float sun=max(0.,dot(d,normalize(vec3(-20.,26.,5.))));
        c+=vec3(1.,.85,.62)*(.38*pow(sun,7.)+1.8*pow(sun,128.));
        if(h>.018){
          vec2 p=d.xz/(h+.09)-vec2(.005,.0007)*clock;
          float cumulus=clouds(6.5*p+7.);
          vec2 high=mat2(.86,.51,-.51,.86)*p;
          high.y+=.024*sin(3.4*high.x)+.038*(cumulus-.5);
          float filaments=clouds(high*vec2(4.,37.));
          float cirrus=clouds(high*vec2(2.8,10.)+15.);
          float veil=.22*smoothstep(.46,.81,cirrus*.52+filaments*.48);
          float banks=.52*smoothstep(.56,.81,cumulus)*(1.-smoothstep(.12,.33,h));
          float elev=asin(min(h,.99999))*.63662;
          float polar=elev+.273*sin(3.14159*elev);
          float longitude=atan(d.z,d.x)*.159155+.811+.00027*clock;
          vec3 light=(exp2(texture2D(skyLut,vec2(longitude,1.-polar)).rgb*4.39655)-1.)*.25;
          vec3 air=light*vec3(.84,1.09,1.38);
          air=air/(.72+air)*1.16;
          c=mix(c,air,.72*smoothstep(.015,.195,h));
          c=mix(c,vec3(1.,.936,.922),smoothstep(.02,.14,h)*(banks+veil)*.64);
          c+=vec3(1.,.72,.42)*(.41*pow(sun,12.)+6.*pow(sun,680.));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }),'春日流云')
  sky.frustumCulled=false
  sky.renderOrder=999
  return map
}

// The crater has a low, broad rim. Larger folds affect the silhouette while
// smaller streaks follow the same drainage lines down each face.
function fuji(group,grain){
  const summit=new V(22.2,39.5,-133)
  const vertices=[],indices=[],uvs=[]
  const sides=192,rows=42
  for(let row=0;row<=rows;row++){
    const t=row/rows
    for(let i=0;i<=sides;i++){
      const a=i*tau/sides, b=a+.038*sin(6*t+4*a)+.014*sin(15*t-3*a)
      const fold=.6*sin(12*b+sin(5*b))+.27*sin(23*b+sin(4*b))+.13*sin(41*b)
      const rim=sin(3*a)*.21+.11*sin(8*a)
      const r=(4.2+38*t+44*t*t)*(1+.062*fold+.038*sin(5*a))
      vertices.push(r*cos(a),-55*t+rim*(1-t),r*sin(a))
      uvs.push(b,t)
      if(row<rows&&i<sides){
        const k=row*(sides+1)+i
        indices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1)
      }
    }
  }
  const mountain=makeMesh(group,surface(vertices,indices,null,uvs),new T.ShaderMaterial({
    toneMapped:false,uniforms:{grain:{value:grain}},
    vertexShader:`
      varying vec2 slope;
      void main(){
        slope=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 slope;
      uniform sampler2D grain;
      float n(vec2 p){return texture2D(grain,p/256.).r;}
      void main(){
        float a=slope.x,t=slope.y,west=-cos(a);
        float wash=n(vec2(a*9.,t*6.+9.));
        float ravine=n(vec2(31.*a+wash*1.5,t*7.+34.));
        float fine=n(vec2(83.*a+.8*ravine,t*20.+45.));
        float flakes=n(vec2(a*126.+16.,t*155.));
        float curl=a+.022*(wash-.5)+.013*(fine-.5);
        float fold=cos(12.*curl+sin(5.*curl))*.59+cos(23.*curl+sin(4.*curl))*.27+
                   cos(41.*curl)*.14;
        float vein=.57*ravine+.28*fine+.15*flakes;
        float sun=.61*west+.51*fold+1.18*(vein-.5);
        float lit=smoothstep(-.52,.72,sun);
        // Bluish shaded gullies, warm stone and broken seams of scree.
        float strata=n(vec2(a*18.,t*58.+wash*4.+2.*ravine));
        vec3 stone=mix(vec3(.118,.131,.322),vec3(.45,.39,.555),lit);
        stone*=.77+.23*strata+.17*fine+.12*(flakes-.5);
        vec3 ice=mix(vec3(.405,.499,.94),vec3(1.1,.997,1.1),smoothstep(-.53,.27,sun));
        float line=.193+.053*west+.178*(ravine-.5)+.088*(wash-.5)+.045*(fine-.5);
        float edge=t-line+.026*(strata-.5)+.02*(flakes-.5);
        float snow=1.-smoothstep(-.012,.008,edge);
        float streak=smoothstep(.58,.77,vein)*(1.-smoothstep(.0,.32,edge));
        vec3 rock=mix(stone,ice,max(snow,streak*.88));
        float haze=smoothstep(.145,.802,t);
        gl_FragColor=vec4(mix(rock,vec3(.602,.696,1.04),haze),1.);
        #include <colorspace_fragment>
      }`
  }),'富士山')
  mountain.position.copy(summit)
}

function foothills(group){
  const vertices=[],colors=[],indices=[]
  const top=new C(),foot=new C(0xc6d6fd)
  const steps=384
  for(let band=0;band<3;band++){
    const radius=181-24*band
    for(let i=0;i<=steps;i++){
      const a=i*tau/steps,b=a+band*1.7
      const undulation=.026*sin(7*b)+.018*sin(15*b)+.008*sin(31*b)+.003*sin(124*b)
      const valley=smooth(cos(a-.2),.84,1)
      const h=radius*(.137-.033*band+undulation-.029*valley)
      const x=radius*sin(a),z=-radius*cos(a),k=vertices.length/3
      top.setHex([0xbac8f1,0xa4b4e3,0x8693c3][band]).multiplyScalar(1+.026*cos(29*b))
      vertices.push(x,h,z,x,-8,z)
      colors.push(top.r,top.g,top.b,foot.r,foot.g,foot.b)
      if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
    }
  }
  makeMesh(group,surface(vertices,indices,colors),new T.MeshBasicMaterial({
    vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide
  }),'远岚')
}

// The green channel stores coverage only. A separate mask avoids filtering
// the petals' warm colours against transparent black at distant mip levels.
function flowerSpray(random){
  const c=document.createElement('canvas')
  c.width=c.height=192
  const ctx=c.getContext('2d')
  ctx.fillStyle='#000'
  ctx.fillRect(0,0,192,192)
  for(let i=0;i<45;i++){
    const r=79*random()**.61,a=random()*tau
    ctx.save()
    ctx.translate(96+r*cos(a),96+r*sin(a))
    ctx.rotate(random()*tau)
    const scale=.7+.56*random()
    ctx.scale(scale,scale*(.58+.42*random()))
    ctx.fillStyle='#fff'
    for(let p=0;p<5;p++){
      ctx.rotate(tau/5)
      ctx.beginPath()
      ctx.ellipse(0,6,4.3,7,0,0,tau)
      ctx.fill()
    }
    ctx.fillStyle='#aaa'
    ctx.beginPath()
    ctx.arc(0,0,3.7,0,tau)
    ctx.fill()
    ctx.restore()
  }
  return new T.CanvasTexture(c)
}

function cherry(group,random,bark,flowers,x,z,scale,angle,near,behindGate=false){
  const tree=new T.Group()
  tree.name='山樱'
  tree.position.set(x,0,z)
  tree.scale.setScalar(scale)
  tree.rotation.y=angle
  group.add(tree)
  const wood=[],triangles=[],stain=[],barkUV=[]
  const petals=[],tints=[],indices=[],uvs=[]
  const up=new V(0,1,0),sun=new V(-20,26,5).normalize().applyAxisAngle(up,-angle)
  const dark=new C(0x833851),rose=new C(0xd46076),pink=new C(0xffa6ac),lit=new C(0xffead2)
  const tint=new C(),side=new V(),axis=new V(),tangent=new V()
  const point=(x,y,z)=>new V(x,y,z)
  const jitter=()=>random()-.5
  const offset=(p,w,h,d)=>p.clone().add(point(w,h,d))

  // Transport the cross section along each bend to avoid visible joints.
  function branch(radius,path){
    const count=radius>.12?20:radius>.052?10:5
    // Bark runs along the cambium. Duplicate just the seam.
    let length=0
    axis.set(0,0,1)
    for(let j=0;j<path.length;j++){
      const center=path[j],start=wood.length/3
      if(j)length+=center.distanceTo(path[j-1])
      tangent.subVectors(path[Math.min(path.length-1,j+1)],path[Math.max(0,j-1)]).normalize()
      if(Math.abs(tangent.dot(axis))>.995)axis.set(1,0,0)
      side.crossVectors(axis,tangent).normalize()
      axis.crossVectors(tangent,side).normalize()
      const r=radius*(1-.85*j/(path.length-1))
      for(let i=0;i<=count;i++){
        const a=i*tau/count
        const v=center.clone().addScaledVector(side,r*cos(a)).addScaledVector(axis,r*sin(a))
        wood.push(v.x,v.y,v.z)
        barkUV.push(i/count,length*.52)
        const shade=(.8+.22*(.5+.5*sin(a*5+length)))*(.59+.41*smooth(center.y,0,1.4))
        stain.push(.135*shade,.065*shade,.066*shade)
        if(j&&i<count){
          const k=start+i,l=k+1,n=count+1
          triangles.push(k-n,l-n,k,l-n,l,k)
        }
      }
      for(let k=0;k<(radius>.12?10:radius>.052?7:4);k++)random()
    }
  }

  function blossom(tip,span){
    const bias=jitter()*.19
    for(let i=0;i<(near?13:9);i++){
      const a=random()*tau,d=random()**.53*span
      const p=offset(tip,d*cos(a),jitter()*.58+.14-.23*d,d*sin(a))
      const theta=random()*tau,tilt=random()*PI
      const size=(.18+.21*random())*(near?1:1.23)
      const u=point(cos(theta),0,sin(theta)).multiplyScalar(size)
      const v=point(-sin(theta)*sin(tilt),cos(tilt),cos(theta)*sin(tilt)).multiplyScalar(size)
      const k=petals.length/3
      const light=.48+sun.dot(point(p.x,p.y-4.13,p.z))*.235+
        .63*(p.y-tip.y)+bias+.39*jitter()
      tint.copy(dark).lerp(rose,smooth(light,.02,.52))
        .lerp(pink,smooth(light,.35,.76)).lerp(lit,smooth(light,.68,1.02))
      tint.multiplyScalar(.88+.37*random())
      for(let j=0;j<4;j++){
        const du=j===0||j===3?-1:1,dv=j<2?-1:1
        const corner=p.clone().addScaledVector(u,du).addScaledVector(v,dv)
        petals.push(corner.x,corner.y,corner.z)
        uvs.push((du+1)*.5,(dv+1)*.5)
        const value=1+.92*(corner.y-p.y)-.46*(corner.x-p.x)
        tints.push(tint.r*value,tint.g*value,tint.b*value)
      }
      indices.push(k,k+1,k+2,k,k+2,k+3)
    }
  }

  const trunk=[point(0,-.06,0),point(.04,.4,.04),point(-.07,1.28,.12),
    point(-.027,1.85,.02),point(-.19,2.15,-.05),point(.02,2.67,-.22),point(-.15,3.41,-.05)]
  branch(.213,trunk)
  if(near)for(let i=0;i<7;i++){
    const a=tau*i/7
    branch(.132,[trunk[1],point(.21*cos(a),.09,.21*sin(a)),point(.52*cos(a),-.03,.52*sin(a))])
  }
  // Low lateral limbs carry their own secondary leaders. The two sides
  // fork at different heights, leaving windows of sky between the sprays.
  const leaders=[]
  const forks=[
    [trunk[4],-1.85,3.38,.32],[0,-1.17,4.02,.84],
    [trunk[5],-1.14,4.49,-.39],[2,-.66,3.87,-1.34],
    [trunk[6],-.19,5.02,.08],[4,.56,4.53,-1.14],
    [trunk[3],1.48,3.47,-.21],[6,1.22,4.09,.62],
    [trunk[5],.47,4.48,1.07],[6,1.4,3.75,-1.13]
  ]
  for(const [from,dx,dy,dz] of forks){
    const root=typeof from==='number'?leaders[from]:from
    const end=point(dx+jitter()*.27,dy+jitter()*.24,dz+jitter()*.16)
    const a=Math.atan2(dz,dx)
    const elbow=offset(root.clone().lerp(end,.38),jitter()*.36,-.18+jitter()*.28,jitter()*.36)
    const mid=offset(elbow.clone().lerp(end,.54),jitter()*.43,jitter()*.34,jitter()*.41)
    const bend=offset(root.clone().lerp(elbow,.51),jitter()*.143,.095,jitter()*.21)
    branch(typeof from==='number'?.059:.088,[root,bend,elbow,mid,end])
    leaders.push(elbow)
    for(let j=0;j<5;j++){
      const t=a+tau*(j+.47*jitter())/5,dist=.21+random()*.49
      const tip=offset(end,dist*cos(t),.54*jitter()-.18*cos(t-a),dist*sin(t))
      const fork=j%3===0?elbow:mid
      const knot=offset(fork.clone().lerp(tip,.55),jitter()*.33,jitter()*.28,jitter()*.31)
      branch(.029,[fork,knot,tip])
      blossom(tip,.27+.21*random())
      if(near){
        const sprig=offset(knot,.42*cos(t+.56),.13+random()*.34,.45*sin(t+.56))
        branch(.014,[knot,sprig])
        if(j===1)blossom(sprig,.24)
      }
    }
  }
  if(behindGate){
    // The trunk bends away from the roof. Spread the crown across the
    // sky gap above the corner, keeping the climbing route clear.
    for(const positions of [wood,petals])for(let i=0;i<positions.length;i+=3){
      const height=positions[i+1]*scale
      const open=smooth(height,4.25,6.7)
      positions[i]=positions[i]*(.48+.5*open)+.52*smooth(height,2.4,5.1)
      positions[i+2]=positions[i+2]*(.51+.44*open)-.39*smooth(height,2.5,5.)
      positions[i+1]-=.13*Math.max(0,height-4)/scale
    }
  }
  // Bend the low boughs out into the courtyard. Use the same smooth
  // curve for branches and flower cards to keep their tips connected.
  if(x>=windowBay.west&&x<windowBay.east&&z<windowBay.south+3){
    const c=cos(angle),s=sin(angle),reach=z-windowBay.south-.265
    for(const positions of [wood,petals])for(let i=0;i<positions.length;i+=3){
      const dz=scale*(c*positions[i+2]-s*positions[i])
      if(dz>=0)continue
      const bend=(reach*Math.tanh(dz/reach)-dz)/scale
      positions[i]-=s*bend
      positions[i+2]+=c*bend
    }
  }
  // Lift the low sprays where they overhang the garden pavilion.
  if(Math.hypot(x-pavilion.x,z-pavilion.z)<7){
    for(const positions of [wood,petals])for(let i=0;i<positions.length;i+=3){
      const dx=x-pavilion.x+scale*(cos(angle)*positions[i]+sin(angle)*positions[i+2])
      const dz=z-pavilion.z+scale*(cos(angle)*positions[i+2]-sin(angle)*positions[i])
      const r=Math.hypot(dx,dz)
      const rise=Math.max(0,6.35-.46*r-scale*positions[i+1])
      positions[i+1]+=rise*(1-smooth(r,3.27,4.32))*smooth(scale*positions[i+1],1.78,2.95)/scale
    }
  }
  const trunkGeo=surface(wood,triangles,stain,barkUV)
  trunkGeo.computeVertexNormals()
  const limbs=makeMesh(tree,trunkGeo,bark,'樱枝')
  limbs.castShadow=limbs.receiveShadow=near
  const sprays=surface(petals,indices,tints,uvs)
  sprays.computeVertexNormals()
  const crown=makeMesh(tree,sprays,flowers,'樱花')
  crown.receiveShadow=near
  crown.castShadow=near
}

function shrubs(group,random){
  const vertices=[],indices=[],colors=[]
  const base=new C(0x21382f),leaf=new C(),tone=new C()
  const shade=[],fans=[],occlusion=[]
  function bush(x,z,width,height){
    const first=shade.length/3
    shade.push(x,.006,z)
    occlusion.push(.024,.016,.034,.69)
    for(let i=0;i<12;i++){
      const a=tau*i/12
      shade.push(x+width*1.6*cos(a),.006,z+width*1.6*sin(a))
      occlusion.push(.045,.038,.069,0)
      fans.push(first,first+1+(i+1)%12,first+1+i)
    }
    leaf.setHex([0x9fa94b,0xc9b868,0x81a255,0x789c66][Math.floor(random()*4)])
    for(let i=0;i<104;i++){
      const a=random()*tau,r=Math.sqrt(random()),vx=cos(a),vz=sin(a)
      const px=x+width*r*vx,pz=z+width*r*vz
      const y=height*Math.sqrt(1-r*r)*(.53+.47*random())
      const w=.023+.031*random(),reach=.076+r*.094
      const k=vertices.length/3
      const tilt=random()*.06
      vertices.push(px-reach*vx,y-.19,pz-reach*vz,
        px-vz*w,y+tilt,pz+vx*w,px+vx*.11,y+.045+tilt,pz+vz*.11,px+vz*w,y,pz-vx*w)
      const light=smooth(y,.036,.46)*(.37+random()*.59)+random()*.14
      tone.copy(base).lerp(leaf,light)
      for(const f of [.12,.57,1.07,.76])colors.push(tone.r*f,tone.g*f,tone.b*f)
      indices.push(k,k+1,k+3,k+1,k+2,k+3)
    }
  }
  // Dense at the wall, with loose, lower tufts at the gravel edge. Leave
  // both sides of the steps clear, including the top step's overhang.
  for(let x=-8.24;x<-5.93;x+=.32+random()*.25){
    bush(x,.55+.26*random(),.34+.13*random(),.32+.15*random())
    if(random()>.28)bush(x+.17,1.08,.16+.14*random(),.11+.14*random())
  }
  for(let z=.12;z<9.5;z+=.38+random()*.31){
    bush(-8.38+random()*.32,z,.37+.14*random(),.29+.22*random())
    if(random()>.34)bush(-7.94,z+.12,.22,.13+.085*random())
  }
  for(const [start,end] of [[3,5],[7.65,8.4]])for(let x=start;x<end;x+=.36+random()*.24){
    bush(x,.13+random()*.2,.31+.18*random(),.32+.18*random())
    for(let i=1;i<6;i++)bush(x,-i*.51,.36,.31+random()*.22)
    if(random()>.36)bush(x+.07,.62,.19+.07*random(),.13+.13*random())
  }
  const ao=surface(shade,fans)
  ao.setAttribute('color',new T.Float32BufferAttribute(occlusion,4))
  makeMesh(group,ao,new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,toneMapped:false
  }),'灌木投影')
  const geo=surface(vertices,indices,colors)
  geo.computeVertexNormals()
  const plant=makeMesh(group,geo,new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide
  }),'矮灌木')
  plant.receiveShadow=plant.castShadow=true
}

function fallingPetals(group,random){
  // A curved petal catches the breeze, turning edge-on as it falls.
  const geo=surface([
    0,0,-.65,-.34,.06,-.03,-.27,.13,.42,0,.15,.33,.27,.13,.42,.34,.06,-.03
  ],[0,1,3,1,2,3,0,3,5,3,4,5])
  const count=330
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false})
  const mesh=new T.InstancedMesh(geo,material,count)
  mesh.name='落樱'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(mesh)
  const temp=new T.Object3D()
  const particles=Array.from({length:count},(_,i)=>{
    const right=i%2===0
    const tree=i>=112?gardenTrees[i%gardenTrees.length]:null
    mesh.setColorAt(i,new C([0xffacbc,0xf48ca4,0xffe1dc,0xffc0c8][i%4]))
    const x=(tree?tree[0]:right?5.01:-14.8)+(random()-.5)*4
    const z=(tree?tree[1]:right?-8.62:-4.5)+(random()-.5)*4
    return {
      x,z:x>windowBay.west-.6&&x<windowBay.east+.6?Math.max(z,windowBay.south+.741):z,
      floor:tree?.86:0,
      start:random(),speed:.06+.055*random(),radius:.032+.043*random(),
      drift:.65+random()*1.4,phase:random()*tau,height:tree?tree[2]*4.47:right?4.3:8.25
    }
  })
  return seconds=>{
    for(let i=0;i<count;i++){
      const p=particles[i],u=(seconds*p.speed+p.start)%1,phase=p.phase+seconds*p.drift
      temp.position.set(p.x+cos(phase)*.57+u*p.drift,
        p.floor+p.height*(1-u)+.13*sin(phase*2),p.z+u*p.drift*3.1+.5*sin(phase))
      temp.rotation.set(phase,.82*phase,1.73*phase)
      const {x,y,z}=temp.position
      const outside=y>4.25?1:smooth(Math.hypot(x-pavilion.x,z-pavilion.z),pavilion.r+.4,pavilion.r+.92)
      temp.scale.setScalar(p.radius*smooth(u,0,.09)*(1-smooth(u,.91,1))*outside)
      temp.updateMatrix()
      mesh.setMatrixAt(i,temp.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function scenery(group,bark,skyLut){
  let seed=127442
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const clock={value:0}
  const grain=daylight(group,random,clock,skyLut)
  fuji(group,grain)
  foothills(group)
  const flowers=new T.MeshLambertMaterial({
    alphaMap:flowerSpray(random),alphaTest:.36,alphaToCoverage:true,side:T.DoubleSide,
    vertexColors:true,emissive:0x280d16
  })
  flowers.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Transmitted light in thin, backlit petals. Retain the colour
      // variation baked across each cluster as the camera moves.
      outgoingLight=outgoingLight*.74+diffuseColor.rgb*vec3(.39,.343,.34);
      #include <opaque_fragment>
    `)
  }
  for(const config of [
    [5.01,-8.62,.696,0,true],[-14.8,-4.5,1.19,0,true],...gardenTrees,
    [22,20.7,1.66,0,false],[-21.5,14,.84,.4,false],[-22,4,1.35,1.2,false],
    [24,36,1.47,.6,false]
  ])cherry(group,random,bark,flowers,...config)
  shrubs(group,random)
  const drift=fallingPetals(group,random)
  drift(0)
  return seconds=>{
    clock.value=seconds
    drift(seconds)
  }
}
