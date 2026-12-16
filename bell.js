import * as T from 'three'

const V=T.Vector3, {sin,cos,PI}=Math, tau=2*PI
const up=new V(0,1,0)
const polar=(r,y,a)=>new V(r*sin(a),y,r*cos(a))

// Batch the cast pieces, wood and cord separately so that all the ornaments
// share a single bronze material and a single shadow submission.
function batch(){
  const p=[],n=[],c=[],ix=[],v=new V(),normal=new V(),tint=new T.Color()
  function add(geo,color,center,axis){
    if(axis)geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis))
    if(center)geo.translate(center.x,center.y,center.z)
    const offset=p.length/3
    tint.set(color)
    for(let i=0;i<geo.attributes.position.count;i++){
      v.fromBufferAttribute(geo.attributes.position,i)
      normal.fromBufferAttribute(geo.attributes.normal,i)
      p.push(v.x,v.y,v.z)
      n.push(normal.x,normal.y,normal.z)
      const a=Math.atan2(v.x,v.z), wear=.045*sin(17*v.y+5*a)+.026*sin(183*v.y+13*a)
      const gleam=.28*Math.pow(.5+.5*cos(5*a+.4*sin(v.y*4)),8)
      const light=.96+.24*normal.y+gleam+wear
      c.push(tint.r*light,tint.g*light,tint.b*light)
    }
    for(const i of geo.index.array)ix.push(offset+i)
  }
  function finish(group,mat,name){
    const geo=new T.BufferGeometry()
    geo.setIndex(ix)
    for(const [key,list] of Object.entries({position:p,normal:n,color:c}))
      geo.setAttribute(key,new T.Float32BufferAttribute(list,3))
    const mesh=new T.Mesh(geo,mat)
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  function rod(from,to,r,color,sides=10){
    const axis=to.clone().sub(from)
    add(new T.CylinderGeometry(r,r,axis.length(),sides),color,from.clone().lerp(to,.5),axis.normalize())
  }
  function line(path,r,color,sides=5,steps=path.length*2,end=r){
    const tube=new T.TubeGeometry(new T.CatmullRomCurve3(path),steps,r,sides,false)
    if(r!==end){
      const {position,normal:normals}=tube.attributes
      for(let i=0;i<position.count;i++){
        const d=(end-r)*Math.floor(i/(sides+1))/steps
        v.fromBufferAttribute(position,i).addScaledVector(normal.fromBufferAttribute(normals,i),d)
        position.setXYZ(i,v.x,v.y,v.z)
      }
    }
    add(tube,color)
  }
  function knob(at,r,color,sy=1){
    add(new T.SphereGeometry(r,8,5).scale(1,sy,1),color,at)
  }
  return {add,finish,rod,line,knob}
}

