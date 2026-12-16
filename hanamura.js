import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {easedBox,indexed} from './hanamura-carving.js'
import {palette} from './hanamura-finish.js'
import {bakeLight} from './hanamura-radiance.js'
import {garden} from './garden.js'
import {scenery} from './scenery.js'
import {bell} from './bell.js'
import {stairHouse} from './hanamura-stairs.js'
import {westBalcony} from './hanamura-west.js'
import {gateQuarter} from './hanamura-gate.js'

import {town} from './hanamura-town.js'
import {castle} from './hanamura-castle.js'
import {approach,forecourt} from './hanamura-mid.js'
import {lettering} from './hanamura-signs.js'
import {gardenLink} from './hanamura-link.js'
import {surroundings} from './hanamura-surroundings.js'
import {gardenEdge,toKeep,inKeep,placeKeep,keepLocation,nave} from './hanamura-layout.js'

const V=T.Vector3, pi=Math.PI
const red=0xc1472f, light=0xe3653e, dark=0x8c3023, ochre=0xc4844c,
  tile=0x344058, cap=0x555c6e, soot=0x28151a, paper=0xffe2c5,
  pine=0x77422b, oak=0x482322, iron=0x352428, brass=0xe4ad59
const cx=-2.7, cz=-5.1, h=.86, a=5.65, b=5.2
function randomStream(){
  let seed=94495
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}

