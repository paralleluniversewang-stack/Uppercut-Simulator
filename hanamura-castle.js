import {stageImage} from './stage.js'
import * as T from 'three'
import {innerLanding,nave,pointB,rightWing,shiftPart} from './hanamura-layout.js'
import {lowerHall,woodRun,lockers,cliffGates} from './hanamura-trench.js'
import {cliffPorch} from './hanamura-porch.js'

// +X runs from the garden to the scroll. In this view +Z is on the right.
const pi=Math.PI,{low,deck,rear,high,court,lintel}=nave
const inkFonts='"Yuji Boku","KaiTi","STKaiti","Kaiti SC","Yu Mincho","Noto Serif CJK JP",serif'
const umber=0x563027,black=0x342127,bark=0x76422c,cedar=0xad6942,
      honey=0xe59a54,bronze=0xc48a45,brass=0xffc35e,wall=0xe5bd93,ivory=0xffefd3,
      iron=0x3e3231,slate=0x424860,clay=0xa6472d,ink=0x231823

// Use a shared lantern atlas for the whole building. The rings curve inward
// above and below the paper so the lamps have a silhouette even from below.
function paperLights(group){
  const labels=['','桜','','森','神社','','寺','盆栽','弓道','','鐘','鯉','お茶','','竜','']
  const t=document.createElement('canvas'),ctx=t.getContext('2d')
  t.width=4096;t.height=2048
  ctx.scale(2,2)
  for(let j=0;j<16;j++){
    ctx.save()
    ctx.translate((j%4)*512,Math.floor(j/4)*256)
    const g=ctx.createLinearGradient(0,0,0,256)
    for(const [a,c] of [[0,'#260e09'],[.053,'#573022'],[.058,'#b77039'],[.11,'#f7aa65'],
      [.36,'#fff1c0'],[.53,'#ffe8ae'],[.76,'#ffa461'],[.935,'#be521e'],[.94,'#543024'],[1,'#371a12']])g.addColorStop(a,c)
    ctx.fillStyle=g;ctx.fillRect(0,0,512,256)
    for(let i=19;i<242;i+=8){
      ctx.fillStyle='#70341248';ctx.fillRect(0,i,512,1.9)
      ctx.fillStyle='#fffbdc69';ctx.fillRect(0,i+2,512,1)
    }
    for(let i=0;i<3500;i++){
      const x=(i*137.3827)%512,y=(Math.sin(i*7.564)+1)*128
      ctx.fillStyle=i%2?'#fff1ac29':'#793a2416'
      ctx.fillRect(x,y,.53+(i%11)*.19,.48)
    }
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#35180e'
    const s=labels[j]
    ctx.font='400 '+(s.length===1?99:66)+'px '+inkFonts
    for(let i=0;i<s.length;i++)for(const x of [0,256,512]){
      ctx.save()
      ctx.translate(x,(s.length===1?105:84)+i*57)
      ctx.transform(.9,-.04,-.085,1,0,0)
      ctx.fillText(s[i],0,0)
      ctx.restore()
    }
    ctx.restore()
  }
  const tex=new T.CanvasTexture(t)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  const profile=[[0,.52],[.058,.52],[.061,.68],[.104,.84],[.22,.966],[.54,1],[.8,.956],[.906,.86],[.938,.69],[.94,.52],[1,.52]]
  const p=[],c=[],uv=[],idx=[],sources=[],sides=32
  function lamp(x,y,z,height,label=0,angle=0,radius=.337){
    const k=p.length/3
    sources.push([x,y,z,height,radius])
    for(const [v,r] of profile){
      for(let i=0;i<=sides;i++){
        const a=angle+(i/sides-.5)*2*pi,R=r*height*radius
        const b=(.91+.16*Math.cos(a-angle))*(label===0?1.45:1.24)
        p.push(x+Math.cos(a)*R,y+(v-.5)*height,z-Math.sin(a)*R)
        c.push(b,b,b)
        uv.push((label%4+.002+.996*i/sides)/4,1-(Math.floor(label/4)+.998-.996*v)/4)
      }
    }
    for(let j=0;j<profile.length-1;j++)for(let i=0;i<sides;i++){
      const n=k+j*(sides+1)+i
      idx.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1)
    }
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(idx)
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide}))
    mesh.name='御堂与道场 · 纸灯笼'
    mesh.userData.paperLights=sources
    mesh.material.name='washi'
    group.add(mesh)
  }
  return {lamp,finish}
}

// Front-on extract of the supplied 02:32 hall frame. Stop the picture
// at the outline of the transom and build the matching trim in relief.
function byobu(tools){
  const {group,box,curve,beam,metal,timber}=tools
  const map=new T.Texture(stageImage('mural'))
  map.needsUpdate=true
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const w=12.28,h=5.74,top=13.73,left=2-w/2
  const edge=[[0,.995],[.17,.995],[.18,.906],[.262,.902],[.309,.866],[.37,.758],
    [.424,.697],[.466,.672],[.50,.614],[.54,.662],[.58,.70],[.651,.82],
    [.687,.87],[.748,.906],[.817,.91],[.826,.995],[1,.995]]
  const geo=new T.PlaneGeometry(w,h,96,32)
  const {uv,position}=geo.attributes
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),k=Math.max(1,edge.findIndex(([t])=>t>=u))
    const [a,m]=edge[k-1],[b,n]=edge[k]
    const v=(1-uv.getY(i))*(m+(n-m)*(u-a)/(b-a))
    uv.setXY(i,u,1-v)
    position.setY(i,h*(.5-v))
  }
  const scroll=new T.Mesh(geo,new T.MeshBasicMaterial({map,color:new T.Color(1.36,1.37,1.38)}))
  scroll.position.set(73.61,top-h/2,left+w/2)
  scroll.rotation.y=-pi/2
  scroll.name='双龙屏风'
  group.add(scroll)
  box(black,73.659,10.86,2,.063,5.82,15.76)
  for(const [a,b] of [[-5.7,left],[left+w,9.74]]){
    const width=b-a,count=Math.ceil(width/.33)
    for(let j=0;j<count;j++)box(j%2?umber:bark,73.576,10.86,a+width*(j+.5)/count,
      .088,5.75,width/count-.009)
    for(const y of [8.35,13.27])box(black,73.489,y,(a+b)/2,.117,.12,width)
  }
  for(const z of [left,left+w]){
    box(black,73.477,10.86,z,.231,5.88,.213)
    box(bronze,73.351,10.86,z,.042,5.69,.048,metal)
  }
  box(bronze,73.44,top-.038,left+w/2,.103,.047,w,metal)
  for(const [x,r,offset,c,mat] of [[73.48,.136,0,umber,timber],[73.35,.041,.015,bronze,metal]]){
    curve(c,edge.map(([u,v])=>[x,top-h*v+offset,left+w*u]),r,mat,76)
  }
  for(const s of [-1,1]){
    curve(bronze,[[73.16,8.22,2+s*3.53],[73.16,8.32,2+s*2.72],[73.16,9.37,2+s*.72],[73.16,9.50,2]],.055,metal,22)
    for(let i=0;i<7;i++)beam(bronze,[73.28,8.52,2+s*.3],[73.28,9.37-i*i*.021,2+s*.31*i],.027,metal,8)
  }
  beam(bronze,[73.48,8.96,2],[73.17,8.96,2],.28,metal,24)
}

