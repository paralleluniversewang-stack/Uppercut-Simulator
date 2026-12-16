import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {easedBox} from './hanamura-carving.js'

const pi=Math.PI,half=pi/2
const pearl=0xf1eadb,black=0x16141e,shell=0x332f42,chrome=0xcad4ec
const colors=[0x348ce7,0xe73b49,0x26bd88,0x9c63fa]
const white=0xffffff
const Y=new T.Vector3(0,1,0)

// A single local model per type, even on the upper floors. Materials
// share transforms and only the cabinet trim and cushions vary by row.
function model(){
  const parts=new Map()
  function part(mat,color,g,x,y,z,rx=0,ry=0,rz=0){
    if(rx)g.rotateX(rx)
    if(ry)g.rotateY(ry)
    if(rz)g.rotateZ(rz)
    g.translate(x,y,z)
    const c=new T.Color(color),p=g.attributes.position
    const tint=new T.BufferAttribute(new Float32Array(p.count*3),3)
    for(let i=0;i<p.count;i++)tint.setXYZ(i,c.r,c.g,c.b)
    g.setAttribute('color',tint)
    if(!parts.has(mat))parts.set(mat,[])
    parts.get(mat).push(g.index?g.toNonIndexed():g)
  }
  const box=(m,c,x,y,z,w,h,d,rx,ry,rz)=>part(m,c,easedBox(w,h,d),x,y,z,rx,ry,rz)
  const drum=(m,c,x,y,z,r,h,n=20,rx=0)=>part(m,c,new T.CylinderGeometry(r,r,h,n),x,y,z,rx)
  const ball=(m,c,x,y,z,w,h=w,d=w,n=12)=>part(m,c,new T.SphereGeometry(1,n,8).scale(w,h,d),x,y,z)
  function pin(m,c,a,b,r,n=8){
    const start=new T.Vector3(...a),dir=new T.Vector3(...b).sub(start)
    const length=dir.length(),cyl=new T.CylinderGeometry(r,r,length,n)
    cyl.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,dir.normalize()))
    const mid=start.addScaledVector(dir,length/2)
    part(m,c,cyl,mid.x,mid.y,mid.z)
  }
  function install(group,name,locations){
    for(const [mat,list] of parts){
      const geo=mergeGeometries(list)
      const bank=new T.InstancedMesh(geo,mat,locations.length)
      bank.name=name+' · '+mat.name
      for(const [i,loc] of locations.entries()){
        bank.setMatrixAt(i,loc.pose)
        if(mat.userData.tint)bank.setColorAt(i,new T.Color(loc[mat.userData.tint]))
      }
      bank.castShadow=bank.receiveShadow=!mat.transparent&&!mat.isMeshBasicMaterial
      group.add(bank)
    }
  }
  return {part,box,drum,ball,pin,install}
}

function surfaces(){
  function plastic(name,roughness,metalness=0,tint){
    const m=new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness})
    m.userData.tint=tint
    return m
  }
  const glow=new T.MeshBasicMaterial({name:'指示灯',vertexColors:true})
  const glass=new T.MeshStandardMaterial({name:'夹胶玻璃',vertexColors:true,color:0xc8e9ff,
    metalness:.2,roughness:.18,transparent:true,opacity:.115,depthWrite:false})
  const highlight=new T.MeshBasicMaterial({name:'玻璃反光',vertexColors:true,
    transparent:true,opacity:.115,depthWrite:false,blending:T.AdditiveBlending})
  return {body:plastic('烤漆外壳',.36,.17),nickel:plastic('镀铬件',.21,.52),
    trim:plastic('彩色压边',.265,.16,'stripe'),seat:plastic('凳面',.41,.04,'seat'),
    glow,glass,highlight}
}