// Neighbourhood batches share textures and programs.
function workshop(parent,rnd,materials){
  const {wood:timber,wall:plaster,metal,solid:basic,tile:slate,paving,boards}=materials
  // Give decorative rebuilds their own random sequence. Keep the old
  // stream position for every subsequent building and plant.
  function detail(previousDraws,build){
    const shared=rnd
    rnd=randomStream()
    try{build()}finally{
      rnd=shared
      for(let i=0;i<previousDraws;i++)rnd()
    }
  }
  const buckets=new Map(),unit=new T.BoxGeometry()
  const axis=new V(0,1,0),root=new T.Matrix4()
  function face(x,z,angle=0){
    root.makeRotationY(angle).setPosition(x,0,z)
  }
  function add(geo,col,mat=timber,top=1,bottom=.86,stone=false){
    if(geo.userData.stone||stone)mat=materials.stone
    const p=geo.attributes.position,uv=geo.attributes.uv
    if(!geo.attributes.normal)geo.computeVertexNormals()
    if(!uv)geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2))
    if(mat===materials.stone){
      // Oblique projection avoids a pinched seam at the boulder's crown.
      const u=geo.attributes.uv
      for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)-p.getZ(i)*.56)*.52,(p.getY(i)+.67*p.getZ(i))*.52)
    }
    geo.computeBoundingBox()
    const {min,max}=geo.boundingBox
    const tint=new T.Color(col).multiplyScalar(.88+rnd()*.23)
    const colors=new Float32Array(p.count*3)
    if((mat===timber||mat===boards)&&!geo.attributes.finishData){
      const data=new T.BufferAttribute(new Float32Array(p.count*3),3)
      for(let i=0;i<p.count;i++)data.setXYZ(i,1,1,+stone)
      geo.setAttribute('finishData',data)
    }
    for(let i=0;i<p.count;i++){
      const t=(p.getY(i)-min.y)/(max.y-min.y||1)
      const light=bottom+(top-bottom)*t
      colors.set([tint.r*light,tint.g*light,tint.b*light],3*i)
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    geo.applyMatrix4(root)
    if(!buckets.has(mat))buckets.set(mat,[])
    buckets.get(mat).push(indexed(geo))
  }
  function box(col,x,y,z,w,H,d,mat=timber,rx=0,rz=0,edges=false,top=1,bottom=.83){
    const broad=w>.32&&d>.32
    if(mat===plaster&&broad&&H<.31&&H<.62*Math.min(w,d))mat=paving
    if(mat===timber&&H<=.167&&Math.max(w,d)>1.15&&Math.min(w,d)>.174&&!rx&&!rz)mat=boards
    const isWood=mat===timber||mat===boards
    const bevel=edges||(mat===paving&&H>=.06&&Math.max(w,d)<2.4)
    const geo=bevel?easedBox(w,H,d):unit.clone().scale(w,H,d)
    const {position:p,uv,normal}=geo.attributes
    const s=rnd(),t=rnd()
    const data=isWood?new T.BufferAttribute(new Float32Array(p.count*3),3):null
    const paint=col===red||col===light||col===dark
    for(let i=0;i<p.count;i++){
      const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
      const side=Math.abs(normal.getX(i))>.75,up=Math.abs(normal.getY(i))>.75
      const u=side?Z:X,v=up?Z:Y,L=side?d:w,B=up?d:H
      const swap=isWood&&B>L,along=swap?v:u,across=swap?u:v
      if(isWood)uv.setXY(i,across*(mat===boards?.39:.76)+s,along*(mat===boards?.27:.51)+t)
      else uv.setXY(i,u*(mat===paving?.17:.373)+s,v*(mat===paving?.17:.373)+t)
      if(data){
        const half=.5*Math.min(L,B)
        data.setXYZ(i,half-across,half+across,+paint)
      }
    }
    if(data)geo.setAttribute('finishData',data)
    if(rx)geo.rotateX(rx)
    if(rz)geo.rotateZ(rz)
    add(geo.translate(x,y,z),col,mat,top,bottom)
  }
  function beam(col,A,B,r,mat=timber,N=10){
    const from=new V(...A),to=new V(...B),dir=to.clone().sub(from)
    const length=dir.length()
    const sides=N===10?(r>=.17?24:r>.087?16:r>.049?10:r>.024?8:6):N
    const geo=new T.CylinderGeometry(r,r,length,sides)
    const uv=geo.attributes.uv
    for(let i=0;i<=sides*2+1;i++)uv.setXY(i,uv.getX(i)*2*pi*r*.65,uv.getY(i)*length*.51)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis,dir.normalize()))
    const p=from.lerp(to,.5)
    add(geo.translate(p.x,p.y,p.z),col,mat)
  }
  function curve(col,points,r,mat=basic,steps=12){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
    const geo=new T.TubeGeometry(path,steps,r,r>=.1?12:r>=.05?8:6,false)
    const uv=geo.attributes.uv,length=path.getLength()
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*r*2*pi,uv.getX(i)*length*.51)
    add(geo,col,mat)
  }
  function finish(name='花村'){
    for(const [material,list] of buckets){
      const geo=mergeGeometries(list)
      // Keep colour linear/HDR for emissive paper and positions full
      // precision for seams. Signed normalised normals need only 16 bits.
      const n=geo.attributes.normal
      const sn=Int16Array.from(n.array,x=>Math.round(T.MathUtils.clamp(x,-1,1)*32767))
      geo.setAttribute('normal',new T.BufferAttribute(sn,3,true))
      const m=new T.Mesh(geo,material)
      m.castShadow=m.receiveShadow=true
      m.name=name
      parent.add(m)
    }
    buckets.clear()
    face(0,0)
  }
  function masonry(x,z,W,H,base=0,scale=1){
    box(0x817375,x,base+H/2,z-.023,W,H,.14,plaster)
    const rows=Math.max(2,Math.round(H/(.54*scale))),dy=H/rows
    let last
    const count=Math.ceil(W/(.9*scale))
    for(let j=0;j<=rows;j++){
      const row=Array.from({length:count+1},(_,i)=>[
        x-W/2+W/count*(i+(i===0||i===count?0:(j%2?.125:-.125)+.46*(rnd()-.5))),
        j*dy+(j===0||j===rows?0:(rnd()-.5)*dy*.60)])
      if(j)for(let i=0;i<count;i++){
        const pts=[last[i],last[i+1],row[i+1],row[i]]
        const outline=[]
        for(let k=0;k<4;k++){
          const [u,v]=pts[k]
          for(const off of [3,1]){
            const [s,t]=pts[(k+off)%4],q=.026+rnd()**2*.104
            outline.push(new T.Vector2(u+(s-u)*q,v+(t-v)*q))
          }
        }
        const shape=new T.Shape(outline)
        const geo=new T.ExtrudeGeometry(shape,{depth:.05+rnd()*.045,bevelEnabled:true,bevelSize:-.036,bevelThickness:.044,bevelSegments:1})
        add(geo.translate(0,base,z),[0xb2a798,0xac978b,0x968692,0x968989,0xb4a499,0x9c8882][Math.floor(6*rnd())],plaster,1.16,.71,true)
      }
      last=row
    }
  }
  // Swept hip roof. Each slope has a continuous curving soffit, separate
  // shingle courses, cylindrical seams and a raised fascia at the corners.
  function roof(x,z,A,B,y,rise,wood=red,trim=light,high=true){
    const lip=high?.56:.23
    const depth=high?Math.min(A,B)*.82:Math.min(A,B)*.93
    for(let j=0;j<4;j++){
      face(x,z,j*pi/2)
      const W=j%2?B:A,D=j%2?A:B
      const height=(u,v)=>y+rise*(.52*v+.48*v*v)+lip*Math.abs(u)**4*(1-v*.9)
      const pos=(u,v,dy=0)=>[u*(W-depth*v),height(u,v)+dy,D-depth*v]
      const divisions=Math.max(10,Math.min(26,Math.ceil(W*2.6)))
      const skin=(lo,hi,offset,col,mat=slate)=>{
        const vertices=[],uv=[],indices=[]
        for(let k=0;k<=divisions;k++){
          const u=2*k/divisions-1
          vertices.push(...pos(u,lo,offset),...pos(u,hi,offset))
          uv.push(u*W*.48,lo*depth*.48,u*W*.48,hi*depth*.48)
          const n=k*2
          if(k)indices.push(n-2,n,n-1,n,n+1,n-1)
        }
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
        geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        geo.setIndex(indices);add(geo,col,mat)
      }
      const courses=Math.max(3,Math.ceil(depth/.38))
      for(let k=0;k<courses;k++){
        skin(k/courses,(k+1)/courses,.024,k%2?tile:0x39435a)
        skin(k/courses,(k+.145)/courses,.045,0x25293b)
        skin((k+.12)/courses,(k+.19)/courses,.05,cap)
        skin(k/courses,(k+1)/courses,-.1,wood,timber)
      }
      const n=Math.max(4,Math.round(W*2/.34))
      for(let i=0;i<=n;i++){
        const u=i*2/n-1
        const m=Math.min(1,(1-Math.abs(u))*W/depth)
        const profile=[]
        for(let s=0;s<=5;s++){
          const v=m*s/5
          profile.push([u*W,height(u*W/(W-v*depth),v)+.044,D-depth*v])
        }
        if(i&&i<n)curve(0x46516b,profile,.049,slate,5)
        const Y=height(u,0)
        beam(cap,[u*W,Y+.03,D-.08],[u*W,Y+.03,D+.077],.076,slate)
        if(high){
          beam(tile,[u*W,Y+.03,D+.077],[u*W,Y+.03,D+.084],.051,slate,8)
          if(Math.abs(u*W)<W-.68)box(wood,u*W,Y-.29,D-.92,.115,.15,1.76,timber,.20)
        }
      }
      for(const [offset,dy,r,col] of [[0,-.18,.11,wood],[.08,-.099,.05,trim],[0,-.01,.055,iron]]){
        const pts=Array.from({length:15},(_,i)=>[W*(i/7-1),height(i/7-1,0)+dy,D+offset])
        curve(col,pts,r,timber,28)
      }
      const hip=Array.from({length:7},(_,i)=>pos(1,i/6,.115))
      hip.unshift([W+.22,height(1,0)+.44,D+.22],[W+.2,height(1,0)+.23,D+.2])
      curve(cap,hip,high?.145:.115,slate)
      beam(tile,[W+.22,height(1,0)+.44,D+.22],[W+.24,height(1,0)+.45,D+.26],.118,slate)
    }
    face(x,z)
    box(tile,0,y+rise,0,2*(A-depth),.12,2*(B-depth),slate)
    for(const side of [-1,1]){
      beam(cap,[-A+depth,y+rise+.07,side*(B-depth)],[A-depth,y+rise+.07,side*(B-depth)],.12,slate)
    }
  }
  // Sign faces and additive haloes are placed in world coordinates.
  const signs=new Map(),halos=new Map()
  let sprite
  function sign(text,x,y,z,w,H,angle=0,bg='#a92522',fg='#fff4c9',vertical=false){
    const key=[text,bg,fg,vertical,Math.round(w/H*100)].join('|')
    if(!signs.has(key)){
      const canvas=lettering(text,w/H,bg,fg,vertical)
      const map=new T.CanvasTexture(canvas)
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
      signs.set(key,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.04,toneMapped:false}))
    }
    const label=new T.Mesh(new T.PlaneGeometry(w,H),signs.get(key))
    label.position.set(x,y,z);label.rotation.y=angle;parent.add(label)
    return label
  }
  function glow(x,y,z,size,hexColor,opacity=.36){
    if(!sprite){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=128
      const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
      for(const [u,a] of [[0,1],[.13,.65],[.36,.19],[.7,.035],[1,0]])grad.addColorStop(u,'rgba(255,255,255,'+a+')')
      ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
      sprite=new T.CanvasTexture(canvas)
    }
    const key=hexColor+'/'+opacity
    if(!halos.has(key))halos.set(key,new T.SpriteMaterial({map:sprite,blending:T.AdditiveBlending,transparent:true,
      color:hexColor,opacity,depthWrite:false,toneMapped:false}))
    const light=new T.Sprite(halos.get(key))
    light.position.set(x,y,z);light.scale.set(size,size,1);parent.add(light)
    return light
  }
  return {face,box,beam,curve,roof,detail,finish,batch:finish,add,sign,glow,masonry,timber,plaster,metal,basic}
}

