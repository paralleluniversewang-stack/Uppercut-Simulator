import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {fallTime} from './motion.js'

const V=T.Vector3, up=new V(0,1,0), ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)

// Cross sections for the tailored jacket, sleeves, trousers and the gauntlet.
function contour(rows,n=24){
  const vertices=[],indices=[]
  for(let i=0;i<rows.length;i++){
    const [y,w,d,z=0]=rows[i]
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n
      vertices.push(w*Math.sin(a),y,d*Math.cos(a)+z)
      if(i){
        const l=n*(i-1)+j,m=n*(i-1)+(j+1)%n
        indices.push(l,m,l+n,m,m+n,l+n)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}
function oval(x,y,z,a,b,c){
  return new T.SphereGeometry(1,18,12).scale(a,b,c).translate(x,y,z)
}
function bevel(x,y,z,w,h,d,r){
  return new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
}
function hoop(y,w,d,t){
  return new T.TorusGeometry(1,t/w,6,24).scale(w,d,w).rotateX(Math.PI/2).translate(0,y,0)
}

export function createGhost(scene,g){
  const root=new T.Group()
  scene.add(root);root.visible=false
  const uniforms={opacity:{value:0},burst:{value:0}}
  const glow=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:true,toneMapped:false,
    vertexShader:`
    varying vec3 n,v;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      n=normalize(normalMatrix*normal);v=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`
    varying vec3 n,v;
    uniform float opacity,burst;
    void main(){
      float edge=pow(1.-max(0.,dot(normalize(n),normalize(v))),1.65);
      float facing=clamp(.44+.29*n.y-.13*n.x,0.,1.);
      vec3 tint=mix(vec3(.028,.119,.47),vec3(.34,.80,1.),facing);
      tint+=vec3(.47,.85,1.)*edge*1.7+vec3(.51,.63,.7)*burst;
      gl_FragColor=vec4(tint,opacity*(.65+.35*max(edge,burst)));
      #include <colorspace_fragment>
    }`
  })
  // A thin inverted shell gives the silhouette a luminous edge over the sky.
  const shell=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.BackSide,depthWrite:false,toneMapped:false,
    blending:T.AdditiveBlending,
    vertexShader:`
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xyz+=normalize(normalMatrix*normal)*.018;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float opacity;
      void main(){gl_FragColor=vec4(.56,.95,1.,.68*opacity);}`
  })
  function part(...pieces){
    const geo=mergeGeometries(pieces.map(p=>{
      const a=p.index?p.toNonIndexed():p
      a.deleteAttribute('uv')
      return a
    }))
    const obj=new T.Mesh(geo,glow),line=new T.Mesh(geo,shell)
    obj.renderOrder=12;line.renderOrder=13
    root.add(obj);obj.add(line)
    return obj
  }
  const torso=part(
    contour([[-.08,.18,.135],[-.064,.224,.158],[.025,.212,.145],[.16,.188,.136],
      [.27,.232,.155],[.425,.303,.188],[.54,.346,.174],[.593,.318,.158],[.659,.14,.123],[.69,.092,.097]]),
    hoop(-.055,.22,.153,.011),hoop(.625,.173,.138,.017),
    bevel(0,.285,.15,.014,.265,.014,.004),
    oval(0,.661,0,.102,.142,.099),
    oval(0,.827,-.026,.108,.151,.126),
    oval(0,.763,-.085,.095,.094,.094),
    ...[-1,1].flatMap(s=>[oval(s*.103,.806,-.013,.019,.039,.027),
      oval(s*.288,.507,0,.121,.135,.145)]))
  const pelvis=part(oval(0,-.039,.017,.211,.155,.159))
  const limbs=[-1,1].map(s=>{
    const heavy=s===1
    const upper=part(contour([[-.075,.025,.032],[0,.108,.119],[.062,.126,.128],[.19,.114,.123],
      [.29,.1,.101],[.345,.083,.086],[.4,.034,.044]]))
    const fore=heavy?part(
      contour([[-.054,.031,.035],[0,.103,.108],[.043,.136,.143],[.17,.16,.149],
        [.262,.141,.138],[.318,.117,.109],[.407,.112,.106],[.45,.096,.076]],16),
      hoop(.06,.141,.146,.012),hoop(.31,.125,.115,.019),hoop(.367,.114,.105,.012),
      bevel(.116,.182,0,.104,.204,.17,.036),oval(.162,.19,0,.023,.066,.066),
      bevel(.004,.464,0,.247,.21,.269,.061),
      bevel(.101,.48,0,.106,.146,.265,.033),
      bevel(-.108,.438,-.083,.105,.125,.124,.044),
      ...Array.from({length:4},(_,i)=>bevel(.005,.57,(i-1.5)*.067,.21,.095,.064,.021))
    ):part(
      contour([[-.064,.018,.018],[0,.087,.088],[.074,.096,.1],[.22,.077,.073],[.306,.061,.065]]),
      hoop(.281,.065,.065,.01),bevel(0,.362,0,.126,.166,.144,.049),
      bevel(.055,.356,-.05,.069,.082,.07,.03),
      ...Array.from({length:4},(_,i)=>oval(.004,.429,(i-1.5)*.034,.056,.039,.02)))
    const thigh=part(contour([[-.119,.039,.055],[-.035,.118,.121],[.074,.133,.142],
      [.25,.119,.128],[.412,.094,.093],[.483,.086,.095],[.531,.051,.054]]))
    const shin=part(contour([[-.061,.048,.043],[0,.092,.094],[.11,.097,.115],
      [.27,.081,.093],[.42,.064,.071],[.48,.079,.081]]),hoop(.454,.075,.078,.007))
    const shoe=part(bevel(0,.04,-.055,.17,.072,.325,.034),
      oval(0,.092,-.071,.079,.069,.148),oval(0,.132,.015,.078,.125,.089))
    return {s,upper,fore,thigh,shin,shoe}
  })
  function align(mesh,a,b,length){
    const dir=b.clone().sub(a)
    mesh.position.copy(a)
    mesh.scale.y=dir.length()/length
    mesh.quaternion.setFromUnitVectors(up,dir.normalize())
  }
  function bend(mesh1,mesh2,a,b,pole,len1,len2){
    const dir=b.clone().sub(a),d=dir.length()
    dir.normalize()
    const along=(d*d+len1*len1-len2*len2)/(2*d)
    const height=Math.sqrt(Math.max(0,len1*len1-along*along))
    const joint=a.clone().addScaledVector(dir,along)
      .addScaledVector(pole.addScaledVector(dir,-pole.dot(dir)).normalize(),height)
    align(mesh1,a,joint,len1);align(mesh2,joint,b,len2)
  }
  const anchor=new V()
  return function update(impactAge){
    const launch=g.state==='lift'
    const a=launch?g.age:g.state==='fall'?g.age-fallTime:impactAge
    root.visible=launch?a>=.045&&a<.41:a>=-.10&&a<.43
    if(!root.visible)return
    if(launch||g.state==='fall')anchor.copy(launch?g.p:g.focus)
    root.position.copy(anchor);root.rotation.y=g.yaw
    uniforms.opacity.value=launch?ease(a,.045,.093)*(1-ease(a,.366,.41)):
      ease(a,-.10,-.044)*(1-ease(a,.267,.43))
    uniforms.burst.value=launch?1-ease(a,.08,.164):1-ease(a,.024,.145)
    const fly=Math.max(0,(a-.235)/.175)
    root.position.y+=launch?fly*fly*6.2:Math.max(0,-a)*39
    const fold=launch?.48+.52*ease(a,.048,.175)-ease(a,.21,.31):
      ease(a,-.079,.032)-.56*ease(a,.14,.426)
    const tuck=launch?ease(a,.125,.274):0
    const hip=new V(0,1.09-.54*fold,.129*fold)
    torso.position.copy(hip);pelvis.position.copy(hip)
    torso.rotation.set(-.03-fold*(launch?.93:1.05),fold*(launch?.12:-.38),fold*(launch?-.08:-.22),'YXZ')
    for(const {s,upper,fore,thigh,shin,shoe} of limbs){
      const shoulder=new V(.305*s,.503,0).applyQuaternion(torso.quaternion).add(hip)
      const raised=launch?1-tuck:0
      const fist=new V(s*(.395+.16*raised),hip.y-.035+.49*raised,-.11-.35*fold)
      if(launch){
        fist.x+=s*.13*raised
        fist.y+=s===1?.22*raised:0
      }else if(s===1){
        fist.set(.53,.168+.47*(1-fold),-.46)
      }else{
        fist.set(-.52,1.06+.24*fold,.094)
      }
      const pole=!launch&&s===1?new V(1,.1,.45):new V(s*.73,-1,.54)
      bend(upper,fore,shoulder,fist,pole,.37,s===1?.49:.365)
      const thighTop=hip.clone().add(new V(s*.116,0,0))
      shoe.position.set(s*(.102+.19*fold),0,s*fold*(launch?.176:-.31))
      shoe.rotation.set(-.53*tuck,-s*.29*fold,0)
      const ankle=shoe.position.clone().add(new V(0,.122,0))
      bend(thigh,shin,thighTop,ankle,new V(s*.5,.05,-1),.48,.49)
    }
  }
}
