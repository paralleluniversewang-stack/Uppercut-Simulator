import * as T from 'three'

// Draw the courtyard into a linear HDR buffer. Reconstruct the wall or floor
// tangent plane from depth instead of requesting a second geometry pass.
export function courtyardPass(renderer){
  const size=new T.Vector2()
  const depthTexture=new T.DepthTexture(1,1,T.UnsignedInt248Type,undefined,undefined,undefined,undefined,undefined,undefined,T.DepthStencilFormat)
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture,stencilBuffer:true,samples:2
  })
  // The radii double between levels. Filter the linear HDR scene before
  // tone mapping, keeping the glow around a lantern independent of screen size.
  const levels=[4,8,16].map(()=>new T.WebGLRenderTarget(1,1,{
    type:target.texture.type,depthBuffer:false,stencilBuffer:false
  }))
  const uniforms={
    quality:{value:1},small:{value:levels[0].texture},medium:{value:levels[1].texture},wide:{value:levels[2].texture},
    beauty:{value:target.texture},depths:{value:depthTexture},
    pixel:{value:new T.Vector2()},raySlope:{value:new T.Vector2()},nearFar:{value:new T.Vector2()}
  }
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms,
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D beauty,depths,small,medium,wide;
      uniform int quality;
      uniform vec2 pixel,raySlope,nearFar;
      varying vec2 coord;
      float rangeAt(vec2 uv){
        float d=texture2D(depths,uv).r;
        return nearFar.x/(1.-d*(1.-nearFar.x/nearFar.y));
      }
      vec3 at(vec2 uv){
        return rangeAt(uv)*vec3((uv*2.-1.)*raySlope,-1.);
      }
      vec3 tangent(vec3 p,vec2 stepSize){
        vec3 l=p-at(coord-stepSize),r=at(coord+stepSize)-p;
        return abs(l.z)<abs(r.z)?l:r;
      }
      float shade(vec3 p){
        vec3 N=normalize(cross(tangent(p,vec2(pixel.x,0.)),tangent(p,vec2(0.,pixel.y))));
        float radius=clamp(.29/(-p.z*raySlope.y),pixel.y*4.,.075);
        float angle=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec2 d=vec2(cos(angle),sin(angle));
        float occlusion=0.;
        int taps=quality==2?28:14;
        for(int i=0;i<taps;i++){
          float t=(float(i)+.5)/float(taps);
          d=mat2(-.73737,.67549,-.67549,-.73737)*d;
          vec2 u=coord+d*vec2(pixel.x/pixel.y,1.)*(pixel.y*1.55+radius*t*t);
          vec3 v=at(u)-p;
          float dist=dot(v,v);
          float delta=max(0.,dot(N,v)*inversesqrt(.000015+dist)-.063);
          occlusion+=delta*max(1.-dist*1.91,0.);
        }
        return max(.36,exp(-3.24*occlusion/float(taps)));
      }
      void main(){
        vec3 p=at(coord);
        vec3 color=texture2D(beauty,coord).rgb;
        if(-p.z<nearFar.y*.995){
          // Only depth-free sky pixels are pre-graded. Keep distant
          // architecture on the same exposure as the foreground.
          float fade=1.-smoothstep(42.,62.,-p.z);
          if(fade>0.&&quality>0){
            float ao=mix(1.,shade(p),fade);
            color*=vec3(ao,mix(1.,ao,.94),mix(1.,ao,.84));
          }
          if(quality>0){
            vec3 soft=texture2D(small,coord).rgb*.036+
              texture2D(medium,coord).rgb*.049+texture2D(wide,coord).rgb*.077;
            color+=soft/(1.+.34*soft);
          }
          float light=dot(color,vec3(.24,.68,.08));
          color*=mix(vec3(.914,.994,1.132),vec3(1.04,1.,.951),smoothstep(.1,.94,light));
          color+=vec3(.004,.007,.012)*exp(-light*6.);
          color=mix(vec3(light),color,.991);
          if(quality==2){
            vec2 film=2.*coord-1.;
            color*=1.034-.068*dot(film,film);
          }
          color=toneMapping(max(color,vec3(0.)));
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  }))
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const blur=new T.Mesh(quad.geometry,new T.ShaderMaterial({
    depthWrite:false,depthTest:false,toneMapped:false,
    uniforms:{src:{value:null},stepSize:{value:new T.Vector2()},extract:{value:0}},
    vertexShader:quad.material.vertexShader,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D src;
      uniform vec2 stepSize;
      uniform int extract;
      vec3 tap(vec2 offset){
        vec3 c=texture2D(src,coord+offset*stepSize).rgb;
        if(extract!=0){
          float l=max(c.r,max(c.g,c.b));
          c*=smoothstep(.68,1.68,l)*.88;
        }
        return c;
      }
      void main(){
        vec3 v=tap(vec2(0.))*.2;
        for(int i=0;i<4;i++){
          vec2 d=vec2(i<2?-1.:1.,i%2==0?-1.:1.);
          v+=tap(d*.78)*.136+tap(d*1.7)*.064;
        }
        gl_FragColor=vec4(v,1.);
      }
    `
  }))
  quad.frustumCulled=blur.frustumCulled=false
  const draw=(scene,eye)=>{
    const quality=draw.quality==='film'?2:draw.quality==='fast'?0:1
    uniforms.quality.value=quality
    const samples=Math.min(renderer.capabilities.maxSamples,quality===2?4:quality===1?2:0)
    if(samples!==target.samples){target.dispose();target.samples=samples}
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x,size.y)
    uniforms.pixel.value.set(1/size.x,1/size.y)
    uniforms.nearFar.value.set(eye.near,eye.far)
    uniforms.raySlope.value.set(1/eye.projectionMatrix.elements[0],1/eye.projectionMatrix.elements[5])
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(scene,eye)
    if(quality>0){
      const u=blur.material.uniforms
      let prev=target
      for(const [i,dst] of levels.entries()){
        const divisor=4<<i
        dst.setSize(Math.ceil(size.x/divisor),Math.ceil(size.y/divisor))
        u.extract.value=i===0?1:0
        u.src.value=prev.texture
        const radius=i===0?2.14:1.63
        u.stepSize.value.set(radius/prev.width,radius/prev.height)
        renderer.setRenderTarget(dst)
        renderer.render(blur,camera)
        prev=dst
      }
    }
    renderer.setRenderTarget(null)
    renderer.render(quad,camera)
  }
  return draw
}