function temple(tools,solid,group){
  const {face,box,beam,roof,masonry,timber,metal,plaster}=tools
  // Four real entrances, latticed windows, recessed sliding frames and a
  // continuous load-bearing plinth. The tower is centred on the bronze bell.
  solid(cx,cz,2*a+.22,2*b+.22,h)
  const bellX=cx,bellZ=cz
  solid(bellX,bellZ,1.6,1.6,h+2.65)
  solid(cx,cz,2*a+.35,2*b+.35,7.58,h+5.3,false)
  const interior=new T.Group()
  interior.position.set(bellX,h,bellZ)
  bell(interior)
  const glint=new T.PointLight(0xffdb99,9,6,2)
  glint.position.set(1.7,2.68,2.12)
  interior.add(glint)
  const cast=interior.getObjectByName('盘龙铜钟')
  for(const part of interior.children)if(part.isMesh){
    const {position}=part.geometry.attributes
    const uv=new Float32Array(2*position.count)
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      uv[i*2]=part===cast?Math.atan2(x,z)/pi*2:z
      uv[i*2+1]=y*.84
    }
    part.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  }
  cast.material=new T.MeshStandardMaterial({color:0xd6c7b7,vertexColors:true,metalness:.62,roughness:.56,
    normalMap:plaster.normalMap,normalScale:new T.Vector2(.4,.4),roughnessMap:plaster.roughnessMap,envMapIntensity:1.14})
  const striker=interior.getObjectByName('朱漆撞木')
  striker.material.normalMap=timber.normalMap
  striker.material.normalScale.set(.38,.38)
  group.add(interior)
  face(cx,cz)
  box(soot,0,h*.5,0,a*2+.12,h-.04,b*2+.12)
  for(let i=-13;i<=13;i++){
    box(ochre,0,h-.045,i*.385,2*a+.24,.09,.377)
    for(const x of [-4.96,4.96])beam(iron,[x,h-.02,i*.385],[x,h+.002,i*.385],.014,metal)
  }
  for(const side of [-1,1]){
    const x=3.62*side
    box(pine,x,1.25,4.54,1.99,.12,.48,timber,0,0,true)
    box(0x5d6232,x,1.355,4.54,.71,.114,.397,timber,0,0,true)
    for(const s of [-1,1]){
      box(oak,x+s*.69,1.05,4.54,.09,.42,.32)
      box(oak,x+s*.69,.91,4.54,.146,.064,.38)
    }
  }
  for(let i=-5;i<=5;i++){
    box(pine,0,6.12,i*.96,2*a+.1,.14,.95)
    box(oak,i*1.06,6.02,0,.12,.18,2*b)
  }
  for(const s of [-1,1]){
    box(dark,s*1.45,5.79,0,.32,.43,b*2)
    box(dark,0,5.94,s*1.5,a*2,.35,.28)
  }
  for(let j=0;j<4;j++){
    const W=j%2?b:a,D=j%2?a:b
    const theta=j*pi/2,c=Math.round(Math.cos(theta)),s=Math.round(Math.sin(theta))
    face(cx+s*D,cz+c*D,theta)
    const F=(x,z,w,d,y,base=0)=>solid(cx+x*c+z*s+D*s,cz-x*s+z*c+D*c,j%2?d:w,j%2?w:d,y,base)
    const jamb=1.93,t=(W+jamb)/2,span=W-jamb
    masonry(0,.12,2*W+.25,h-.02)
    box(0x8f6956,0,h-.066,.087,W*2+.5,.114,.33,timber,0,0,true)
    for(const side of [-1,1]){
      const x=side*t
      F(x,0,span+.25,.35,4.78)
      // Plaster bays stop at the sill and resume above the lattice.
      box(paper,x,1.52,0,span,1.32,.23,plaster,0,0,false,1,.57)
      box(paper,x,4.24,0,span,.92,.23,plaster,0,0,false,.36,.86)
      for(const k of [-1,1])
        box(paper,x+k*(span/2-.29),2.98,0,.58,1.61,.23,plaster,0,0,false,.82,1)
      for(const y of [2.16,3.82]){
        box(red,x,y,0,span-1,.13,.38,timber,0,0,true)
        box(light,x,y+.064,.16,span-1,.025,.08)
      }
      for(let i=-3;i<=3;i++)box(red,x+i*(span-1.12)/6,2.98,0,Math.abs(i)===3?.123:.067,1.63,.16)
      for(const y of [2.58,3,3.43])box(red,x,y,0,span-1.1,.069,.226)
      box(red,x,1.04,0,span,.14,.305)
      box(dark,x,1.16,0,span,.045,.3)
      for(const u of [jamb,W]){
        const l=side*u
        box(red,l,4.12,0,.39,6.63,.39,timber,0,0,true,.86,.96)
        box(light,l-.16,2.68,.206,.027,3.35,.018)
        box(0xb9a08b,l,1.04,0,.45,.37,.45,plaster,0,0,true)
        box(dark,l,1.25,0,.425,.09,.425)
        for(const e of [-1,1]){
          for(const y of [4.22,6.83]){
            const start=[l,y-.47,.159],end=[l+e*.57,y,.159]
            tools.curve(red,[start,[l+e*.19,y-.44,.159],[l+e*.26,y-.21,.159],[l+e*.51,y-.19,.159],end],.105,timber)
          }
          for(const y of [1.29,4.55,6.77])
            beam(0x8e4c32,[l+e*.08,y,.197],[l+e*.08,y,.222],.025,metal,7)
        }
        // Stepped bracket clusters carry two sets of eaves.
        for(const y of [4.4,6.93]){
          for(let k=0;k<3;k++){
            box(dark,l,y-.29+.235*k,.15+.14*k,.52+.29*k,.165,.4+.28*k,timber,0,0,true)
            box(red,l,y-.18+.235*k,.24+.14*k,.22,.205,.58+.33*k,timber,0,0,true)
            box(light,l,y-.15+.235*k,.539+.305*k,.205,.118,.025)
          }
        }
        if(j!==2)box(red,l,6.08,.52,.11,.98,.12)
      }
      box(paper,x,6.16,0,span,2.32,.2,plaster,0,0,false,.42,.97)
      if(j===2){
        for(const u of [-.56,.56])box(red,x+u,5.91,0,.173,2.49,.3)
      }else box(red,x,6.25,0,.156,2.15,.28)
    }
    F(0,0,4,.36,6.18,4.14)
    box(paper,0,6.18,0,3.94,2.36,.22,plaster,0,0,false,.42,1)
    for(const s of [-1,1])box(red,s*.63,j===2?5.88:6.23,0,.151,j===2?2.47:2.1,.31)
    for(const y of [4.45,6.94,7.34]){
      box(red,0,y,0,W*2+.39,.33,.41)
      box(light,0,y+.143,.155,W*2+.54,.08,.17)
      box(dark,0,y-.206,0,W*2+.57,.095,.33)
    }
    // The rear elevation has uninterrupted white upper bays and a
    // stone landing. The timber walkway and visor end at the corners.
    if(j===2){
      box(paper,0,4.8,0,2*W-.3,.47,.196,plaster)
      for(const side of [-1,1]){
        const x=side*t
        for(const edge of [-1,1])box(red,x+edge*(span/2-.53),2.98,.13,.13,1.78,.13)
        for(const k of [-1,0,1])box(red,x,2.98+k*.42,.14,span-1.03,.086,.102)
        for(const u of [jamb,W])box(dark,side*u,7.34,.36,.63,.39,.82)
        box(red,side*1.57,4.036,.013,.38,.22,.293,timber,0,side*.55,true)
      }
      continue
    }
    box(dark,0,4.83,-.04,W*2,.4,.22)
    box(soot,0,5.06,.4,W*2+1.91,.15,1.08)
    box(red,0,5.07,.95,2*W+2.04,.27,.16,timber,0,0,true)
    box(light,0,5.21,.98,2*W+2.07,.064,.245)
    box(dark,0,5.54,.8,2*W+1.74,.128,.107)
    for(let i=-8;i<=8;i++)box(iron,i*(W+.75)/8,5.35,.8,.062,.365,.072)
    for(let i=-18;i<=18;i++)box(dark,i*(W+.89)/18,4.9,.56,.113,.128,.88)
    // Wooden aprons and their two runs of five open treads.
    const pad=(j===1||j===3)?1.62:2
    F(0,pad/2,5.34,pad,h)
    box(pine,0,h-.23,pad-.12,5.38,.24,.23)
    for(let i=-3;i<=3;i++){
      box(ochre,i*.817,.345,pad-.18,.18,.69,.2)
      box(0x99908b,i*.817,.095,pad-.18,.27,.19,.29,plaster)
    }
    for(let i=0;i<7;i++)box(ochre,0,h-.075,(i+.5)*pad/7,5.4,.15,pad/7-.008,timber,0,0,true)
    if(j===0){
      for(const side of [-1,1]){
        const x=side*1.65
        for(let i=0;i<5;i++){
          const y=h*(5-i)/5,z=pad+.168+i*.336
          box(0xe0a973,x,y-.065,z,1.64,.13,.325,timber,0,0,true)
          for(const v of [-1,1])
            beam(iron,[x+v*.655,y-.02,z],[x+v*.655,y+.006,z],.019,metal,8)
          F(x,z,1.64,.336,y)
        }
        for(const v of [-1,1])
          box(ochre,x+v*.67,.37,pad+.77,.13,.165,1.87,timber,.46)
      }
    }
  }
  // A shallow skirt surrounds a smaller, steep upper roof. Keep the
  // walkable tiers distinct rather than one high box over the bell.
  function tier(A,B,y,rise){
    roof(cx,cz,A,B,y,rise)
    for(let i=0;i<=9;i++){
      const t=i/9,inset=Math.min(A,B)*.82*t
      solid(cx,cz,2*(A-inset),2*(B-inset),y+.09+rise*t*(.52+.48*t),y-.15,true)
    }
  }
  tier(7.66,7.21,7.61,1.17)
  face(cx,cz)
  box(paper,0,8.97,0,7.74,2.04,6.63,plaster)
  solid(cx,cz,7.74,6.63,9.92,8,false)
  for(const s of [-1,1]){
    for(const v of [-1,1])box(red,s*3.82,8.97,v*3.28,.26,2.04,.26)
    for(const y of [8.72,9.83]){
      box(red,0,y,s*3.33,7.81,.215,.23)
      box(red,s*3.88,y,0,.23,.215,6.69)
    }
  }
  tier(4.55,3.99,10.05,2.31)
  tools.curve(red,[[-3.36,12.65,0],[-2.74,12.43,0],[0,12.37,0],[2.74,12.43,0],[3.36,12.65,0]],.12,timber,22)
}

