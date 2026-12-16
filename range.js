import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {wall} from './game.js'
import {smooth} from './motion.js'
import {createGuide} from './guide.js'
import {meteor} from './meteor.js'

const V=T.Vector3, pi=Math.PI, ink=0x14213b, orange=0xff3c13, white=0xe5edf7
function mesh(parent,geo,color,x,y,z,lit=true){
  const m=new T.Mesh(geo,lit?new T.MeshStandardMaterial({color,roughness:.42,metalness:.2}):new T.MeshBasicMaterial({color,toneMapped:false}))
  m.position.set(x,y,z);parent.add(m);return m
}
function box(parent,color,x,y,z,w,h,d,r=.03,lit=true){
  return mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),color,x,y,z,lit)
}
import {drone} from './drone.js'
function ring(parent,r,thick,color,opacity=1,arc=pi*2){
  const m=mesh(parent,new T.RingGeometry(r-thick,r,96,1,pi/2-arc/2,arc),color,0,.025,0,false)
  m.rotation.x=-pi/2
  Object.assign(m.material,{transparent:true,opacity,side:T.DoubleSide,depthWrite:false})
  return m
}
export function makeRange(scene,g){
  let ana
  function setAna(model){
    const root=new T.Group()
    root.add(model)
    root.visible=false
    scene.add(root)
    const paint=new Map()
    const rim=new T.MeshBasicMaterial({color:0xff3810,side:T.BackSide,toneMapped:false,
      stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,depthWrite:false})
    rim.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',
        'vec3 transformed=position+normal*0.0075;')
    }
    const surfaces=[]
    model.traverse(m=>{if(m.isMesh)surfaces.push(m)})
    for(const m of surfaces){
      m.castShadow=m.receiveShadow=true
      Object.assign(m.material,{stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp})
      if(!paint.has(m.material))paint.set(m.material,m.material.emissive.clone())
      const line=new T.Mesh(m.geometry,rim)
      m.add(line)
      line.renderOrder=2
    }
    const upper=model.getObjectByName('AnaUpper'),head=model.getObjectByName('AnaHead')
    const coat=model.getObjectByName('AnaCoat')
    ana=(time)=>{
      const b=g.bots[0]
      root.visible=g.human&&g.targets&&b?.hp>0
      if(!root.visible)return
      rim.visible=!!g.field
      const breath=Math.sin(time*2.28),flutter=Math.sin(time*1.72)
      root.position.copy(b.p)
      root.rotation.y=Math.atan2(g.p.x-b.p.x,g.p.z-b.p.z)
      upper.position.y=.91+breath*.004
      upper.rotation.x=-b.flash*1.32+breath*.008
      head.position.y=1.42+breath*.005
      head.position.z=upper.rotation.x*.51
      head.rotation.x=upper.rotation.x-.035
      head.rotation.y=flutter*.035
      coat.rotation.x=.019*flutter-Math.min(.21,Math.hypot(b.v.x,b.v.z)*.01)
      for(const [material,base] of paint)
        material.emissive.setRGB(base.r+b.flash*6,base.g+b.flash,base.b+b.flash*.4)
    }
  }
  const bots=g.bots.map(()=>{
    const o=drone()
    const shadow=mesh(scene,new T.CircleGeometry(.69,32),0x001a34,0,.015,0,false)
    shadow.rotation.x=-pi/2;shadow.scale.y=.69
    Object.assign(shadow.material,{transparent:true,opacity:.36,depthWrite:false})
    scene.add(o)
    return {o,shadow}
  })
  const barrier=new T.Group()
  barrier.position.set(wall.x,0,wall.z);scene.add(barrier)
  box(barrier,ink,0,2,0,10,4,.56)
  for(const s of [-1,1]){
    for(let i=-2;i<=2;i++){
      box(barrier,0x415877,i*1.97,2,s*.285,1.92,3.73,.06)
      box(barrier,orange,i*1.97,.53,s*.318,1.91,.15,.02)
    }
    box(barrier,orange,s*4.87,2,0,.23,4,.67)
    const target=mesh(barrier,new T.TorusGeometry(1,.046,6,64),white,0,2,s*.34,false)
    mesh(barrier,new T.TorusGeometry(.52,.04,6,48),white,0,2,s*.34,false)
    mesh(barrier,new T.CircleGeometry(.23,24),orange,0,2,s*.34,false).rotation.y=s>0?0:pi
  }
  const guide=createGuide(scene,g),updateMeteor=meteor(scene,g)
  const sparks=new T.InstancedMesh(new T.BoxGeometry(.037,.037,.3),new T.MeshBasicMaterial({color:0xffd479,toneMapped:false}),220)
  sparks.frustumCulled=false;scene.add(sparks)
  const dot=new T.Object3D(),bits=[],waves=[]
  const arcs=[]
  // Splitting electric trails projected onto the deck. Slam sweeps forward,
  // while the ultimate sends the same shock in all directions.
  function shock(origin,forward){
    const verts=[],fan=!!forward,n=fan?10:28
    const direction=fan?Math.atan2(forward.x,forward.z):0
    for(let i=0;i<n;i++){
      const theta=direction+(fan?1.68:2*pi)*((i+Math.random()*.7)/n-.5)
      const len=fan?4+Math.random()*3:5+Math.random()*3
      let a=new V(0,.039,0)
      for(let j=1;j<=11;j++){
        const t=j/11,u=t*len,q=(Math.random()-.5)*.59
        const b=new V(Math.sin(theta)*u+Math.cos(theta)*q,.039,Math.cos(theta)*u-Math.sin(theta)*q)
        const side=new V(Math.cos(theta),0,-Math.sin(theta)).multiplyScalar(.036*(1.2-t))
        const v0=a.clone().sub(side),v1=a.clone().add(side),v2=b.clone().sub(side),v3=b.clone().add(side)
        verts.push(v0,v1,v2,v2,v1,v3)
        if(j%3===1)verts.push(v2,v3,b.clone().add(new V(Math.sin(theta+.87)*.6,0,Math.cos(theta+.87)*.6)))
        a=b
      }
    }
    const m=new T.Mesh(new T.BufferGeometry().setFromPoints(verts),
      new T.MeshBasicMaterial({color:0x83ebff,blending:T.AdditiveBlending,side:T.DoubleSide,
        transparent:true,depthWrite:false,toneMapped:false}))
    m.position.copy(origin)
    scene.add(m);arcs.push({m,age:0})
  }
  const bolt=new T.InstancedMesh(new T.BoxGeometry(.045,.045,.57),new T.MeshBasicMaterial({color:0xb8fdff,toneMapped:false}),64)
  bolt.frustumCulled=false;scene.add(bolt)
  function blast(pos,r,count,color=0xff9e26){
    for(let i=0;i<count;i++){
      const a=Math.random()*pi*2
      const v=new V(Math.cos(a),Math.random()*1.7,Math.sin(a)).multiplyScalar(3+Math.random()*7)
      bits.push({p:pos.clone(),v,t:.14+Math.random()*.34})
    }
    if(!r)return
    const m=ring(scene,1,.08,color)
    m.position.copy(pos);m.position.y+=.05
    waves.push({m,r,t:0})
  }
  function update(dt,time,impactAge=100){
    for(let i=arcs.length-1;i>=0;i--){
      const a=arcs[i];a.age+=dt
      a.m.scale.setScalar(.18+.82*smooth(0,.19,a.age))
      a.m.material.opacity=1-smooth(.11,.46,a.age)
      if(a.age>.46){
        scene.remove(a.m);a.m.geometry.dispose();a.m.material.dispose();arcs.splice(i,1)
      }
    }
    barrier.visible=g.barrier
    updateMeteor(impactAge)
    guide(time)
    ana?.(time)
    bots.forEach(({o,shadow},i)=>{
      const b=g.bots[i]
      shadow.visible=!!(g.targets&&b?.hp>0)
      o.visible=shadow.visible&&!g.human
      if(shadow.visible){
        const floor=g.floorAt(b.p.x,b.p.z,b.p.y+.01)
        const height=Math.max(0,b.p.y-floor)
        shadow.position.set(b.p.x,floor+.016,b.p.z)
        shadow.scale.set(g.human?.52:1,g.human?.3:.69,1).multiplyScalar(1+height*.05)
        shadow.material.opacity=(g.human?.23:.32)/(1+height)
      }
      if(!o.visible)return
      o.userData.animate(time+i*1.3)
      o.position.copy(b.p);o.rotation.y=Math.atan2(g.p.x-b.p.x,g.p.z-b.p.z)
      o.rotation.x=b.flash*1.5
      o.traverse(m=>{if(m.material?.emissive)m.material.emissive.setRGB(b.flash*7,b.flash*2,b.flash)})
    })
    let j=0
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i];b.t-=dt
      if(b.t<=0){bits.splice(i,1);continue}
      b.v.y-=dt*25;b.p.addScaledVector(b.v,dt)
      if(j>=220||cameraClose(b.p))continue
      dot.position.copy(b.p);dot.lookAt(b.p.clone().add(b.v));dot.scale.setScalar(Math.min(1,b.t*6))
      dot.updateMatrix();sparks.setMatrixAt(j++,dot.matrix)
    }
    sparks.count=j;sparks.instanceMatrix.needsUpdate=true
    j=0
    for(const s of g.shots){
      dot.position.copy(s.p);dot.lookAt(s.p.clone().add(s.v));dot.scale.setScalar(1)
      dot.updateMatrix();bolt.setMatrixAt(j++,dot.matrix)
    }
    bolt.count=j;bolt.instanceMatrix.needsUpdate=true
    for(let i=waves.length-1;i>=0;i--){
      const w=waves[i];w.t+=dt*2
      w.m.scale.setScalar(w.r*(1-(1-w.t)**3));w.m.material.opacity=1-w.t
      if(w.t>=1){scene.remove(w.m);w.m.geometry.dispose();w.m.material.dispose();waves.splice(i,1)}
    }
  }
  function cameraClose(p){
    return !g.aiming&&p.distanceToSquared(g.eye)<.56
  }
  function reset(){
    bits.length=0
    for(const {m} of [...waves,...arcs]){
      scene.remove(m);m.geometry.dispose();m.material.dispose()
    }
    waves.length=arcs.length=0
  }
  return {update,blast,shock,setAna,reset}
}