const dark=0x4e382e, bronze=0x946947, relief=0xb88a58, edge=0xd1a775
const radius=y=>.833-.056*(y-.63)-.036*(y-.63)**2
function casting(m){
  const lathe=(list,color)=>m.add(new T.LatheGeometry(list.map(([r,y])=>new T.Vector2(r,y)),80),color)
  // Hollow skirt, flared sound bow and rounded shoulder.
  lathe([[.0,2.27],[.58,2.19],[.716,.55],[.78,.045],[.86,.035],[.884,.05],
    [.886,.079],[.875,.14],[.852,.207],[.843,.259],[.84,.55],[.833,.63],
    ...Array.from({length:12},(_,i)=>[radius(.76+.13*i),.76+.13*i]),
    [.649,2.23],[.631,2.27],[.588,2.31],[.506,2.355],[.39,2.395],[.20,2.415],[0,2.42]],bronze)
  function bead(y,r,w,h,color){
    lathe([[r-.012,y-h],[r+w*.65,y-h*.79],[r+w,y],[r+w*.66,y+h*.75],[r-.012,y+h]],color)
  }
  for(const [y,r,h] of [[.058,.88,.012],[.246,.843,.015],[.27,.844,.01],[.429,.845,.015],
    [.478,.844,.012],[.567,.84,.015],[.625,.837,.016],[1.916,radius(1.916),.012],
    [2.115,radius(2.115),.013],[2.216,.651,.013],[2.278,.62,.012]])
    bead(y,r,.013,h,relief)
  lathe([[.841,.275],[.844,.42]],dark)
  lathe([[.845,.49],[.843,.55]],edge)
  for(const [count,y,r,h,w] of [[36,.347,.847,.05,.011],[48,2.165,.67,.027,.006]]){
    // Interlocked cloud scrolls around the rim.
    const path=[]
    for(let i=0;i<=count*8;i++){
      const a=i*PI/4
      path.push(polar(r,y+h*sin(a),(a+1.52*cos(a))/count))
    }
    m.line(path,w,relief,4,path.length)
  }
  for(let face=0;face<4;face++){
    const a=face*PI/2
    for(const side of [-1,1]){
      const path=Array.from({length:9},(_,i)=>{
        const y=.63+.19*i
        return polar(radius(y),y,a+side*.727)
      })
      m.line(path,.016,relief,6,9)
    }
    for(const y of [1.979,2.066])for(let i=-3;i<=3;i++){
      const r=radius(y),angle=a+i*.183
      m.rod(polar(r-.01,y,angle),polar(r+.026,y,angle),.037,dark,8)
      m.knob(polar(r+.028,y,angle),.03,relief)
    }
    const angle=a+.785
    for(const [d,r,col] of [[.026,.127,dark],[.037,.117,edge],[.047,.101,bronze],[.054,.068,dark],[.063,.048,relief]])
      m.rod(polar(.82,.665,angle),polar(.835+d,.665,angle),r,col,20)
    for(let i=0;i<10;i++)
      m.knob(polar(.884,.665+.081*sin(i*tau/10),angle+.093*cos(i*tau/10)),.017,edge)
    dragon(m,a,1)
    dragon(m,a,-1)
  }
}

// A pair of curled dragons chasing one another. Wrap every stroke onto the
// taper of the body so the relief remains connected when viewed side-on.
function dragon(m,angle,sign){
  const pt=(x,v,d=.028)=>{
    const y=1.27+sign*v
    return polar(radius(y)+d,y,angle+sign*x/radius(y))
  }
  function stroke(coords,width,color=relief,tip=.004){
    m.line(coords.map(q=>pt(...q)),width,color,6,coords.length*3,tip)
  }
  stroke([[.08,.272],[.201,.21],[.337,.07],[.355,-.123],[.248,-.31],[.113,-.393],[-.087,-.444],[-.192,-.528]],.087,dark)
  stroke([[.08,.28,.069],[.23,.207,.061],[.34,.034,.058],[.336,-.142,.05],
    [.233,-.308,.04],[.096,-.389,.04],[-.111,-.454],[-.192,-.528]],.07,relief)
  stroke([[.07,.227,.115],[.231,.13,.111],[.304,-.008,.101],[.275,-.182,.078],[.135,-.31,.068]],.018,edge)
  for(let i=0;i<6;i++){
    const t=i*.22-.49
    stroke([[.323*cos(t),.339*sin(t),.063],[.413*cos(t),.4*sin(t)-.04,.05],
      [.439*cos(t),.393*sin(t)-.118,.018]],.023,bronze)
  }
  m.knob(pt(.042,.333,.082),.102,bronze,.97)
  stroke([[.066,.333,.102],[-.004,.33,.122],[-.077,.355,.091],[-.173,.329,.077]],.059,relief,.033)
  stroke([[.055,.285,.119],[-.008,.244,.098],[-.145,.264,.074]],.028,edge,.015)
  stroke([[.013,.366,.108],[.095,.447,.084],[.067,.492,.072],[-.018,.555]],.033)
  stroke([[.087,.356,.11],[.168,.43,.084],[.195,.527]],.026)
  for(let j=0;j<3;j++){
    const h=.402-j*.046
    stroke([[.109,h,.101],[.224,h-.024,.081],[.294,h-.1,.049],[.401,h-.148]],.03,edge)
  }
  m.knob(pt(-.005,.358,.167),.025,dark)
  m.knob(pt(-.012,.36,.184),.013,edge)
  m.knob(pt(-.169,.338,.096),.022,bronze)
  stroke([[-.121,.344,.095],[-.23,.386,.059],[-.311,.322],[-.338,.174]],.012,edge)
  stroke([[.185,.199,.098],[.124,.095,.087],[.193,.037,.08],[.142,-.046,.061]],.032)
  for(let i=-1;i<=1;i++)stroke([[.146,-.026,.082],[.102+i*.041,-.076,.044]],.015,edge)
}