function enclosure(tools,solid,rnd,group,solids){
  const {box,beam,face,roof,masonry,plaster,timber,metal}=tools
  // Timber galleries along the outside of the raked garden.
  function terrace(x,z,w,d,level=h){
    solid(x,z,w,d,level,0,true)
    face(x,z)
    box(oak,0,level-.25,0,w-.05,.16,d-.07)
    const n=Math.ceil(d/.34)
    for(let i=0;i<n;i++){
      const v=((i+.5)/n-.5)*d
      box(0xd69863,0,level-.08,v,w,.16,d/n-.01)
      for(const s of [-1,1]){
        const u=s*(w/2-.115)
        beam(iron,[u,level-.008,v],[u,level+.002,v],.016,metal,6)
      }
    }
    const intervals=Math.max(1,Math.floor(w/1.25))
    for(let i=0;i<=intervals;i++)for(const s of [-1,1]){
      const u=(i/intervals-.5)*(w-.24),v=s*(d/2-.2)
      box(pine,u,level*.41,v,.23,level*.82,.23)
      box(0x86736c,u,.09,v,.32,.18,.32,plaster)
    }
  }
  function rail(x,z,width,y,orientation=0){
    const side=Math.abs(Math.sin(orientation))>.5
    solid(x,z,side?.15:width,side?width:.15,y+.99,y,false)
    const n=Math.ceil(width/1.42)
    face(x,z,orientation)
    for(let i=0;i<=n;i++){
      const u=width*(i/n-.5)
      box(iron,u,y+.47,0,.126,.94,.126)
      box(0x564443,u,y+.94,0,.16,.079,.16,metal)
    }
    for(let j=0;j<3;j++)box(iron,0,y+.18+j*.317,0,width+.15,.084,.084)
  }
  function slab(x,y,z,w,H,d,c=0xffebd4){
    box(c,x,y,z,w,H,d,plaster)
  }
  function post(x,z,y,t,c,r=.24){
    box(c,x,(t+y)/2,z,r,t-y,r,timber,0,0,true)
    box(0xa08a7d,x,y+.131,z,r+.066,.262,r+.066,plaster,0,0,true)
    for(let i=0;i<3;i++)box(c,x,t-.37+i*.145,z,r+.11+i*.116,.14,r+.103+i*.09,timber,0,0,true)
  }
  function band(x,y,w,c,z=.12){
    box(c,x,y,z,w,.258,.325,timber,0,0,true)
    box(c===red?light:0xd79359,x,y+.119,z+.098,w,.047,.168)
    box(c===red?dark:oak,x,y-.144,z,w,.065,.264)
  }
  function grille(x,y,w,H,c=red){
    box(soot,x,y,.134,w,H,.045)
    const n=Math.round(w/.205)
    for(let i=0;i<=n;i++)box(c,x+w*(i/n-.5),y,.17,.065,H,.091)
    for(const k of [-.5,0,.5])box(c,x,y+H*k,.21,w+.11,.081,.086)
  }
  // Local +Z points downhill. Generate the model and stair colliders together.
  function stairs(x,z,angle,w,base=0,to=h,n=5){
    face(x,z,angle)
    const dx=Math.sin(angle),dz=Math.cos(angle),side=Math.abs(dx)>.5
    const tread=.314,step=(to-base)/n
    for(let i=0;i<n;i++){
      const y=to-step*i,t=(i+.5)*tread
      box(0xd89e64,0,y-.066,t,w,.13,tread-.011,timber,0,0,true)
      box(pine,0,y-step/2-.049,t+.09,w-.083,step,.085)
      for(const s of [-1,1]){
        const u=s*(w/2-.137)
        beam(iron,[u,y-.01,t],[u,y+.004,t],.015,metal,7)
      }
      solid(x+dx*t,z+dz*t,side?tread:w,side?w:tread,y,0,true)
    }
    for(const s of [-1,1])
      box(ochre,s*(w/2-.135),(base+to)/2-.094,n*tread/2,.168,.205,n*Math.hypot(step,tread),timber,Math.atan(step/tread))
  }
  Object.assign(tools,{terrace,rail,stairs,slab,grille,post,band,group})
  westBalcony(tools,solid)
  stairHouse(tools,solid)
  gateQuarter(tools,solid)
  bridge(tools,solid)
  rim(tools,solid,rnd)
  gardenLink(tools,solid)

  tools.finish('钟楼周边')
  town(tools,solid)
  tools.finish('花村町')
  approach(tools,solid,solids)
  tools.finish('樱花庭院')
  placeKeep(group,solids,()=>{
    forecourt(tools,solid,solids)
    castle(tools,solid,solids)
    tools.finish('天守阁')
  })
}