// One rectified frame from the supplied 00:52.400 close-up, including
// the seal and the ink splashes. Keep the split open through the paper.
function altarScroll({group,box,beam,metal,plaster}){
  const image=stageImage('dragon-scroll')
  const map=new T.Texture(image)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  map.needsUpdate=true
  const silk=new T.MeshStandardMaterial({map,roughness:.91,emissiveMap:map,
    color:0x766f66,emissive:0xfff6ed,emissiveIntensity:.94,side:T.DoubleSide})
  const pos=[],uv=[],indices=[],rows=80
  // Both halves share the same UVs at the seam above the tear. Open the
  // last few rows into two different silhouettes with a curled left lip.
  for(const left of [true,false]){
    const cols=left?8:24,base=pos.length/3
    for(let j=0;j<=rows;j++){
      const v=j/rows,t=Math.max(0,(v-.9)*10)
      const split=.233-t*(left?.197:.096)
      for(let i=0;i<=cols;i++){
        const f=i/cols,u=left?split*f:split+(1-split)*f
        const curl=.032*Math.pow(v,14)+.036*t*t*(left?f:0)
        const ripple=.005*Math.sin(u*15+v*5)+.003*Math.cos(u*27-v*7)
        const wrap=.045*Math.sin(Math.min(1,v*23)*pi)
        pos.push(72.944-curl-ripple*v-wrap,7.115-2.78*v+.011*v*v*Math.sin(u*7),2+(u-.5)*1.22)
        uv.push(u,1-v)
        if(i<cols&&j<rows){
          const a=base+j*(cols+1)+i,b=a+cols+1
          indices.push(a,b,a+1,b,b+1,a+1)
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const paper=new T.Mesh(geo,silk)
  paper.name='竜頭蛇尾 · 绢本挂轴'
  paper.castShadow=paper.receiveShadow=true
  group.add(paper)
  box(0xdeb588,73.15,5.65,2,.16,3.56,2.31,plaster)
  beam(0x65231e,[72.973,7.083,1.35],[72.973,7.083,2.65],.057,metal,24)
  beam(bronze,[72.974,7.083,1.236],[72.974,7.083,2.764],.044,metal,24)
}

export function castle(tools,solid,solids){
  const {face,box,beam,curve,metal,timber,slab,roof,plaster,basic,sign,glow,group,batch}=tools
  const {lamp,finish}=paperLights(group)
  const lampPaper=new T.MeshBasicMaterial({vertexColors:true})
  // A local pool of warm reflected light avoids dozens of per-pixel lights.
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64)
  grad.addColorStop(0,'#ffe0ad');grad.addColorStop(.43,'#ffab6380');grad.addColorStop(1,'#ee8e5300')
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
  const falloff=new T.CanvasTexture(c)
  falloff.colorSpace=T.SRGBColorSpace
  const poolMat=new T.MeshBasicMaterial({map:falloff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.37})
  const plane=new T.PlaneGeometry()
  function pool(x,y,z,w,d){
    const m=new T.Mesh(plane,poolMat)
    m.scale.set(w,d,1);m.rotation.x=-pi/2;m.position.set(x,y+.009,z);group.add(m)
  }
  // Soft-edged light footprints through the paper grids. Project the
  // window with a shear, keeping it on the floor even at a grazing angle.
  const lightMap=document.createElement('canvas')
  lightMap.width=lightMap.height=256
  const g=lightMap.getContext('2d')
  const tint=g.createLinearGradient(0,0,0,256)
  tint.addColorStop(0,'#ffc87644')
  tint.addColorStop(.24,'#ffdc9dce')
  tint.addColorStop(1,'#ffedb7')
  g.fillStyle=tint
  g.filter='blur(2.8px)'
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)g.fillRect(9+i*40,8+j*48,35,43)
  const lightTexture=new T.CanvasTexture(lightMap)
  lightTexture.colorSpace=T.SRGBColorSpace
  const bounced=new T.MeshBasicMaterial({map:lightTexture,transparent:true,opacity:.32,
    blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
  const contact=new T.MeshBasicMaterial({map:falloff,color:0x29150f,transparent:true,opacity:.76,depthWrite:false})
  function shade(x,y,z,w,d){
    const m=new T.Mesh(plane,contact)
    m.rotation.x=-pi/2;m.scale.set(w,d,1);m.position.set(x,y+.012,z)
    m.renderOrder=1;group.add(m)
  }
  function sunlight(x,y,z,w,d,skew){
    // Bake the shear into the geometry so rotateKeep can pivot the mesh.
    const geo=plane.clone()
    geo.applyMatrix4(new T.Matrix4().set(w,skew,0,0,0,0,1,0,0,-d,0,0,0,0,0,1))
    const m=new T.Mesh(geo,bounced)
    m.position.set(x,y+.014,z)
    group.add(m)
  }
  function lit(x,y,z,color,intensity,dist){
    const light=new T.PointLight(color,intensity,dist,2)
    light.position.set(x,y,z);group.add(light)
  }
  function floor(x0,x1,z0,z1,y,base=0,tatami=false){
    const x=(x0+x1)/2,z=(z0+z1)/2,W=x1-x0,D=z1-z0
    solid(x,z,W,D,y,base,true)
    const thickness=base?y-base:.42
    box(umber,x,y-(thickness+.07)/2,z,W,thickness-.07,D)
    const n=Math.ceil(D/(tatami?1.34:.334)),p=D/n
    const m=tatami?Math.round(W/2.6):1
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const u=x0+(j+.5)*W/m,v=z0+(i+.5)*p
      box(tatami?(i%2?0xe3bf86:0xd1af7a):cedar,u,y-.035,v,W/m-.004,.07,p-.006,tatami?plaster:timber)
      if(tatami)box(0x69553f,u,y-.002,v+p/2-.019,W/m,.009,.043)
    }
  }
  function panel(x0,x1,z0,z1,b,t,col=wall){
    const x=(x0+x1)/2,z=(z0+z1)/2,W=x1-x0,D=z1-z0
    solid(x,z,W,D,t,b,false)
    slab(x,(t+b)/2,z,W,t-b,D,col)
    for(const y of [b+.13,t-.18])box(bark,x,y,z,W+.09,.211,D+.09)
  }
  function column(x,z,b,t,r=.36){
    solid(x,z,r,r,t,b,false)
    box(bark,x,(t+b)/2,z,r,t-b,r,timber,0,0,true)
    for(const y of [b+.17,t-.46]){
      box(iron,x,y,z,r+.04,.24,r+.04,metal)
      box(bronze,x,y+.12,z,r+.059,.034,r+.059,metal)
    }
    for(let k=0;k<3;k++)box(k%2?cedar:umber,x,t-.41+.157*k,z,r+.16*k,.14,r+.17*k)
  }
  function guard(x0,z0,x1,z1,y){
    const n=Math.ceil(Math.hypot(x0-x1,z0-z1)/1.55)
    for(let i=0;i<=n;i++){
      const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n
      box(umber,x,y+.49,z,.134,.98,.134)
      box(bronze,x,y+.94,z,.152,.105,.152,metal)
      beam(iron,[x,y+.992,z],[x,y+1.12,z],.062,metal,8)
    }
    for(let i=0;i<3;i++)box(i===2?cedar:bark,(x0+x1)/2,y+.25+.32*i,(z0+z1)/2,Math.abs(x1-x0)+.138,.091,Math.abs(z1-z0)+.138)
    solid((x0+x1)/2,(z0+z1)/2,Math.abs(x1-x0)+.13,Math.abs(z1-z0)+.13,y+1,y,false)
  }
  function stair(x0,x1,z,w,foot,top,n){
    const dx=(x1-x0)/n,dy=(top-foot)/n,s=Math.sign(dx)
    for(let i=0;i<n;i++){
      const x=x0+(i+.5)*dx,y=foot+(i+1)*dy
      box(umber,x,(foot+y)/2,z,Math.abs(dx),y-foot,w)
      box(cedar,x,y-.036,z,Math.abs(dx)+.015,.072,w+.011)
      box(honey,x-dx/2-.009*s,y-.024,z,.013,.015,w-.034)
      solid(x,z,Math.abs(dx),w,y,foot,true)
    }
    for(const side of [-1,1]){
      const v=z+w*.48*side
      const run=Math.hypot(x1-x0,top-foot)
      box(umber,(x1+x0)/2,(foot+top)/2-.157,v,run,.241,.143,timber,0,Math.atan((top-foot)/(x1-x0)))
    }
  }
  const darkBeam=(x,y,z,w,H,d)=>box(umber,x,y,z,w,H,d)

  const frame=(x,z,y,w,h,onX=true,light=0xffcf95)=>{
    const grid=(u,v,W,H,d,col,mat=timber)=>{
      if(onX)box(col,x,y+v,z+u,d,H,W,mat)
      else box(col,x+u,y+v,z,W,H,d,mat)
    }
    grid(0,0,w,h,.048,light,lampPaper)
    const n=Math.ceil(w/.36),m=Math.ceil(h/.39)
    for(let i=0;i<=n;i++)grid(w*(i/n-.5),0,i===0||i===n?.09:.034,h+.081,.12,bark)
    for(let i=0;i<=m;i++)grid(0,h*(i/m-.5),w,i===0||i===m?.09:.031,.115,bark)
  }
  // Diffuse daylight falls through the roof lattice onto the tatami.
  function skylight(){
    const tex=document.createElement('canvas')
    tex.width=tex.height=512
    const g=tex.getContext('2d')
    const fade=g.createRadialGradient(243,252,36,250,253,277)
    fade.addColorStop(0,'#fff9dc')
    fade.addColorStop(.66,'#ffeacdb8')
    fade.addColorStop(1,'#ffdd8000')
    g.filter='blur(10px)'
    g.fillStyle=fade
    for(let j=0;j<5;j++)for(let i=0;i<4;i++)g.fillRect(1+128*i,7+100*j,108,85)
    const map=new T.CanvasTexture(tex)
    map.colorSpace=T.SRGBColorSpace
    const groundLight=new T.Mesh(plane,new T.MeshBasicMaterial({
      map,transparent:true,opacity:.84,blending:T.AdditiveBlending,depthWrite:false}))
    groundLight.scale.set(7.96,9.36,1)
    groundLight.rotation.set(-pi/2,0,-.27)
    groundLight.position.set(pointB.x,court+.018,pointB.z)
    group.add(groundLight)
  }
  face(0,0)
  lowerHall(tools,solid,{floor,panel,frame,pool,shade,lamp,lampPaper})
  // There are two separate routes from the shoji hall. The short
  // flight at its mouth reaches the beam. At the far end four more
  // steps and a left turn enter the balcony through a single doorway.
  const {edge,wall:partition,start,end,flightStart,flightLeft,flightRight,
    door:[doorA,doorB],landingStart,landingEnd}=rightWing
  const stairAxis=(flightLeft+flightRight)/2, stairWidth=flightRight-flightLeft
  const cornice=14.54,highCeiling=12.472
  const mid=(start+end)/2,length=end-start
  const near=partition-.145,far=partition+.145
  floor(53,58.43,11.5,17.5,innerLanding,innerLanding-.309)
  floor(58.43,landingStart,partition,17.5,innerLanding,innerLanding-.309)
  floor(56,58.43,-8,11.5,high,high-.42)
  floor(58.43,end,edge,partition,high,high-.42)
  floor(landingStart,landingEnd,partition,15.89,high,high-.42)
  floor(62,71.5,-8,-5,high,high-.42)
  woodRun(tools,solid,57.364,12.87,57.364,11.5,2.46,innerLanding,high,4,false)
  woodRun(tools,solid,60.586,14.456,landingStart,14.456,2.418,innerLanding,high,4,false)
  // The beam and balcony do not merge at their corners. The opaque
  // panel between them is visible ahead when climbing from the dojo.
  panel(53,55.932,11.424,11.621,innerLanding,10.98,ivory)
  panel(58.43,landingStart,near,far,innerLanding,high-.42,umber)
  for(const x of [53.648,54.571,55.494])frame(x,11.684,8.078,.92,2.744,false,0xffe4c3)
  box(umber,54.57,7.233,11.753,2.842,.177,.13)
  for(const [a,b] of [[far,13.246],[15.666,17.5]])
    panel(landingStart-.145,landingStart+.045,a,b,innerLanding,11.33,ivory)
  panel(landingStart-.145,landingStart+.045,13.246,15.666,10.24,11.33,ivory)
  for(const v of [13.246,15.666])column(landingStart-.047,v,innerLanding,10.35,.191)
  for(const x of [57.09,58.91,60.73])frame(x,17.338,8.257,1.788,2.723,false,0xffddaf)
  darkBeam(58.91,7.243,17.225,5.431,.152,.16)
  for(const x of [59.367,60.773])frame(x,far+.058,8.228,1.379,2.701,false,0xf6d7a1)
  darkBeam(60.07,7.24,far+.141,2.906,.157,.16)
  darkBeam(58.99,10.182,17.29,6.069,.215,.201)
  darkBeam(60.129,10.182,far+.031,3.45,.215,.201)
  darkBeam(57.242,10.182,11.636,2.508,.215,.201)
  for(let i=0;i<9;i++)darkBeam(56.15+i*.722,10.454,14.46,.138,.18,5.961)
  darkBeam(59.028,10.675,14.504,6.14,.271,6.023)
  solid(59.028,14.504,6.14,6.023,10.811,10.54,false)
  sunlight(54.65,innerLanding,14.5,2.384,3.311,.06)
  // The middle of the walk rises clear of the entrance. Both window
  // recesses stay at the level of the side galleries. Retain a continuous
  // soffit below, with short timber flights up to the observation ledge.
  const width=2.29,xMid=58.43-width/2
  floor(56.14,58.43,-.934,4.934,lintel,high)
  woodRun(tools,solid,xMid,-2.294,xMid,-.934,width,high,lintel,4,false)
  woodRun(tools,solid,xMid,6.294,xMid,4.934,width,high,lintel,4,false)
  for(const [a,b,lo,hi] of [[-8,-2.294,high,high],[-2.294,-.934,high,lintel],
      [-.934,4.934,lintel,lintel],[4.934,6.294,lintel,high],[6.294,edge,high,high]]){
    const length=Math.hypot(b-a,hi-lo),angle=-Math.atan2(hi-lo,b-a),y=(hi+lo)/2
    box(umber,58.4,y+.057,(a+b)/2,.12,.24,length+.024,timber,angle)
    box(bronze,58.43,y+.178,(a+b)/2,.08,.033,length+.018,metal,angle)
  }
  box(bark,58.408,(high+lintel)/2,2,.122,lintel-high,5.88)
  for(const z of [-.921,4.921])box(bronze,58.472,lintel-.18,z,.026,.219,.18,metal)
  floor(53,56,6.95,11.5,high,high-.42)
  guard(53.12,7.06,53.12,11.59,high)
  guard(53.14,7.06,55.68,7.06,high)
  for(const z of [7.07,10.06]){
    beam(bark,[52.96,high-.44,z],[52.975,high-1.298,z+.577],.102)
    box(cedar,54.49,high-.36,z,3.09,.159,.19)
  }
  // The landing at the side of the mural turns directly into a
  // single flight. Its head shares the balcony axis, without the
  // additional room that used to force a second turn at the top.
  floor(73.9,79,-8,9.16,rear)
  floor(end,79,9.16,partition,rear)
  stair(flightStart,end,stairAxis,stairWidth,rear,high,16)
  panel(end,73.984,9.03,9.345,court,cornice,ivory)
  panel(end,78.91,flightRight,partition+.14,0,cornice,ivory)
  panel(end-.09,end+.091,edge,9.405,high-.43,cornice,ivory)
  panel(end-.09,end+.091,9.361,flightRight,10.948,cornice,ivory)
  // A short cheek under the balcony and the small calligraphy recess.
  panel(end-.13,end+.065,9.03,rightWing.lower+.095,court,high-.42,ivory)
  for(const x of [end,71.477,73.83])column(x,9.049,court,cornice,.263)
  for(const h of [court+.131,5.31,6.755])darkBeam((end+71.48)/2,h,9.011,71.48-end,.119,.118)
  box(bark,72.73,5.21,8.961,1.23,3.27,.079)
  box(0xdfbc86,72.73,5.21,8.906,1.18,3.06,.055,plaster)
  sign('七転八起',72.73,5.23,8.856,.94,2.64,pi,'#e0b780','#341912',true)
  for(const y of [3.69,6.75])beam(bronze,[72.01,y,8.89],[73.45,y,8.89],.044,metal)
  for(const z of [flightLeft-.022,flightRight+.022]){
    const side=z<stairAxis?1:-1
    for(let i=0;i<22;i++){
      const u=end+(flightStart-end)*(i+.5)/22
      box(i%3?0x925739:0x875036,u,7.58,z,.244,6.084,.092)
    }
    const slope=Math.atan((high-rear)/(end-flightStart))
    for(const offset of [.23,2.692])box(umber,(end+flightStart)/2,(high+rear)/2+offset,
      z+side*.071,Math.hypot(high-rear,flightStart-end),.168,.101,timber,0,slope)
    for(const x of [end,flightStart])column(x,z, x===end?high:rear,10.809,.192)
  }
  darkBeam(end,10.837,stairAxis,.342,.218,stairWidth+.368)
  darkBeam(flightStart,7.79,stairAxis,.33,.221,stairWidth+.364)
  panel(flightStart-.128,flightStart+.128,9.28,flightRight,7.811,10.93,ivory)
  box(bark,71.296,11.027,stairAxis,5.56,.235,stairWidth+.299)
  solid(71.296,stairAxis,5.56,stairWidth+.299,11.145,10.91,false)
  for(let i=0;i<9;i++)darkBeam(end+.38+i*.609,10.86,stairAxis,.106,.146,stairWidth)
  darkBeam(76.51,7.854,stairAxis,4.975,.241,2.54)
  solid(76.51,stairAxis,4.975,2.54,7.978,7.73,false)
  for(const x of [74.1,76.45,78.721])darkBeam(x,7.655,stairAxis,.147,.224,2.435)
  lamp(71.851,9.524,stairAxis,.915,10)
  darkBeam(71.851,10.408,stairAxis,.044,.889,.044)
  glow(71.851,9.43,stairAxis,2.3,0xffa748,.35)
  pool(76.53,rear,10.472,3.829,3.824)
  // Entry, side portal and return gallery. Gateways are split around
  // their actual sills, lintels and jambs, including the lower entrance.
  for(const [a,b] of [[-8,-6.91],[-4.11,-.25],[4.25,6.64],[10.86,12.5],[16.42,17.5]])panel(55.79,56.18,a,b,low,cornice,ivory)
  // Open transom above the garden. Its sill is clear of the porch eave,
  // close enough to hop onto from the gallery without a movement skill.
  panel(55.79,56.18,-6.91,-4.11,low,7.82,ivory)
  panel(55.79,56.18,-6.91,-4.11,10.67,cornice,ivory)
  solid(55.93,-5.51,1.03,2.87,7.98,7.76,true)
  box(cedar,55.93,7.87,-5.51,1.03,.22,2.87)
  box(umber,55.93,10.68,-5.51,.82,.23,3.21)
  for(const z of [-6.96,-4.06]){
    darkBeam(55.88,9.19,z,.63,2.98,.22)
    box(bronze,55.54,8.16,z,.053,.17,.243,metal)
    beam(bark,[55.48,7.72,z],[55.8,7.29,z],.091)
  }
  // Front wall under the balcony is solid. The passage from the stone
  // room reaches the vestibule upstairs, not the garden through the pit.
  panel(55.79,56.18,6.64,10.86,low,high,ivory)
  for(const [a,b] of [[6.64,7.11],[9.91,10.86]])panel(55.79,56.18,a,b,high,10.66,ivory)
  panel(55.79,56.18,6.64,10.86,10.66,cornice,ivory)
  box(cedar,55.93,high+.018,8.51,1.03,.036,2.87)
  sunlight(56.91,high,8.42,2.2,2.81,.25)
  for(const y of [low+.146,low+2.332,4.192,6.689])darkBeam(56.196,y,7.972,.142,.157,7.119)
  for(const [a,b,y,h] of [[-.25,4.25,deck,6.84],[12.5,16.42,innerLanding,10.64]]){
    if(y===deck)panel(55.79,56.18,a,b,low,y,0x96817c)
    if(y===innerLanding)panel(55.79,56.18,a,b,5.278,innerLanding,ivory)
    panel(55.79,56.18,a,b,h,cornice,ivory)
    for(const z of [a,b])column(55.923,z,y,h,.217)
    darkBeam(55.868,h+.13,(a+b)/2,.373,.36,b-a+.91)
    box(bronze,55.648,h+.07,(a+b)/2,.091,.054,b-a+.7,metal)
  }
  // The entrance has two open overlooks and a solid apron between.
  for(const z of [-5.51,8.51]){
    darkBeam(56.26,10.71,z,.34,.22,3.5)
    for(const s of [-1,1])darkBeam(56.26,9.21,z+s*1.44,.29,3,.18)
  }
  for(const z of [-7.75,-3.85,-2.18,5.48,11.61,16.97]){
    const b=z===8.61?4.42:0
    darkBeam(55.69,(b+cornice)/2,z,.39,cornice-b,.34)
    darkBeam(56.25,(b+cornice)/2,z,.27,cornice-b,.27)
    for(const y of [6.92,12.95,13.31])box(bark,55.58,y,z,.53,.26,.65)
  }
  for(const y of [6.86,10.91,12.68,13.59]){
    const d=y===6.86?20.06:25.86,z=y===6.86?2:4.75
    darkBeam(55.65,y,z,.36,.25,d)
    darkBeam(56.26,y,z,.21,.28,d)
    box(cedar,55.46,y+.09,z,.04,.04,d)
  }
  for(const z of [-6.56,-3.67])frame(55.66,z,5.59,2.12,1.81,true,0x583828)
  // Sloping timber panels beneath the gable, seen when looking back from B.
  for(let i=0;i<61;i++){
    const z=-7.81+i*.319
    box(i%4?0xb5794d:0xcd8d62,57.38,12.52,z,3.66,.125,.313,timber,0,.972)
  }
  for(const z of [-7.75,-3.84,-.26,4.28,6.65,10.86]){
    box(umber,57.6,12.4,z,4.03,.22,.24,timber,0,.972)
    darkBeam(58.65,13.67,z,.35,1.55,.36)
  }
  for(const z of [-.24,4.23])darkBeam(56.26,3.92,z,.37,5.92,.28)
  // Two interior posts frame the raised section of the crosswalk.
  // Leave the stair landing and both sightlines to the garden clear.
  for(const z of [-1.369,5.369]){
    column(58.273,z,high,13.486,.283)
    darkBeam(58.273,13.518,z,.362,1.284,.368)
    pool(56.98,high,z,2.8,3.37)
  }
  cliffGates(tools,solid,{floor,panel,frame,pool})
  sunlight(57.33,high,-6.95,2.12,2.42,.06)
  panel(53,79,17.5,17.92,low,cornice)
  for(const x of [56.46,59.88,63.24,66.76,71.5,74.8,78.7]){
    // Keep the side door clear up to the crossbeam over the shoe shelves.
    if(x!==66.76)column(x,-7.83,x<61?high:deck,cornice,.319)
    column(x,17.32,low,cornice,.38)
  }
  for(const x of [58.24,61.52,65,69.08,73.2,76.8]){
    frame(x,-8.46,11.31,2.32,1.16,false,0x362a31)
    if(x>72)frame(x,-8.45,5.556,2.153,1.814,false,0x6a4843)
  }
  for(const z of [-7.86,17.43]){
    for(const y of [7.05,12.36,13.61])darkBeam(67.5,y,z,23,.24,.29)
  }
  darkBeam(67.5,4.04,17.43,23,.24,.29)
  darkBeam(62.596,4.04,-7.86,4.04,.24,.29)
  darkBeam(75.05,4.04,-7.86,7.5,.24,.29)
  // Only one opening in the long back wall. Its landing is shallow
  // and fully screened from the lower locker room and the stairs.
  panel(start-.132,start+.123,edge+.153,far,high,cornice,ivory)
  for(const [a,b] of [[start,doorA],[doorB,end]])
    panel(a,b,near,far,high,cornice,ivory)
  panel(doorA,doorB,near,far,10.021,cornice,ivory)
  panel(doorB,landingEnd+.14,far,15.911,high,11.356,ivory)
  panel(landingStart,landingEnd,15.71,15.911,high,11.356,ivory)
  darkBeam((landingStart+landingEnd)/2,10.527,13.829,3.013,.177,4.024)
  solid((landingStart+landingEnd)/2,13.829,3.013,4.024,10.616,10.438,false)
  for(const v of [12.123,13.911,15.612])darkBeam(63.47,10.398,v,2.954,.123,.172)
  for(const h of [high+.16,high+.821,9.742]){
    darkBeam(landingStart+.064,h,12.659,.121,.12,1.214)
    darkBeam(doorB-.03,h,13.899,.123,.128,3.79)
    darkBeam(63.489,h,15.661,2.802,.134,.124)
  }
  for(const x of [start,doorA,doorB,end]){
    column(x,near+.035,high,highCeiling,.204)
    if(x===doorA||x===doorB){
      box(bark,x,10.127,near-.035,.376,.191,.392)
      box(bronze,x,10.146,near-.235,.229,.042,.048,metal)
    }
  }
  darkBeam((doorA+doorB)/2,10.017,partition-.064,doorB-doorA+.46,.193,.437)
  for(const [a,b] of [[start,doorA],[doorB,end]]){
    for(const y of [high+.141,9.687])darkBeam((a+b)/2,y,near-.014,b-a,.122,.126)
  }
  // Tall wooden wainscot and a single row of lockers to the right of
  // the doorway, as seen standing on the opposite side of the hall.
  for(const y of [high+.159,9.689,10.079])
    darkBeam(start+.121,y,(edge+near)/2,.129,.14,near-edge)
  for(const z of [edge+.17,(edge+near)/2,near])
    darkBeam(start+.116,8.612,z,.181,2.722,.146)
  const sideDepth=near-edge
  for(const [w,d,x,z] of [[length,0,mid,near-.051],[0,sideDepth,start+.174,(edge+near)/2]]){
    box(umber,x,11.267,z,w||.028,2.327,d||.028)
    const n=Math.ceil((w+d)/.284)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n-.5
      box(i%3?bark:0x7d4931,x+t*w,11.267,z+t*d,w?w/n-.006:.11,2.327,d?d/n-.006:.11)
    }
    darkBeam(x,10.115,z,w+.184,.194,d+.189)
  }
  lockers(tools,solid,60.109,near-.344,high,3)
  shade(60.109,high,near-.436,2.373,1.042)
  // The open front stops at one closed transom. Joists run into
  // bearing beams, no second open gallery floats above the balcony.
  const depth=partition-edge,zMid=(edge+partition)/2
  darkBeam(mid,highCeiling,zMid,length+.23,.248,depth+.088)
  solid(mid,zMid,length+.23,depth+.088,highCeiling+.124,highCeiling-.124,false)
  for(let i=0;i<27;i++)darkBeam(start+(i+.5)*length/27,highCeiling-.164,zMid,
    .096,.137,depth-.05)
  for(const z of [edge+.14,zMid,near])darkBeam(mid,highCeiling-.291,z,length+.203,.217,.219)
  const fascia=11.864
  panel(start-.115,end+.115,edge+.003,edge+.276,fascia,cornice,0xd2a77b)
  for(const [y,w,h] of [[fascia,.462,.287],[fascia+.224,.33,.147],[13.478,.54,.367],[13.884,.621,.183]])
    darkBeam(mid,y,edge+.131,length+.357,h,w)
  for(let i=0;i<25;i++){
    const x=start+(i+.5)*length/25
    box(bark,x,13.777,edge-.081,.124,.176,.67)
    box(bronze,x,13.767,edge-.417,.112,.106,.019,metal)
  }
  // Continuous plinth, three main posts and one low timber rail.
  const posts=[start,mid,end]
  for(const x of posts){
    column(x,edge+.15,high,fascia,.36)
    darkBeam(x,12.855,edge+.091,.329,1.96,.381)
    for(let i=0;i<3;i++){
      box(i===1?cedar:umber,x,13.014+.159*i,edge+.048,.47+.284*i,.152,.47+.201*i)
      box(bronze,x,12.95+.159*i,edge-.187-.101*i,.369+.273*i,.024,.023,metal)
    }
    darkBeam(x,12.049,zMid,.234,.253,depth)
  }
  for(let i=0;i<=8;i++)darkBeam(start+length*i/8,high+.073,edge+.044,.108,.142,.145)
  darkBeam(mid,high+.169,edge+.044,length,.091,.209)
  box(honey,mid,high+.217,edge+.044,length,.016,.206)
  solid(mid,edge+.044,length,.209,high+.225,high,true)
  darkBeam(mid,high-.227,edge+.033,length+.223,.391,.215)
  box(cedar,mid,high-.048,edge-.052,length+.273,.079,.116)
  lamp(61.477,10.983,zMid,1.161,1,pi/2,.199)
  darkBeam(61.477,11.848,zMid,.044,.659,.044)
  glow(61.477,10.921,zMid,2.629,0xffaf54,.293)
  for(const x of [60.488,66.54])pool(x,high,zMid,6.072,4.681)
  pool(63.456,high,13.687,3.481,4.641)
  // The opposite perch has one low recessed shoji, two solid returns
  // and a dark end recess directly over the wooden side entrance.
  const perchEnd=71.497
  panel(perchEnd-.1,perchEnd+.13,-8,-4.93,high-.421,cornice,ivory)
  panel(perchEnd,73.723,-5.164,-4.93,court,cornice,ivory)
  panel(61.93,62.134,-8,-5,high,11.881,ivory)
  for(const x of [62.086,perchEnd])column(x,-5.126,high,11.932,.314)
  for(const x of [62.226,64.19,67.753,69.157])darkBeam(x,9.542,-7.862,.141,4.582,.267)
  for(const x of [64.852,65.982,67.112])frame(x,-7.77,8.659,1.126,1.327,false,0xc2a686)
  for(const y of [high+.152,7.931,9.383])darkBeam(65.989,y,-7.681,3.611,.119,.18)
  for(const y of [high+.16,8.91,9.823])darkBeam(63.18,y,-7.764,2.064,.121,.113)
  // The unlit bay beside the paper screen turns back into the recess.
  // Its front rail stops at the jamb; the main opening is uninterrupted.
  panel(68.854,69.102,-8,-5.891,high,11.894,0x835139)
  for(let j=0;j<12;j++)box(j%3?0x704329:0x65402e,69.16+j*.19,9.476,-7.683,.186,4.436,.251)
  darkBeam(68.966,9.558,-5.854,.262,4.665,.276)
  darkBeam(70.214,high+.374,-5.047,2.535,.704,.163)
  solid(70.214,-5.047,2.535,.163,high+.726,high,false)
  darkBeam(70.214,high+.761,-5.047,2.646,.12,.232)
  for(const z of [-7.802,-5.138])darkBeam(66.794,11.794,z,9.626,.26,.341)
  for(const x of [62.1,63.61,65.12,66.63,68.14,69.65,71.16])
    darkBeam(x,11.936,-6.478,.123,.181,2.993)
  darkBeam(66.788,12.152,-6.478,9.718,.252,3.084)
  solid(66.788,-6.478,9.718,3.084,12.28,12.026,false)
  panel(61.93,71.612,-5.242,-4.978,11.853,cornice,0xd2a77b)
  for(const y of [11.931,13.463])darkBeam(66.806,y,-5.063,9.881,.269,.42)
  for(let i=0;i<24;i++){
    const x=62.081+i*.402
    box(bark,x,13.703,-4.934,.124,.176,.691)
    box(bronze,x,13.699,-4.586,.108,.131,.026,metal)
  }
  darkBeam(66.787,high-.273,-5.062,9.712,.38,.235)
  darkBeam(66.787,high+.238,-5.062,9.537,.121,.197)
  box(cedar,66.787,high+.306,-5.062,9.592,.036,.216)
  for(let i=0;i<8;i++)darkBeam(62.201+i*1.306,high+.09,-5.062,.091,.192,.143)
  solid(66.787,-5.062,9.537,.195,high+.319,high,true)
  lamp(65.838,10.22,-6.034,1.112,14,-pi/2,.202)
  darkBeam(65.838,11.368,-6.034,.047,1.43,.047)
  pool(65.838,high,-6.42,4.784,2.946)
  skylight()
  for(const side of [-1,1])for(let j=0;j<3;j++){
    const x=66.59+j*1.712,z=2+side*4.171
    shade(x,court,z,1.32,1.127)
    box(0x929247,x,court+.046,z,.819,.084,.664,plaster,0,0,true)
    box(0xb3ad64,x,court+.084,z,.775,.052,.61,plaster,0,.027,true)
  }
  // Keep underside timbers flush with the face. The steps and both
  // doors are visible from below without looking through exposed ends.
  const inset=rightWing.lower
  for(let i=0;i<9;i++)darkBeam(start+(i+.5)*length/9,high-.494,(edge+inset)/2,
    .13,.181,inset-edge-.031)
  darkBeam(mid,high-.486,edge+.028,length+.246,.157,.194)
  darkBeam(mid,high-.478,inset-.154,length+.131,.174,.21)
  for(const [x,z,surface] of [[58.991,8.955,low],[66.337,8.42,court],[64.025,-5.047,court]]){
    lamp(x,5.639,z,.841,1,pi/2,.207)
    darkBeam(x,6.45,z,.045,.893,.045)
    glow(x,5.566,z,2.34,0xffa34a,.337)
    pool(x,surface,z,4.884,3.987)
  }
  for(const z of [-3.779]){
    lamp(57.36,5.714,z,.817,0,pi/2)
    darkBeam(57.36,6.537,z,.05,.842,.05)
    pool(57.38,low,z,4.45,4.1)
  }
  // Backdrop and altar at the raised end of B.
  panel(73.7,74.01,-8,9.275,7.75,cornice)
  panel(73.7,74.01,-2.08,6.08,court,7.75)
  panel(73.7,74.01,-8,-5.81,court,7.75)
  for(const z of [-5.8,-2.08,6.08,9.091])column(73.59,z,court,7.86,.43)
  for(const z of [-5.79,9.091])darkBeam(73.52,10.84,z,.28,6.22,.32)
  for(const y of [7.89,13.84]){
    darkBeam(73.52,y,1.65,.44,.33,15.414)
    box(bronze,73.3,y,1.65,.045,.043,15.286,metal)
  }
  face(0,0)
  byobu(tools)
  darkBeam(73.47,5.8,2,.51,4.27,7.64)
  for(const z of [-1.44,-.56,4.56,5.44]){
    box(bark,73.186,5.61,z,.071,3.51,.81)
    for(const y of [4.34,6.96])box(cedar,73.12,y,z,.083,.082,.85)
  }
  solid(72.86,2,1.35,4.5,7.9,court,false)
  for(let i=0;i<4;i++){
    box(i%2?umber:cedar,72.85,court+.076+i*.148,2,1.64-.139*i,.15,4.73-.316*i)
    box(bronze,72.82,court+.14+i*.148,2,1.65-.139*i,.017,4.74-.316*i,metal)
  }
  for(const z of [.68,3.32])column(72.77,z,court+.44,7.68,.33)
  altarScroll(tools)
  const arch=[[-1.69,7.67],[-.97,7.48],[-.08,7.66],[1.17,8.46],[2,8.61],[2.83,8.46],[4.08,7.66],[4.97,7.48],[5.69,7.67]]
  for(const [x,r,h,col,m] of [[73.18,.325,0,bark,timber],[72.61,.35,0,umber,timber],[72.09,.34,0,bark,timber],[71.83,.087,.22,bronze,metal],[71.76,.064,-.19,bronze,metal],[71.81,.202,.027,black,timber]]){
    curve(col,arch.map(([z,y])=>[x,y+h,z]),r,m,32)
  }
  box(0xffe688,72.31,7.27,2,.35,.269,1.59,lampPaper,0,0,false,2,1.8)
  glow(72.07,7.17,2,2.44,0xffb447,.36)
  pool(72.12,court,2,4.5,4.53)
  shade(72.27,court,2,4.83,7.34)
  for(const z of [-3.9,7.85]){
    lamp(76.1,7.464,z,.787,1,0,.209)
    darkBeam(76.1,8.078,z,.043,.446,.043)
    pool(76.1,rear,z,5,6)
  }
  // Free-standing shoji lanterns on stepped plinths. Use emissive paper
  // behind a separate lattice so the frames cast their own shadows.
  for(const z of [pointB.z-pointB.offset,pointB.z+pointB.offset]){
    const x=pointB.lamps
    solid(x,z,1.58,1.58,court+2.7,court,false)
    for(const [y,s,h,col] of [[.09,1.94,.18,umber],[.223,1.75,.13,bark],[.316,1.55,.086,bronze],[2.35,1.66,.17,umber],[2.48,1.81,.115,bark],[2.56,1.69,.048,bronze],[2.63,1.5,.122,bark]]){
      box(col,x,court+y,z,s,h,s,col===bronze?metal:timber)
    }
    box(0xffc06a,x,court+1.3,z,1.323,2.04,1.323,lampPaper,0,0,false,3.7,.62)
    for(const i of [-1,1]){
      for(const j of [-1,1]){
        darkBeam(x+.684*i,court+1.29,z+.684*j,.148,2.15,.148)
        for(const y of [.53,2.17])box(bronze,x+.69*i,court+y,z+.69*j,.155,.122,.155,metal)
      }
      for(const offset of [-.37,0,.37]){
        darkBeam(x+.675*i,court+1.34,z+offset,.052,1.97,.038)
        darkBeam(x+offset,court+1.34,z+.675*i,.038,1.97,.052)
      }
      for(const h of [.6,1.08,1.47,1.79,2.13]){
        darkBeam(x+.677*i,court+h,z,.05,.046,1.37)
        darkBeam(x,court+h,z+.677*i,1.37,.046,.05)
      }
    }
    glow(x-.86,court+1.48,z,3.91,0xffa23c,.45)
    glow(x,court+1.48,z-.9,3.23,0xffbb64,.33)
    shade(x,court,z,4.11,3.92)
    pool(x,court,z,7.82,7.82)
  }
  lit(66.83,6.7,2,0xffc681,35,12.5)
  face(0,0);batch('天守阁 · 御堂')

  // Lantern dojo, separated from the objective by the two return doors.
  const lift=rear-deck
  const dojoLamp=(x,y,...args)=>lamp(x,y+lift,...args)
  shiftPart(tools,solids,lift,()=>{
    floor(79,82.2,-8,12,deck)
    floor(88.4,92,-8,12,deck)
    for(const [a,b] of [[-8,-3.5],[7.5,12]])floor(82.2,88.4,a,b,deck)
    const tileY=3.12
    solid(85.3,2,6.2,11,tileY,0,true)
    for(let i=0;i<7;i++)for(let j=0;j<12;j++){
      box((i+j)%2?0xb99a89:0xc1a698,82.2+6.2*(i+.5)/7,tileY-.17,-3.5+11*(j+.5)/12,.88,.34,.911,plaster)
    }
    stair(83.27,82.2,2,3.36,tileY,deck,3)
    stair(87.33,88.4,2,3.36,tileY,deck,3)
    for(const z of [-3.5,7.5]){
      darkBeam(85.3,deck-.2,z,6.35,.42,.14)
      box(honey,85.3,deck-.02,z,6.27,.061,.16)
      for(let i=0;i<2;i++){
        const y=tileY+.18*(i+1),v=z+(z<0?1:-1)*(.47-i*.305)
        box(cedar,85.3,y-.12,v,2.71,.24,.31)
        solid(85.3,v,2.71,.31,y,tileY,true)
      }
    }
    for(const x of [82.2,88.4])for(const z of [-1.58,5.58]){
      darkBeam(x,deck-.27,z,.17,.54,3.85)
      box(honey,x,deck-.04,z,.23,.09,3.85)
      for(const offset of [-1.72,0,1.72])box(bronze,x,deck+.03,z+offset,.22,.08,.16,metal)
    }
    panel(78.81,79.21,-8,-5.62,0,10.46)
    panel(78.81,79.21,-2.38,6.38,0,10.46)
    panel(78.81,79.21,9.62,17.91,0,10.46)
    for(const z of [-4,8]){
      for(const v of [-1.66,1.66])column(79,z+v,deck,7.029,.29)
      panel(78.81,79.21,z-1.62,z+1.62,7.013,10.46)
      // Both dojo exits are recessed behind a short timber portal. The
      // lobby on the B side stays continuous across the foot of the stair.
      for(const s of [-1,1]){
        const v=z+s*1.596
        panel(78.194,78.84,v-.105,v+.105,deck,7.27,ivory)
        column(78.237,v,deck,7.042,.209)
      }
      darkBeam(78.523,7.094,z,.841,.223,3.464)
      darkBeam(78.157,6.977,z,.227,.194,3.81)
      box(bronze,78.034,7.026,z,.053,.035,3.662,metal)
      pool(80.72,deck,z,4.023,3.383)
    }
    panel(79.2,92.34,-8.38,-8,0,10.46)
    panel(79.2,92.34,12,12.38,0,10.46)
    panel(92,92.36,-8,12,0,10.46)
    panel(78.8,79.15,12,17.5,10.46,cornice)
    for(const z of [-7.82,11.82]){
      for(const x of [79.43,82.34,85.38,88.46,91.66])column(x,z,deck,10.4,.33)
      for(const x of [80.91,83.85,86.88,90.02])frame(x,z,5.39,2.51,2.37,false,0xe6b090)
      for(const y of [4,6.79,7.94,9.62])darkBeam(85.63,y,z,12.74,.19,.26)
      for(let i=0;i<14;i++)dojoLamp(80+.86*i,7.28,z>2?11.37:-7.37,.87,(i*5)%16,pi/2)
      for(const x of [81.68,89.22]){
        const v=z>2?10.97:-6.97
        solid(x,v,2.57,.67,4.28,deck,false)
        box(bark,x,4.2,v,2.57,.16,.67)
        for(const q of [-.98,.98])darkBeam(x+q,3.92,v,.15,.52,.57)
      }
    }
    for(const x of [79.46,91.76]){
      for(const y of [3.88,7.109,8.24,9.6])darkBeam(x,y,2,.32,.22,19.85)
    }
    for(const z of [-6.23,-2.2,2,6.2,10.23]){
      column(91.81,z,deck,10.34)
      if(z<10)frame(91.87,z+1.96,5.37,3.29,2.24,true,0xca8556)
    }
    for(let i=0;i<4;i++){
      const z=2+(i-1.5)*2
      box(i%2?0xb53527:0xa83221,79.36,5.32,z,.16,2.94,1.976)
      box(bronze,79.455,5.29,z+.955,.047,2.95,.041,metal)
    }
    for(const i of [-1,1]){
      sign(i<0?'龍の眼で':'龍の心で',79.48,5.4,2+i*3.48,.76,2.41,pi/2,'#ab3727','#2d1310',true)
      sign(i<0?'我が道を':'我を知る',79.48,5.4,2+i*2.65,.76,2.41,pi/2,'#ab3727','#2d1310',true)
      const z=2+i*7.59
      // Display kimono and sash.
      solid(85.3,z,1.6,1.86,5.97,deck,false)
      for(let j=0;j<3;j++)box(j===1?bronze:umber,85.3,deck+.046+j*.089,z,1.62-j*.18,.09,2-j*.22)
      darkBeam(85.3,4.85,z,.11,2,.11)
      beam(cedar,[85.3,5.82,z-.87],[85.3,5.82,z+.87],.061)
      box(clay,85.33,5.27,z,.18,1.22,.72,plaster)
      for(const j of [-1,1]){
        box(0xb8552e,85.34,5.48,z+j*.55,.193,.76,.44,plaster)
        box(umber,85.434,5.53,z+j*.139,.022,.76,.085,plaster,-j*.41)
      }
      box(black,85.34,5.11,z,.21,.18,.74)
      box(bronze,85.44,5.11,z,.035,.033,.746,metal)
    }
    for(let i=-10;i<=10;i++)dojoLamp(79.85,7.5,2+i*.82,.91,(i+10)%16)
    for(const z of [-4.47,8.47]){
      column(83.75,z,deck,10.29,.34)
      box(cedar,83.75,5.69,z,.45,.18,.46)
    }
    for(let j=0;j<3;j++){
      const y=6.21+1.23*j
      darkBeam(83.75,y-.53,2,.384,.19,13.41)
      box(cedar,83.94,y-.44,2,.068,.047,13.39)
      for(let i=-9;i<=9;i++){
        dojoLamp(83.75,y,2+i*.644,.865,(i*7+66+3*j)%16)
        if(i%4===0)glow(84.13,y,2+i*.644,2.64,0xff9628,.18)
      }
    }
    darkBeam(83.75,9.24,2,.44,.28,13.4)
    for(const z of [-2.18,2,6.18])darkBeam(84.08,7.83,z,.12,4.7,.147)
    lit(85.14,6.82,2,0xffaa53,66,13.4)
    pool(84.67,tileY,2,7,11.23)
    for(const z of [-5.74,9.74])pool(84.19,deck,z,7.43,4.35)
  },'防守重生室 · 灯笼道场')

  // Shadowed coffered ceilings. Both are walkable only on top.
  for(const [x,z,w,d,y] of [[67.4,4.77,23.31,26.32,cornice],[85.65,2,13.4,20.73,10.29+lift]]){
    solid(x,z,w,d,y+.51,y-.23,true)
    box(bark,x,y,z,w,.46,d)
    const n=Math.ceil(w/2.37),m=Math.ceil(d/2.63)
    for(let i=0;i<=n;i++)darkBeam(x-w/2+i*w/n,y-.31,z,.217,.17,d)
    for(let i=0;i<=m;i++)darkBeam(x,y-.3,z-d/2+i*d/m,w,.171,.213)
  }
  // The door into the dojo can be seen straight ahead from each
  // return stair. Keep the lower ceiling over the turning stair only.
  darkBeam(76.33,8.886,.68,5.1,.5,16.97)
  solid(76.33,.68,5.1,16.97,9.136,8.636,false)
  for(const z of [-7.216,-5.631,-2.345,.52,3.48,6.344,9.21]){
    darkBeam(76.39,8.487,z,5.07,.312,.238)
    for(const x of [74.14,78.67])darkBeam(x,6.521,z,.21,3.937,.22)
  }
  for(const x of [74.18,76.393,78.594])
    darkBeam(x,8.344,.68,.202,.167,16.97)
  panel(74.018,78.898,9.061,9.272,7.787,8.751,ivory)
  for(const z of [-.94,1.99,4.88])frame(74.08,z,6.161,2.38,2.42,true,0xc98d58)
  for(const z of [-2.281,2,6.28])column(78.578,z,rear,8.361,.232)
  for(const [z,word] of [[-1.633,'不動心'],[-.731,'守破離'],[4.686,'心技体'],[5.608,'一期一会']]){
    box(0x8b3023,78.678,6.292,z,.119,3.3,.93)
    sign(word,78.605,6.303,z,.852,2.716,-pi/2,'#922c1e','#281815',true)
  }
  for(const z of [-4,8]){
    darkBeam(76.344,8.383,z,4.862,.204,.156)
    for(let i=0;i<4;i++)darkBeam(74.429+i*1.127,8.269,z,.17,.188,3.779)
    darkBeam(73.952,7.725,z,.336,.328,3.832)
    pool(76.565,rear,z,5.583,4.347)
  }
  for(const z of [-.271,4.285]){
    lamp(77.246,7.23,z,.901,1,0,.22)
    darkBeam(77.246,8.15,z,.046,1.015,.046)
    glow(77.246,7.142,z,2.419,0xff9f44,.261)
  }
  panel(78.8,79.14,-8,12,10.46+lift,cornice,ivory)
  for(const z of [-7.22,11.32]){
    darkBeam(63.67,13.26,z,15.68,.55,.61)
    for(let i=0;i<24;i++){
      box(bark,56.33+.643*i,13.71,z,.227,.23,1.53)
      box(bronze,56.33+.643*i,13.71,z+(z>0?-.77:.77),.181,.173,.043,metal)
    }
  }
  for(const x of [56.78,70.46]){
    darkBeam(x,13.28,2,.64,.44,19.78)
    for(const z of [-7.21,11.311])darkBeam(x,13.823,z,.71,1.012,.657)
  }
  cliffPorch(tools,solid,{lamp,pool,floor})
  for(const z of [-2.81,5.8]){
    if(z<0)guard(53.11,z,55.64,z,deck)
    column(53.5,z,deck,9.13,.49)
    column(53.5,z,-9,deck-.38,.53)
    darkBeam(54.08,8.79,z,3.94,.38,.43)
  }
  for(const y of [3.04,.37,-2.7,-5.67])darkBeam(53.51,y,1.5,.44,.393,9)
  darkBeam(53.48,8.92,1.5,.63,.49,9.56)
  for(const z of [-2.81,5.8]){
    lamp(54.71,7.04,z,1,0,0)
    darkBeam(54.71,8.16,z,.046,1.36,.046)
  }
  finish()
  roof(53.51,1.85,2.34,5.69,9.36,2.18,bark,bronze,true)
  face(0,0)
  solid(54.2,1.5,4.1,10.62,10.06,9.08,true)
  darkBeam(53.73,9.31,1.5,4.52,.47,10.19)
  solid(54.4,14.5,3,6,11.85,11.35,true)
  darkBeam(54.35,11.53,14.5,3.5,.42,6.28)
  panel(52.944,56.03,11.427,11.649,10.796,11.57,ivory)
  panel(52.96,53.141,11.54,17.524,10.416,11.566,bark)
  for(const z of [11.66,17.34])column(53.37,z,innerLanding,11.4,.35)
  // Broad hipped roofs with an applied triangular gable and gilded crest.
  function gable(x,y,z,w,h){
    const profile=t=>y+h*(1-.97*Math.abs(t))**2+.28*Math.abs(t)**6
    for(let i=-16;i<=16;i++){
      const Y=profile(i/16),dz=i*w/16
      box(ivory,x+.04,(y+Y)/2,z+dz,.29,Y-y+.11,w/16+.012,plaster)
      box(slate,x+.92,Y+.11,z+dz,2.33,.117,w/16+.04,basic,-Math.sign(i)*Math.atan(h/w*1.25))
      if(!(i%2))box(cedar,x+.23,y-.24,z+dz,1.58,.158,.127)
    }
    for(const [off,r,dy,col] of [[-.25,.19,.17,slate],[-.29,.114,-.075,bark],[-.407,.041,-.074,bronze]]){
      const pts=Array.from({length:33},(_,i)=>[x+off,profile(i/16-1)+dy,z+w*(i/16-1)])
      curve(col,pts,r,basic,36)
    }
    darkBeam(x-.12,y-.056,z,.57,.24,w*2.08)
    beam(iron,[x-.13,y+h*.422,z],[x-.27,y+h*.422,z],h*.21,metal,24)
    for(let i=0;i<6;i++){
      const a=i*pi/3
      beam(bronze,[x-.29,y+h*.422,z],[x-.29,y+h*(.422+.149*Math.sin(a)),z+h*.149*Math.cos(a)],.062,metal,8)
    }
    for(const s of [-1,1])curve(slate,[[x-.24,y+h+.14,z],[x+.16,y+h+.25,z+s*.32],[x+.18,y+h+.54,z+s*.35]],.089,basic)
  }
  gable(51.37,9.37,1.51,4.74,2.43)
  // The upper roofs are viewed from far below. Paint the overlapping
  // tile courses onto shared curved sheets, keeping the hips in relief.
  const tile=document.createElement('canvas')
  tile.width=tile.height=256
  const brush=tile.getContext('2d'),wash=brush.createLinearGradient(0,0,256,0)
  for(const [t,v] of [[0,'#23273a'],[.1,'#444b61'],[.4,'#3d485e'],[.7,'#31364b'],[.81,'#1c2333'],[.89,'#62708e'],[.94,'#596683'],[1,'#2d3246']])wash.addColorStop(t,v)
  brush.fillStyle=wash;brush.fillRect(0,0,256,256)
  brush.fillStyle='#1b1c29';brush.fillRect(0,0,256,17)
  brush.fillStyle='#77859c';brush.fillRect(0,17,256,6)
  const tiles=new T.CanvasTexture(tile)
  tiles.colorSpace=T.SRGBColorSpace;tiles.wrapS=tiles.wrapT=T.RepeatWrapping;tiles.anisotropy=8
  const tileMat=new T.MeshStandardMaterial({map:tiles,vertexColors:true,side:T.DoubleSide,roughness:.72})
  function upperRoof(x,z,A,B,y,rise){
    const depth=Math.min(A,B)*.91
    for(let k=0;k<4;k++){
      face(x,z,k*pi/2)
      const w=k%2?B:A,d=k%2?A:B
      const point=(s,t)=>[s*(w-t*depth),y+rise*t*(.52+.48*t)+.42*s**4*(1-.87*t),d-t*depth]
      const p=[],uv=[],idx=[]
      for(let i=0;i<=16;i++)for(let j=0;j<=6;j++){
        const P=point(i/8-1,j/6),n=p.length/3
        p.push(...P);uv.push(P[0]*2.75,P[2]*2.5)
        if(i&&j)idx.push(n-8,n-7,n,n-8,n,n-1)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
      tools.add(g,0xffffff,tileMat)
      const hip=Array.from({length:7},(_,j)=>point(1,j/6))
      hip.unshift([w+.11,y+.96,d+.11],[w+.12,y+.57,d+.12])
      curve(slate,hip,.17,basic,9)
      for(const [offset,c,r] of [[-.14,bark,.143],[.022,bronze,.047]]){
        const eaves=Array.from({length:17},(_,i)=>{
          const [u,H,v]=point(i/8-1,0)
          return [u,H+offset,v]
        })
        curve(c,eaves,r,timber,16)
      }
      const count=Math.floor(w*4)
      for(let j=1;j<count;j++){
        const [u,H,v]=point(j*2/count-1,0)
        box(bark,u,H-.22,v-.51,.118,.16,1.03,timber,.14)
      }
    }
    face(0,0)
    box(slate,x,y+rise,z,2*(A-depth),.18,2*(B-depth),basic)
  }
  // White castle tiers set back from the lintel.
  const storey=4.12
  for(let i=0;i<4;i++){
    const x=66.77,z=3.12,A=10.29-1.86*i,B=12.03-1.94*i,y=14.69+i*storey
    if(i){
      const a=A-1.12,b=B-1.25
      slab(x,y-storey/2,z,a*2,storey+.2,b*2,ivory)
      solid(x,z,2*a,2*b,y,y-storey,false)
      for(let k=0;k<4;k++){
        face(x,z,k*pi/2)
        const D=k%2?a:b,W=k%2?b:a
        darkBeam(0,y-.31,D,W*2+.16,.2,.26)
        box(0xcaa482,0,y-.565,D,W*2+.26,.128,.28)
        for(let j=-1;j<=1;j++){
          const u=W*j*.58
          box(ink,u,y-1.54,D,2.36,.85,.09)
          for(let l=-5;l<=5;l++)box(0x453738,u+l*.214,y-1.54,D+.063,.063,.88,.075)
          box(slate,u,y-1.98,D,2.52,.094,.22)
        }
      }
    }
    upperRoof(x,z,i?A:12.86,i?B:15.41,y,2.69)
    face(0,0)
    if(i===1||i===3)gable(x-A-.2,y+.04,z,i===1?4.43:3.15,i===1?2.69:2.12)
  }
  upperRoof(85.72,2,7.91,11.31,10.83+lift,2.31)
  face(0,0);batch('花村城 · 天守阁与悬廊')
}