// The plinth sits inside the existing row collider. All dimensions
// below are local to the cabinet, with the player on the +Z side.
function videoCabinet(m){
  const unit=model(),{part,box,drum,ball,pin}=unit
  const {body,nickel,trim,seat,glow}=m
  const side=new T.Shape()
  side.moveTo(-.36,.047)
  side.lineTo(.315,.047)
  side.lineTo(.335,.607)
  side.quadraticCurveTo(.344,.693,.636,.775)
  side.quadraticCurveTo(.712,.809,.705,.925)
  side.lineTo(.424,.985)
  side.lineTo(.296,1.713)
  side.lineTo(.479,1.799)
  side.lineTo(.508,1.951)
  side.quadraticCurveTo(.505,2.008,.427,2.01)
  side.lineTo(-.3,2.01)
  side.quadraticCurveTo(-.363,2.005,-.363,1.942)
  side.closePath()
  const cheek=new T.ExtrudeGeometry(side,{depth:.041,bevelEnabled:true,
    bevelSize:.011,bevelThickness:.01,bevelSegments:3,curveSegments:5}).rotateY(-half)
  box(body,black,0,.07,-.015,1.026,.116,.716)
  box(body,shell,0,.444,-.036,.945,.726,.657)
  box(body,black,0,1.404,-.109,.945,1.127,.522)
  // A raised coin return, vent louvres and a bright credit lamp.
  box(body,black,0,.477,.302,.322,.419,.047)
  box(nickel,0x817888,0,.493,.332,.257,.326,.033)
  for(const s of [-1,1]){
    box(body,black,s*.062,.54,.357,.072,.105,.022)
    box(glow,s===1?0xff6924:0x8fffe6,s*.062,.561,.37,.041,.036,.008)
    box(body,black,s*.062,.404,.356,.074,.061,.018)
    box(nickel,chrome,s*.062,.382,.369,.063,.009,.019)
  }
  for(let i=0;i<6;i++)box(body,black,0,.153+i*.014,.297,.538,.007,.014)
  // The face slopes back into the hood. The CRT is a separate convex mesh.
  const tilt=-.169
  box(body,black,0,1.359,.208,.934,.829,.221,tilt)
  box(nickel,0x5f5d75,0,1.366,.329,.882,.693,.028,tilt)
  box(body,black,0,1.366,.344,.859,.673,.03,tilt)
  box(body,black,0,1.866,.177,.975,.268,.563)
  box(trim,white,0,1.9,.451,.975,.233,.055)
  box(body,black,0,1.904,.478,.928,.207,.016)
  for(const s of [-1,1]){
    part(body,0x272437,cheek.clone(),s*.497+.0205,0,0)
    box(trim,white,s*.493,1.365,.363,.041,.758,.062,tilt)
    box(trim,white,s*.491,1.768,.391,.041,.048,.23,-.44)
    box(trim,white,s*.494,.499,.343,.041,.596,.019)
    box(trim,white,s*.496,.941,.559,.05,.026,.34,.193)
    for(let k=0;k<7;k++)box(nickel,0x575369,s*(.214+k*.031),1.753,.45,.012,.06,.025)
    // Rear ventilation grilles are visible from the bridges.
    for(let k=0;k<6;k++)box(body,0x585365,s*.238,1.52+k*.041,-.378,.325,.019,.028)
  }
  box(body,black,0,.85,.471,1.027,.16,.484,.113)
  box(nickel,0x77748e,0,.936,.507,1.042,.046,.428,.113)
  box(trim,white,0,.891,.712,1.016,.034,.031)
  box(body,0x242237,0,.966,.53,.883,.014,.309,.113)
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    const x=.031+i*.116+j*.017,z=.595-j*.112-(i===1?.022:0)
    const y=.965+(.593-z)*.112
    drum(body,black,x,y+.007,z,.056,.028,14,.113)
    drum(nickel,chrome,x,y+.021,z,.048,.012,14,.113)
    drum(j===1&&i===2?trim:body,[0xff3239,0xffbb21,0x61b8ff,pearl,0x50c780,white][i+3*j],
      x,y+.03,z,.041,.021,16,.113)
  }
  drum(body,black,-.243,.972,.522,.099,.022,24,.113)
  drum(nickel,chrome,-.243,.988,.522,.067,.017,24,.113)
  pin(nickel,chrome,[-.243,.995,.522],[-.254,1.127,.534],.019,14)
  ball(body,0xf5333b,-.254,1.143,.534,.064,.064,.064,20)
  // Cushioned stools, four splayed legs and a circular foot rest.
  drum(body,black,0,.417,1.005,.195,.031,28)
  for(let i=0;i<4;i++){
    const a=pi*.25+half*i,x=Math.cos(a),z=Math.sin(a)
    pin(nickel,0x9298ac,[.168*x,.024,1.005+.168*z],[.11*x,.41,1.005+.11*z],.017)
    drum(body,black,.168*x,.024,1.005+.168*z,.024,.046,8)
  }
  part(nickel,chrome,new T.TorusGeometry(.148,.012,6,24),0,.184,1.005,half)
  const cushion=[0,.159,.198,.214,.218,.216,.2,.161,0].map((r,i)=>
    new T.Vector2(r,[.425,.425,.433,.448,.484,.508,.524,.532,.536][i]))
  part(seat,white,new T.LatheGeometry(cushion,28),0,0,1.005)
  part(seat,0xd9c8db,new T.TorusGeometry(.217,.0065,6,30),0,.495,1.005,half)
  return unit
}