// A separate shallow collider for the upper deck leaves a full passage below it.
function bridge(tools,solid){
  const {face,box,beam,slab,terrace,stairs,rail,band,roof,masonry,timber}=tools
  const cedar=0xa26943,upper=4.45
  terrace(6.54,-5.1,3.94,3.8)
  rail(6.215,-6.92,3.285,h)
  terrace(9.26,-3.95,1.5,5.91)
  stairs(9.26,-1,0,1.48)
  stairs(6.22,-3.2,0,1.8)
  terrace(11.37,5.17,6.03,6.34)
  stairs(8.355,4.76,-pi/2,3.32)
  face(9.95,5.17,-pi/2)
  for(let i=-10;i<=10;i++){
    box(i%3?0xc58654:0xba7743,i*.302,upper-.09,-1.42,.296,.18,3.19)
    for(const z of [.047,-1.19,-2.69])beam(iron,[i*.302,upper-.01,z],[i*.302,upper+.002,z],.015,tools.metal,6)
  }
  solid(11.37,5.17,3.19,6.34,upper,3.85,true)
  for(const z of [.11,-1.19,-2.9])band(0,4.14,6.43,pine,z)
  for(let i=-4;i<=4;i++){
    box(pine,i*.72,3.96,-1.34,.175,.168,3.44)
    box(cedar,i*.72,3.96,.387,.16,.148,.037)
  }
  for(const s of [-1,1])for(const v of [-.31,-2.84]){
    const u=2.79*s
    box(pine,u,2.47,v,.295,3.21,.273,timber,0,0,true)
    slab(u,1.01,v,.37,.3,.37,0x90786b)
    box(oak,u,3.76,v,.606,.18,.38)
    box(cedar,u-.42*s,3.5,v,.151,1.12,.184,timber,0,pi*s/4)
    solid(9.95-v,5.17+u,.275,.3,4.07,h,false)
  }
  slab(0,5.32,-2.93,6.42,1.76,.22)
  box(oak,0,6.28,-3.25,6.39,.22,1.24)
  for(let i=-9;i<=9;i++)box(cedar,i*.321,6.15,-3.21,.101,.147,1.19)
  for(const y of [4.56,5.81,6.23])band(0,y,6.77,pine,-2.86)
  for(const u of [-3,-1.05,1.05,3])box(pine,u,5.43,-2.91,.156,2.05,.218)
  solid(12.88,5.17,.29,6.34,6.49,upper,false)
  // Keep the swept eave tips outside the landing at the head of the stairs.
  roof(13.23,5.22,.66,2.94,6.35,.35,cedar,0xd79359,false)
  face(9.83,2.28,-pi/2)
  masonry(.14,.73,1.27,4.15)
  slab(.14,2.03,.28,1.27,4.06,1.07,0x91827e)
  band(.14,4.09,1.42,pine,.85)
  solid(9.55,2.42,1.07,1.27,4.2,0,false)
  face(0,0)

}

