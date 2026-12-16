import * as T from 'three'
import data from './dome.gz'

// Sky radiance from Greg Zaal and Jarod Guest, Kloppenheim 05 (Pure Sky), CC0.
// https://polyhaven.com/a/kloppenheim_05_puresky
const atmosphere=`
uniform sampler2D skyLut;
const vec3 sunDir=vec3(-.50252,.70352,-.50252);
vec3 daylight(vec3 d) {
  float u=atan(d.z,d.x)*.15915494+.975;
  float h=clamp(d.y,.0,.99999);
  float angle=asin(h)*.63661977;
  // Bring the high-altitude sun down to match the key light.
  float polar=angle+.323*sin(angle*3.14159);
  vec3 sampleColor=texture2D(skyLut,vec2(u,1.-polar)).rgb;
  vec3 c=(exp2(sampleColor*4.39655)-1.)*.25;
  float level=dot(c,vec3(.299,.587,.114));
  c=max(vec3(.01),mix(vec3(level),c,1.32));
  c*=vec3(.79,1.18,1.55);
  float a=max(0.,dot(d,sunDir));
  vec3 ray=vec3(.38,.56,.75)*(1.-h);
  c=mix(c,ray,exp(-h*7.)*.48);
  c+=vec3(1.,.76,.55)*(.29*pow(a,9.)+.65*pow(a,100.)+8.*smoothstep(.99988,.99999,a));
  c=mix(vec3(.69,.96,1.24),c,smoothstep(-.05,.125,h));
  return c;
}`
export async function pacific(scene,time,noise){
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  const skyBytes=new Uint8Array(await new Response(stream).arrayBuffer())
  const rgba=new Uint8Array(4096*1024*4)
  for(let i=0,j=0;i<skyBytes.length;i+=3,j+=4){
    rgba[j]=skyBytes[i];rgba[j+1]=skyBytes[i+1];rgba[j+2]=skyBytes[i+2];rgba[j+3]=255
  }
  const texture=new T.DataTexture(rgba,4096,1024,T.RGBAFormat)
  texture.wrapS=T.RepeatWrapping;texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.needsUpdate=true
  // Reuse the decoded HDR sky on the second map.
  scene.userData.skyLut=texture
  const uniforms={skyLut:{value:texture},time,noiseMap:{value:noise}}
  const sky=new T.Mesh(new T.SphereGeometry(460,64,32),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
    fragmentShader:atmosphere+`
      varying vec3 dir;
      void main(){
        gl_FragColor=vec4(daylight(normalize(dir)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false;sky.renderOrder=4;scene.add(sky)
  const water=new T.Mesh(new T.PlaneGeometry(1220,1220,192,192),new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec3 p;uniform float time;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        p.y+=.12*sin(p.x*.24+time*1.4+p.z*.13)+.22*sin(p.z*.135-time*.78);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 p;
      uniform float time;
      uniform sampler2D noiseMap;
      float field(vec2 q){return texture2D(noiseMap,q/256.).r;}
      float waves(vec2 q){
        vec2 drift=vec2(.18,-.33)*time;
        mat2 r=mat2(.82,.57,-.57,.82);
        float v=field(q*vec2(.46,.77)+drift);
        v+=.55*field(r*q*vec2(.74,1.65)-drift);
        v+=.28*field(q*vec2(1.37,3.51)+drift*1.6);
        v+=.13*field(r*q*vec2(3.,7.)-drift*2.);
        return v;
      }
      void main(){
        vec3 delta=cameraPosition-p;
        vec3 v=normalize(delta);
        float dis=length(delta);
        vec2 q=p.xz;
        float hd=.15+dis*.00064;
        float base=waves(q);
        vec2 dh=(vec2(waves(q+vec2(hd,0.)),waves(q+vec2(0.,hd)))-base)/hd;
        vec3 n=normalize(vec3(-.14*dh.x,1.,-.18*dh.y));
        vec3 r=reflect(-v,n);
        r.y=abs(r.y);
        float foam=smoothstep(1.47,1.66,base+.13*field(q*7.5));
        float depth=smoothstep(15.,170.,length(q)+field(q*.08)*18.+field(q*.032)*52.);
        vec3 under=mix(vec3(.01,.48,.42),vec3(.003,.092,.2),depth);
        under+=vec3(.003,.07,.06)*(base-.7);
        float grazing=pow(1.-clamp(dot(n,v),0.,1.),4.);
        vec3 c=mix(under,daylight(r),.04+.39*grazing);
        float spec=max(0.,dot(r,sunDir));
        c+=vec3(1.,.91,.75)*(pow(spec,250.)*12.+pow(spec,34.)*.38);
        c+=foam*vec3(.48,.71,.92);
        c=mix(c,vec3(.61,.93,1.24),smoothstep(120.,570.,dis));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  water.rotation.x=-Math.PI*.5;water.position.y=-3;scene.add(water)
}