function suspension(m,rope,wood){
  const arch=[]
  for(let i=0;i<=20;i++)arch.push(new V(.21*cos(i*PI/20),2.4+.398*sin(i*PI/20),0))
  m.line(arch,.054,bronze,10,22)
  for(const sign of [-1,1]){
    const at=(x,y,z)=>new V(sign*x,y,z)
    m.knob(at(.195,2.536,0),.093,bronze,1.24)
    m.line([at(.185,2.56,.038),at(.223,2.548,.105),at(.203,2.453,.129)],.058,relief,7,9,.034)
    m.knob(at(.232,2.577,.088),.026,dark)
    for(let j=-1;j<=1;j++){
      m.line([at(.184,2.561,.01),at(.245,2.64,j*.067),at(.285,2.743,j*.115)],.034,relief,6,8,.004)
    }
  }
  const hemp=0xc69554
  rope.line([new V(0,3.11,.015),new V(0,2.858,.104),new V(0,2.69,0),
    new V(0,2.858,-.104),new V(0,3.11,-.015)],.046,hemp,8,28)
  for(let j=0;j<3;j++){
    const path=[]
    for(let i=0;i<=128;i++)path.push(polar(.046,2.972+2.33*i/128,tau*(i/13+j/3)))
    rope.line(path,.043,j===1?0xaa7846:hemp,6,128)
  }
  for(let i=0;i<5;i++)rope.rod(new V(0,2.93+i*.031,0),new V(0,2.957+i*.031,0),.096,hemp,14)

  // Suspended red lacquered striker with twin lashings at either end.
  const bar=z=>new V(-1.4+.093*z,3.47+.117*z,z)
  const red=0xb92f28, cord=0x907154
  wood.rod(bar(-1.18),bar(1.18),.171,red,26)
  for(const sign of [-1,1]){
    const end=sign*1.18
    wood.rod(bar(end),bar(end+sign*.025),.15,0x982723,24)
    wood.rod(bar(end+sign*.025),bar(end+sign*.03),.122,red,24)
    for(const j of [.766,.964,1.081]){
      m.rod(bar(j*sign),bar((j+.033)*sign),.18,dark,22)
      m.rod(bar((j+.008)*sign),bar((j+.022)*sign),.182,relief,22)
    }
    for(let i=0;i<5;i++)rope.rod(bar(sign*(.8+i*.031)),bar(sign*(.828+i*.031)),.189,cord,20)
    const anchor=bar(sign*.88)
    for(const s of [-1,1]){
      const p=anchor.clone().add(new V(s*.111,.115,0))
      rope.rod(p,new V(-1.4+s*1.38,5.3,sign*1.11),.024,cord)
      rope.line([p,anchor.clone().add(new V(s*.185,-.033,0)),
        anchor.clone().add(new V(s*.115,-.21,0)),anchor.clone().add(new V(s*.11,-.48,.018))],.019,cord)
    }
  }
}

export function bell(group){
  const metal=batch(),rope=batch(),wood=batch()
  casting(metal)
  suspension(metal,rope,wood)
  metal.finish(group,new T.MeshPhongMaterial({
    vertexColors:true,specular:0xeacba6,shininess:42,emissive:0x1c110c
  }),'盘龙铜钟')
  rope.finish(group,new T.MeshLambertMaterial({vertexColors:true}),'钟绳')
  wood.finish(group,new T.MeshPhongMaterial({
    vertexColors:true,specular:0x764239,shininess:22
  }),'朱漆撞木')
}