function displays(material){
  const kit=model()
  // A slightly bowed tube with rounded corners. The specular streak is
  // part of the illustrated sheet, so it cannot sort behind its own glass.
  const crt=new T.PlaneGeometry(.817,.62,22,16)
  const {position:p,uv}=crt.attributes
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),x=u*2-1,y=v*2-1
    p.setXYZ(i,p.getX(i)*(1-.027*y**8),p.getY(i)*(1-.028*x**8),
      .038*(1-.5*(x*x+y*y)))
    uv.setXY(i,.012+.976*u,1-(4+376*(1-v))/1024)
  }
  kit.part(material,white,crt,0,1.366,.364,-.169)
  const crown=new T.PlaneGeometry(.885,.174)
  const st=crown.attributes.uv
  for(let i=0;i<st.count;i++)st.setY(i,1-(393+(1-st.getY(i))*113)/1024)
  kit.part(material,new T.Color(1.58,1.58,1.58),crown,0,1.904,.49)
  return kit
}

function prizeCabinet(m){
  const kit=model(),{part,drum,box,ball,pin}=kit
  const {body,trim,glow,nickel,glass,highlight}=m
  const red=0xd62d3c
  box(body,black,0,.067,.105,.944,.134,.88)
  box(body,pearl,0,.37,.105,1.047,.566,.932)
  box(body,red,0,.648,.113,1.067,.093,.962)
  box(body,pearl,0,.709,.124,.973,.064,.829)
  box(body,0x4b6d80,0,1.299,-.312,.979,1.138,.079)
  for(let i=0;i<10;i++)for(let j=0;j<4;j++)if((i+j)%2===0)
    box(body,red,(i-4.5)*.102,.156+j*.106,.575,.102,.106,.018)
  box(body,black,0,.321,.594,.545,.285,.035)
  box(nickel,0x77646c,0,.313,.616,.443,.187,.016)
  box(body,black,0,.334,.626,.419,.129,.013)
  box(body,pearl,0,.704,.639,.957,.133,.253,.109)
  box(body,red,0,.684,.769,.932,.049,.031)
  drum(nickel,chrome,-.23,.77,.646,.067,.027)
  drum(nickel,chrome,-.23,.83,.646,.017,.118,10)
  ball(body,red,-.23,.89,.646,.058)
  drum(body,black,.216,.767,.645,.091,.042)
  drum(glow,0xffce37,.216,.79,.645,.074,.038)
  // Glass on three sides with backlit uprights. Keep the glass behind
  // the lip of the frame, separate from the button tray and the chute.
  box(glass,white,0,1.287,.55,.936,1.011,.008)
  for(const s of [-1,1]){
    box(glass,white,.49*s,1.256,.11,.008,1.076,.839)
    for(const z of [-.32,.543]){
      box(nickel,chrome,s*.491,1.253,z,.066,1.18,.072)
      box(glow,z>0?0xffecd1:0x84efff,s*.476,1.253,z+.039,.019,1.144,.017)
    }
    for(let k=0;k<2;k++)box(highlight,white,s*.286+k*.067,1.291,.557,
      k?.012:.063,1.009,.002,0,0,-.19)
    box(glow,0xffe6bd,s*.206,1.788,.231,.337,.041,.044)
  }
  box(body,red,0,1.915,.105,1.069,.236,.981)
  box(body,pearl,0,1.91,.61,1.043,.207,.062)
  box(glow,0xffd394,0,1.913,.65,.944,.158,.028)
  for(let k=-4;k<=4;k++){
    const x=k*.097
    box(body,k%2?red:0xff7842,x,1.917,.669,.055,.101,.013,0,0,pi/4)
    box(glow,0xfffaff,x,1.917,.681,.027,.027,.008,0,0,pi/4)
  }
  // Trolley, hoist and three bent prongs suspended above the toys.
  pin(nickel,chrome,[-.479,1.732,.19],[.479,1.732,.19],.025)
  box(nickel,0x8ca6b9,.094,1.722,.19,.205,.101,.146)
  drum(body,black,.094,1.611,.19,.014,.182,8)
  drum(nickel,chrome,.094,1.509,.19,.077,.089)
  drum(trim,white,.094,1.51,.19,.082,.028)
  for(let i=0;i<3;i++){
    const dx=Math.cos(2*pi*i/3),dz=Math.sin(2*pi*i/3)
    const p=(r,y)=>[.094+r*dx,y,.19+r*dz]
    const arc=[p(.042,1.49),p(.144,1.375),p(.146,1.299),p(.087,1.246)]
    for(let j=0;j<3;j++)pin(nickel,chrome,arc[j],arc[j+1],.012)
  }
  // Small original cat prizes with differently coloured ears and muzzles.
  for(const [x,y,z,hue] of [[-.3,.84,.289,0xff8e87],[.31,.84,.313,0x7bd9e5],
    [-.08,.856,.342,0xffc35e],[.062,.997,-.034,0xff938f],[-.275,.937,-.1,0xabeaba],
    [.304,.958,-.13,0xc7b4ff]]){
    ball(body,hue,x,y-.027,z,.115,.105,.12,9)
    ball(body,hue,x,y+.078,z,.137,.112,.114,12)
    for(const s of [-1,1]){
      part(body,hue,new T.ConeGeometry(.06,.112,7),x+s*.083,y+.177,z,0,0,-s*.24)
      ball(body,black,x+s*.05,y+.083,z+.109,.012,.017,.009,7)
      ball(body,pearl,x+s*.071,y-.016,z+.092,.038,.049,.04,8)
    }
    ball(body,pearl,x,y+.048,z+.105,.043,.031,.015,8)
    ball(body,black,x,y+.055,z+.12,.013,.009,.006,6)
  }
  return kit
}