function rim(tools,solid,rnd){
  const {terrace,face,box,slab,plaster,group}=tools
  terrace(-12.76,-5.17,5.58,3.66)
  face(0,0)
  // Stone foundation set back from the timbered ledge.
  slab(-2,-10.02,2.84,36,20,25.43,0x5a535f)
  slab(-13.92,-4.02,-5.36,11.98,8.08,9.95,0x716568)
  slab(-12.74,.38,-1.78,8.44,.74,3.1,0x87816d)
  solid(-12.74,-1.78,8.44,3.1,.75,0,true)
  face(0,0)
  slab(6.49,-.125,-5.89,7.21,.232,8.8,0x827952)
  slab(-13.72,-.18,10.79,6.05,.341,3.74,0x958279)
  slab(-17.9,.08,15.19,4.2,1.54,9.81,0x817758)
  solid(-17.9,15.19,4.2,9.81,.85,0,true)
  slab(9.54,-.145,.49,1.07,.27,4.18,0x9a9274)
  for(let i=0;i<23;i++){
    const x=3.36+4.87*rnd(),z=-1.6+1.47*rnd()
    if(Math.abs(x-6.22)>1.15)box(0x80716b,x,.057,z,.29+rnd()*.25,.15,.31,plaster,0,0,true)
  }
  solid(5.01,-8.62,.41,.41,3.35,0,false)
  solid(-14.8,-4.5,.57,.57,4.54,0,false)
  // The skyline sits below the terrace. Use one draw call for the distant towers.
  const skyline=[],matrix=new T.Matrix4()
  function block(x,y,z,w,H,d,c){
    skyline.push([matrix.makeScale(w,H,d).setPosition(x,y,z).clone(),new T.Color(c)])
  }
  for(let i=0;i<31;i++){
    const x=i<17?-58+7.36*i:-30-24*rnd(),z=i<17?-30-30*rnd():-29+5.21*(i-17)
    const w=3.15+4*rnd(),d=3.54+2*rnd(),y=4*rnd()-2-17*rnd()
    block(x,(y-32)/2,z,w,y+32,d,0x7b8dab)
    block(x,y+.45,z,w*.76,.9,d*.74,0xe6deea)
    if(i%3)block(x,y+1.32,z,.092,4,.092,0xbdb8cc)
    for(let j=-3;j<=3;j++){
      block(x+j*w/6,(y-32)/2,z,.138,y+32,d+.18,0xabbcd4)
      block(x,(y-32)/2,z+j*d/6,w+.19,y+32,.127,0xbfc0d8)
    }
    for(let j=0;j<5;j++)block(x,y-.24-j*2.67,z,w+.15,.35,d+.15,0x9eacc7)
  }
  // The suspended walk looks east across the city, beyond the edge of
  // the original A courtyard skyline. Layer roof plant and glass balconies.
  for(let i=0;i<44;i++){
    const x=59+6.6*(i%11)+rnd()*2.3,z=-26-Math.floor(i/11)*10-rnd()*6
    const w=3.46+rnd()*2.1,d=4+rnd()*2.17,y=-8+rnd()*10+.46*(x-59)+z*.147
    // Leave clearance for the rotated keep and its timber foundations.
    const [u,v]=toKeep(x,z)
    if(u>=45&&u<=98&&v>=-18&&v<=22)continue
    block(x,(y-31)/2,z,w,31+y,d,0x7083a6)
    for(let j=0;j<8;j++)block(x,y-j*2.38,z,w+.14,.33,d+.16,0x9daec7)
    block(x,y+.44,z,w*.67,1.02,d*.62,0xe6def1)
    for(let j=0;j<4;j++)block(x-w/2,(y-31)/2,z+(j-1.5)*d*.288,.26,31+y,.177,0xafbad3)
    if(i%3===0)block(x,y+2.2,z,.114,4.43,.11,0x9da4c0)
  }
  // Deep layers of lower roofs soften the drop between the hanging
  // terrace and the distant, hazier towers across the valley.
  for(let i=0;i<72;i++){
    const x=-57+i%18*7.6,z=-18.9-Math.floor(i/18)*8.1
    const [u,v]=toKeep(x,z)
    if(u>=45&&u<=98&&v>=-18&&v<=22)continue
    const y=-19+6*Math.sin(1.73*i),col=[0x636d88,0x7f89a2,0x697892][i%3]
    block(x,(y-30)/2,z,6.78,30+y,6.53,col)
    block(x,y+.125,z,6.95,.24,6.76,0x576681)
    block(x+.74,y+.52,z-.79,3.45,.86,2.34,0x8993a9)
  }
  block(0,-30,0,338,.2,338,0x7983a0)
  const city=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),skyline.length)
  skyline.forEach(([m,c],i)=>{city.setMatrixAt(i,m);city.setColorAt(i,c)})
  city.name='山麓街区'
  group.add(city)
}

