import * as T from 'three'
import {halfDeck,wall} from './game.js'
import {halfSpanX,halfSpanZ,inside} from './field.js'

// 11.95–12.15 s in the aerial clip. The sight is just behind the short
// edge of the fan. Keep the reticle fixed to the same point used by E.
export function createGuide(scene,g){
  const geometry=new T.PlaneGeometry(10,8.6).translate(0,4.15,0)
  // The bridge and the passage underneath share XZ coordinates. Only draw
  // the fan on the level of this landing, never in open space past a ledge.
  const size=1536,mask=new Uint8Array(size*size)
  const surface=new T.DataTexture(mask,size,size,T.RedFormat)
  surface.magFilter=surface.minFilter=T.LinearFilter
  let lastField,lastLevel
  function markSurface(field,level){
    if(field===lastField&&level===lastLevel)return
    lastField=field
    lastLevel=level
    const half=field.halfSize??halfDeck
    const cell=value=>Math.round(T.MathUtils.clamp(.5+value/(2*half),0,1)*size)
    mask.fill(0)
    if(level<.001){
      for(let i=0;i<size;i++){
        const x=((i+.5)/size-.5)*2*half
        if(Math.abs(x)<=halfDeck)for(let j=cell(field.minZ(x));j<cell(halfDeck);j++)mask[j*size+i]=255
      }
    }else for(const s of field.solids){
      if(Math.abs(s.h-level)>.045)continue
      const w=halfSpanX(s),d=halfSpanZ(s)
      const l=cell(s.x-w),r=cell(s.x+w),end=cell(s.z+d)
      for(let j=cell(s.z-d);j<end;j++){
        if(s.cos===undefined)mask.fill(255,j*size+l,j*size+r)
        else{
          // Test texel centres, not the empty corners of a rotated deck's bounds.
          const z=((j+.5)/size-.5)*2*half
          for(let i=l;i<r;i++){
            const x=((i+.5)/size-.5)*2*half
            if(inside(s,x,z))mask[j*size+i]=255
          }
        }
      }
    }
    surface.needsUpdate=true
  }
  const uniforms={
    clock:{value:0},limit:{value:halfDeck},barrier:{value:false},
    onLevel:{value:null},
    panel:{value:new T.Vector4(wall.x,wall.z,wall.w*.5,wall.d*.5)}
  }
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`
      varying vec2 plane,world;
      void main(){
        plane=position.xy;
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 plane,world;
      uniform float clock,limit;
      uniform bool barrier;
      uniform sampler2D onLevel;
      uniform vec4 panel;
      float roundMax(float a,float b,float r){
        return max(a,b)+.25*r*pow(max(1.-abs(a-b)/r,0.),2.);
      }
      void main(){
        vec2 p=vec2(abs(plane.x),plane.y);
        float base=.64-p.y;
        float side=(p.x-.56+.63*base)*.846;
        float cap=length(p)-8.;
        float d=roundMax(roundMax(side,base,.19),cap,.17);
        float aa=clamp(fwidth(d),.009,.18);
        // Clip to the physical surface, even when the player's view is
        // steep enough to see over the top of the practice wall.
        if(max(abs(world.x),abs(world.y))>limit || d>.4)discard;
        float coverage=texture2D(onLevel,world/(2.*limit)+.5).r;
        if(coverage<.005)discard;
        if(barrier){
          vec2 a=cameraPosition.xz-panel.xy;
          vec2 b=world-panel.xy;
          float edge=sign(a.y)*panel.w;
          float t=(edge-a.y)/(b.y-a.y+1.e-6);
          if(t>0. && t<1. && abs(mix(a.x,b.x,t))<panel.z)discard;
        }
        float nearEdge=1.-smoothstep(.64,.98,p.y);
        float corner=1.-smoothstep(.0,.53,abs(cap)+abs(side));
        // Keep a readable line even when the deck is viewed at a grazing angle.
        float width=max(.036,aa*1.12)+.034*nearEdge+.045*corner;
        float edge=1.-smoothstep(width,width+aa*.9,abs(d));
        float halo=exp(-abs(d)*12.);
        float inner=1.-smoothstep(-aa,aa,d);
        float dash=1.-smoothstep(.012,.012+aa,abs(d+.113));
        float trim=dash*(1.-smoothstep(1.25,2.08,p.y))*.68;
        float tab=max(p.x+.64*(p.y-.71)-.34,abs(p.y-.808)-.147);
        float tip=1.-smoothstep(-.015,.015+aa,tab);
        float pulse=.92+.08*sin(clock*5.);
        float hot=max(tip,max(corner,nearEdge));
        vec3 rim=mix(vec3(.06,.21,1.),vec3(.12,.74,1.48),hot);
        vec3 col=mix(vec3(.022,.087,.73),rim,max(edge,hot));
        float opacity=inner*.155+halo*.34*pulse+edge*.85+trim+tip*.9;
        gl_FragColor=vec4(col,min(.98,opacity)*coverage);
        #include <colorspace_fragment>
      }`
  })
  const fan=new T.Mesh(geometry,material)
  const unmasked=new T.DataTexture(new Uint8Array([255]),1,1,T.RedFormat)
  unmasked.needsUpdate=true
  fan.name='Slam landing preview'
  fan.rotation.order='YXZ'
  fan.rotation.x=-Math.PI/2
  fan.visible=false
  scene.add(fan)

  const panel=new T.Box3(
    new T.Vector3(wall.x-wall.w/2,0,wall.z-wall.d/2),
    new T.Vector3(wall.x+wall.w/2,wall.h,wall.z+wall.d/2)
  )
  const ray=new T.Ray(),intersect=new T.Vector3()
  return function update(time){
    fan.visible=false
    if(!g.canTargetSlam)return
    const dest=g.slamTarget()
    if(!g.onDeck(dest))return
    uniforms.limit.value=g.field?.halfSize??halfDeck
    if(g.barrier){
      ray.origin.copy(g.eye);ray.lookAt(dest)
      if(ray.intersectBox(panel,intersect) && ray.origin.distanceToSquared(intersect)<=ray.origin.distanceToSquared(dest))return
    }
    if(g.field?.minZ)markSurface(g.field,dest.y)
    uniforms.onLevel.value=g.field?.minZ?surface:unmasked
    fan.position.copy(dest).y+=.02
    fan.rotation.y=g.yaw
    uniforms.clock.value=time
    uniforms.barrier.value=g.barrier
    fan.visible=true
  }
}
