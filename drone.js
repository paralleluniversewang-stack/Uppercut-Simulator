import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pi=Math.PI, h=pi/2, white=0xeaeefa, red=0xc32c24, dark=0x12182a, steel=0x465775, chrome=0x93a3b4, brass=0xc58a40

// Bake the mechanical details into a handful of vertex-coloured meshes.
function sculpt(){
  const batches={}, parts={}
  let part='body'
  function add(g,c,x,y,z,rx=0,ry=0,rz=0){
    if(g.index)g=g.toNonIndexed()
    g.deleteAttribute('uv')
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
    const a=new Float32Array(g.attributes.position.count*3), col=new T.Color(c)
    for(let i=0;i<a.length;i+=3)col.toArray(a,i)
    g.setAttribute('color',new T.BufferAttribute(a,3))
    ;(batches[part]??=[]).push(g)
  }
  const box=(c,x,y,z,w,l,d,r=.015,...rot)=>add(new RoundedBoxGeometry(w,l,d,1,r),c,x,y,z,...rot)
  const cyl=(c,x,y,z,r,d,axis=0,top=r,n=24)=>add(new T.CylinderGeometry(top,r,d,n),c,x,y,z,axis===2?h:0,0,axis===1?h:0)
  const ring=(c,x,y,z,r,b,axis=1)=>add(new T.TorusGeometry(r,b,10,36),c,x,y,z,axis===0?h:0,axis===1?h:0)
  const ball=(c,x,y,z,w,l,d)=>add(new T.SphereGeometry(1,24,14).scale(w,l,d),c,x,y,z)
  const y=1.17
  const shell=[ [0,-.32],[.366,-.32],[.388,-.307],[.402,-.285],[.411,-.226],
    [.411,.226],[.402,.285],[.388,.307],[.366,.32],[0,.32] ]
  add(new T.LatheGeometry(shell.map(([r,a])=>new T.Vector2(r,a)),48),white,0,y,0,0,0,h)
  cyl(steel,0,y,0,.316,.91,1)
  // Articulated neck and inset service covers.
  cyl(dark,0,1.59,0,.116,.22)
  ball(steel,0,1.61,.03,.13,.112,.12)
  box(dark,0,1.68,0,.36,.115,.28,.05)
  box(dark,0,1.484,.238,.235,.087,.31,.03,-.76)
  box(steel,0,1.486,.26,.175,.066,.27,.02,-.76)
  box(dark,0,.927,.3,.249,.19,.109,.04,.55)
  for(let j=-1;j<=1;j++)box(chrome,j*.083,1.171,.405,.017,.16,.016,.006)
  box(dark,0,1.182,-.398,.38,.21,.08,.026)
  for(let i=-2;i<=2;i++)box(steel,0,1.182+.034*i,-.438,.319,.019,.018,.006)
  for(const s of [-1,1]){
    cyl(dark,s*.329,y,0,.37,.029,1,.37,48)
    for(let i=0;i<24;i++){
      const a=i*pi/12
      box(0xffcf44,.328*s,y+.37*Math.cos(a),.37*Math.sin(a),.029,.005,.035,.001,a,.32*s)
    }
    cyl(dark,s*.36,y,0,.247,.099,1)
    ring(chrome,s*.371,y,0,.238,.017)
    cyl(red,s*.456,y,0,.299,.129,1,.299,40)
    ring(red,s*.465,y,0,.273,.056)
    cyl(dark,s*.526,y,0,.202,.028,1)
    ring(steel,s*.538,y,0,.159,.025)
    ring(chrome,s*.547,y,0,.146,.009)
    ball(steel,s*.547,y,0,.055,.134,.134)
    for(const a of [-1,1]){
      box(red,s*.459,y+.094*a,.271,.131,.107,.136,.023)
      cyl(dark,s*.22,y+.142*a,.386,.014,.014,2)
      cyl(chrome,s*.22,y+.142*a,.396,.007,.008,2)
    }
    // Forward-pointing feelers.
    cyl(steel,s*.463,y,.53,.041,.9,2)
    cyl(dark,s*.463,y,.291,.06,.258,2)
    cyl(chrome,s*.463,y,.425,.049,.023,2)
    cyl(dark,s*.463,y,.895,.049,.12,2)
    cyl(dark,s*.463,y,.993,.075,.151,2)
    ball(dark,s*.463,y,1.065,.075,.075,.048)
    ring(brass,s*.463,y,.952,.074,.008,2)
    cyl(steel,s*.463,y,1.107,.033,.012,2)
    box(white,s*.232,.556,.01,.187,.297,.29,.075,.24)
    cyl(brass,s*.309,.53,.027,.089,.084,1)
    cyl(steel,s*.358,.53,.027,.069,.028,1)
    ring(brass,s*.374,.53,.027,.051,.009)
    cyl(steel,s*.243,.68,.042,.054,.108,1)
  }
  cyl(steel,0,.778,0,.228,.132)
  ring(dark,0,.741,0,.219,.032,0)
  cyl(red,0,.635,0,.28,.18,0,.192,12)
  cyl(red,0,.453,0,.18,.184,0,.28,12)
  cyl(dark,0,.36,0,.15,.076)
  ring(brass,0,.328,0,.129,.012,0)

  part='helmet'
  box(dark,0,0,0,.549,.288,.445,.076)
  for(const s of [-1,1]){
    box(white,0,s*.102,0,.592,.142,.479,.058)
    box(steel,s*.313,.007,.133,.142,.16,.056,.019,0,-s*.48)
    box(dark,s*.34,.006,.108,.085,.139,.046,.012,0,-s*.48)
  }
  box(white,0,0,.19,.526,.323,.157,.045)
  cyl(red,0,.008,.286,.135,.085,2)
  ring(red,0,.008,.326,.116,.018,2)
  cyl(dark,0,.008,.351,.108,.065,2)
  ring(steel,0,.008,.377,.09,.016,2)
  ring(brass,0,.008,.388,.064,.009,2)
  part='optic'
  ball(0xffb10c,0,.008,.385,.064,.064,.024)
  ball(0xffeb70,0,.008,.4,.041,.041,.013)
  ball(0xfff9dd,-.017,.03,.412,.011,.011,.005)
  part='jet'
  cyl(0xffffff,0,-.153,0,.001,.315,0,.115,24)
  const jet=batches.jet[0], tint=jet.attributes.color
  for(let i=0;i<tint.count;i++){
    const hot=jet.attributes.position.getY(i)>-.1
    tint.setXYZ(i,1,hot?1:.17,hot?.68:.005)
  }
  for(const [name,list] of Object.entries(batches))parts[name]=mergeGeometries(list)
  const data=new Uint8Array(64*64*4)
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    let t=Math.max(0,1-Math.hypot(x-31.5,y-31.5)/32)
    data.set([255,255,255,Math.round(255*t*t)],(y*64+x)*4)
  }
  parts.map=new T.DataTexture(data,64,64)
  parts.map.magFilter=T.LinearFilter
  parts.map.needsUpdate=true
  return parts
}

let shared
export function drone(){
  const geo=shared??=sculpt()
  const root=new T.Group(), body=new T.Group()
  root.add(body)
  function section(parent,name,glow=false){
    const m=glow?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):
      new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.28})
    const obj=new T.Mesh(geo[name],m)
    parent.add(obj)
    return obj
  }
  function flare(parent,y,z,w,l){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:geo.map,color:0xff9b22,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
    sprite.scale.set(w,l,1); sprite.position.set(0,y,z)
    parent.add(sprite)
    return sprite
  }
  section(body,'body')
  const head=section(body,'helmet')
  head.position.y=1.875
  section(head,'optic',true)
  flare(head,.008,.42,.39,.39)
  const jet=section(body,'jet',true)
  jet.position.y=.33
  const fire=flare(jet,-.084,0,.72,.8)
  root.userData.animate=t=>{
    body.position.y=.023*Math.sin(t*3.2)
    head.rotation.y=.075*Math.sin(1.44*t)
    head.rotation.x=.031*Math.sin(t*2.22)
    jet.scale.y=.89+.073*Math.sin(36*t)+.049*Math.sin(59*t)
    fire.material.opacity=jet.scale.y
  }
  return root
}