export function hanamura(skyLut){
  const group=new T.Group(),solids=[]
  const solid=(x,z,w,d,h,base=0,land,angle=0)=>{
    const box={x,z,w,d,h,base,land}
    if(angle)Object.assign(box,{cos:Math.cos(angle),sin:Math.sin(angle)})
    solids.push(box)
  }
  const rnd=randomStream()
  const hemi=new T.HemisphereLight(0xadcfff,0xf2b18f,1.16)
  const sun=new T.DirectionalLight(0xffdfb5,5.48)
  sun.position.set(-20,26,5)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-29,right:29,top:29,bottom:-29,near:2,far:110})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.000128
  sun.shadow.normalBias=.025
  sun.shadow.radius=2
  const bounce=new T.DirectionalLight(0xc2d5ff,.50)
  bounce.position.set(3,2,5)
  group.add(hemi,sun,sun.target,bounce)
  const materials=palette()
  const sky=scenery(group,materials.bark,skyLut),look=new V()
  const lightDir=sun.position.clone().normalize()
  function shadows(size){
    if(sun.shadow.mapSize.x===size)return
    sun.shadow.map?.dispose()
    sun.shadow.map=null
    sun.shadow.mapSize.set(size,size)
    sun.shadow.normalBias=size>2048?.015:.025
    sun.shadow.bias=size>2048?-.000066:-.000128
    sun.shadow.needsUpdate=true
  }
  const lightX=new V().crossVectors(group.up,lightDir).normalize()
  const lightY=new V().crossVectors(lightDir,lightX)
  const arcadeTime={value:0}
  function animate(time,dt,camera){
    arcadeTime.value=time
    sky(time)
    // Bias the shadow volume toward what is visible. Snap in the
    // light's image plane so small steps do not make tile shadows crawl.
    camera.getWorldDirection(look)
    look.multiplyScalar(9).add(camera.position)
    look.y=4
    const u=look.dot(lightX),v=look.dot(lightY),texel=58/sun.shadow.mapSize.x
    look.addScaledVector(lightX,Math.round(u/texel)*texel-u)
        .addScaledVector(lightY,Math.round(v/texel)*texel-v)
    sun.position.copy(look).addScaledVector(lightDir,55)
    sun.target.position.copy(look)
  }
  surroundings(group)
  garden(group,solids)
  // Retain the seeded props after retiring two procedural texture generators.
  for(let i=0;i<533688;i++)rnd()
  const tools=workshop(group,rnd,materials)
  tools.arcadeTime=arcadeTime
  temple(tools,solid,group)
  tools.finish("钟楼")
  enclosure(tools,solid,rnd,group,solids)
  tools.finish()
  const landingSolids=solids.filter(s=>s.land??(s.h<=2.4))
  const field={
    solids,landingSolids,halfSize:96,
    minZ:x=>x>=-17.14&&x<=3.1?-12.68:-10.3,
    contains(x,z){
      if(x>=3.08&&x<=26.38&&z>=-14.72&&z<=-10.24)return true
      if(x>=-20&&x<=15&&z>=this.minZ(x)&&z<=16.44)return true
      if(x>=-24&&x<=-12&&z>=60&&z<=72)return true
      if(z>16.4&&z<=87.1&&x>=-24.1&&x<=24.1)return z>=64?x>=-13.2&&x<=11.2:z>=19.97||x>=-15.2
      if(x>=15&&x<=34.9&&z>=-10.26&&z<=17.5)return true
      if(x>=20&&x<=22.26&&z>17.5&&z<=20)return true
      if(x>34.9&&x<=gardenEdge&&z>=-4.8&&z<=17.5)return true
      return inKeep(x,z)
    },
    locations:{
      attack:{start:[-1,76.88,-.14,.19,.86],spawns:[[-1,68,1],[1.5,69,1],[-2,66,1]]},
      town:{start:[-8.46,60.28,-.863,.377,.86],spawns:[[-7.5,55,1],[-8.3,50,1],[.37,57.4,1]]},
      a:{start:[4.35,11.19,.42,-.05,.86],spawns:[[3.35,5.61],[.4,4.66],[-1.85,-2.34,1]]},
      tea:{start:[17.1,-5.4,-1.12,.105,.86],spawns:[[24.51,-6.32,3],[26,3.1,1],[24.21,1.1,1]]},
      garden:{start:[24.42,3.33,-pi/2,.205,.86],spawns:[[28,4.1,1],[29.33,7.948,1],[29.4,-.9,1]]},
      b:keepLocation([58.62,1.71,-1.618,.117,nave.bridge],[[66,2,3.7],[67,-2,3.7],[68,5,3.7]]),
      defense:keepLocation([90.86,-.95,1.89,.134,nave.rear],[[75,-4,nave.rear],[75,8,nave.rear],[66,2,3.7]])
    }
  }
  Object.assign(field,field.locations.a)
  if(materials.wood.map)materials.illuminate(bakeLight(group,solids))
  return {field,group,animate,shadows}
}
