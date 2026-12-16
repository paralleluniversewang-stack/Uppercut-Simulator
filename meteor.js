import * as T from 'three'
import {smooth,fallTime} from './motion.js'
import {halfDeck} from './game.js'
import {createGhost} from './ghost.js'

// A single projected reticle and a column in world space, visible from the
// oblique aiming view and the low shot following confirmation.
export function meteor(scene,g){
  const body=createGhost(scene,g)
  const group=new T.Group()
  scene.add(group)
  const u={limit:{value:halfDeck},clock:{value:0},phase:{value:0},flash:{value:0},fade:{value:1},heat:{value:0}}
  function part(geometry,fragmentShader){
    const m=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms:u,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,
      vertexShader:`varying vec2 v;varying vec3 world;varying vec3 n;
        void main(){v=uv;world=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader:`varying vec2 v;varying vec3 world;varying vec3 n;
        uniform float limit,clock,phase,flash,fade,heat;
        void main(){
        ${fragmentShader}
        #include <colorspace_fragment>
        }`
    }))
    group.add(m);return m
  }
  const floor=part(new T.PlaneGeometry(17,17),`
    if(max(abs(world.x),abs(world.z))>limit) discard;
    vec2 p=(v-.5)*17.;
    float d=length(p),a=atan(p.x,p.y);
    float aa=max(.008,fwidth(d));
    float boundary=abs(d-7.94);
    float ring=1.-smoothstep(.034,.034+aa,boundary);
    float dash=step(.44,fract(a*30.5577+d*1.35-clock*.28));
    float ticks=(1.-smoothstep(.065,.065+aa,abs(d-7.81)))*dash;
    float core=1.-smoothstep(1.97,2.+aa,d);
    float circle=1.-smoothstep(.035,.035+aa,abs(d-1.98));
    float halo=exp(-boundary*5.)*.32+exp(-abs(d-2.)*5.)*.55;
    float hot=clamp(circle+ring+ticks,0.,1.);
    vec3 col=mix(vec3(.015,.09,1.),vec3(.1,.54,1.6),hot+circle*.65);
    float alpha=hot*.94+halo+.33*core+.055*step(d,8.);
    gl_FragColor=vec4(col,clamp(alpha,0.,1.)*fade);
  `)
  floor.position.y=.033;floor.rotation.x=-Math.PI/2
  const shaft=part(new T.CylinderGeometry(.59,.59,16,64,1,true),`
    vec3 ray=normalize(cameraPosition-world);
    float edge=pow(1.-abs(dot(n,ray)),3.);
    float b=pow(.5+.5*sin(6.28318*v.x*23.+sin(v.x*31.)+clock*6.),8.);
    float top=mix(1.,.24+.27*phase,phase);
    float height=top+phase*.17*b;
    float alpha=(.25+edge*.84+phase*(.27+b*.20)+flash*.68)*(1.-smoothstep(.02,height,v.y));
    vec3 col=mix(vec3(.018,.19,1.),vec3(.16,.77,1.4),edge+.28*(1.-phase));
    gl_FragColor=vec4(mix(col,vec3(1.),flash),clamp(alpha,0.,1.)*fade);
  `)
  shaft.position.y=8
  shaft.material.side=T.FrontSide
  const bolt=part(new T.PlaneGeometry(2,7),`
    float y=v.y*31.;
    float k=floor(clock*19.);
    float lo=fract(sin(floor(y)*74.1+k)*752.6);
    float hi=fract(sin((floor(y)+1.)*74.1+k)*752.6);
    float d=abs(v.x-.5-.054*sin(y*.67)-.094*(mix(lo,hi,fract(y))-.5));
    float intensity=(1.-smoothstep(.009,.04,d))+.72*exp(-16.*d);
    gl_FragColor=vec4(mix(vec3(.04,.22,1.),vec3(.96,.96,1.),smoothstep(.3,1.,intensity)),min(1.,intensity)*heat);
  `)
  bolt.position.y=4.1
  const burst=part(new T.CylinderGeometry(1.05,.96,1,96,1,true),`
    float a=v.x*6.28318;
    float bands=pow(.5+.5*sin(31.*a+2.4*cos(11.*a)),3.);
    float ht=.13+.86*bands*(.67+.32*cos(a*13.));
    float streak=1.-smoothstep(.0,ht,v.y);
    gl_FragColor=vec4(mix(vec3(1.,.13,.003),vec3(1.,.63,.12),streak),streak*heat);
  `)
  burst.material.side=T.FrontSide
  return impactAge=>{
    body(impactAge)
    const landed=!g.aiming&&impactAge<.5
    group.visible=landed||g.aiming
    if(!group.visible)return
    const lift=g.state==='lift',a=g.age,dt=landed?impactAge:lift?-3:a-fallTime
    group.position.copy(g.focus)
    bolt.rotation.y=g.yaw
    bolt.visible=landed
    u.limit.value=g.field?.halfSize??halfDeck
    u.clock.value=landed?impactAge:a
    u.phase.value=lift?0:smooth(0,.24,a)
    u.flash.value=smooth(-.047,.028,dt)*(1-smooth(.085,.22,dt))
    u.fade.value=lift?smooth(.21,.42,a):1-smooth(.034,.166,dt)
    u.heat.value=smooth(.018,.1,dt)*(1-smooth(.20,.46,dt))
    floor.visible=!landed
    shaft.scale.x=shaft.scale.z=1+.6*u.phase.value-.31*u.flash.value
    const radius=1.45+6.55*smooth(.02,.45,dt)
    burst.visible=landed
    burst.scale.set(radius,4.25,radius)
    burst.position.y=2.125
  }
}