// One shared contact decal under each cabinet and its feet. It follows
// the instance transform on all three floors and never writes depth.
function footprint(paint,hasSeat){
  const mat=paint(256,384,c=>{
    c.translate(128,128);c.scale(178,178)
    function shade(x,z,w,d,color){
      c.save();c.translate(x,z);c.scale(w,d)
      const g=c.createRadialGradient(0,0,.18,0,0,1)
      g.addColorStop(0,color);g.addColorStop(1,'#04041700')
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    shade(0,.205,.72,.883,'#0a0527c4')
    for(let i=-2;i<=2;i++)shade(i*.205,hasSeat?.252:.41,.343,.362,'#0a0416dc')
    if(hasSeat){
      shade(0,1.026,.452,.34,'#1006238d')
      for(const x of [-.119,.119])for(const z of [.886,1.124])shade(x,z,.072,.057,'#060313ce')
    }else shade(0,.596,.649,.512,'#69bcff58')
  })
  mat.name='底座投影'
  mat.depthWrite=false
  mat.transparent=true
  mat.vertexColors=true
  const kit=model()
  kit.part(mat,white,new T.PlaneGeometry(1.438,2.157),0,.006,.36,-half)
  return kit
}

export function cabinetBank(group,art,paint){
  const machines=[],prizes=[],m=surfaces()
  function put(x,y,z,angle,index,claw){
    const pose=new T.Matrix4().makeRotationY(angle).setPosition(x,y,z)
    const stripe=colors[index],seat=[0x389dec,0xee384b,0x49ce94,0x476bf4][index]
    const list=claw?prizes:machines
    list.push({pose,stripe,seat,index})
  }
  function finish(){
    videoCabinet(m).install(group,'街机厅 · 机台',machines)
    for(const [i,mat] of art.entries()){
      mat.name='弧面屏与灯箱 '+(i+1)
      displays(mat).install(group,'街机厅 · 显示器',machines.filter(t=>t.index===i))
    }
    prizeCabinet(m).install(group,'街机厅 · 抓娃娃机',prizes)
    footprint(paint,true).install(group,'街机厅 · 机台',machines)
    footprint(paint,false).install(group,'街机厅 · 抓娃娃机',prizes)
  }
  return {put,finish}
}
