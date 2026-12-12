import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const PI = Math.PI, SEA = -3
const clamp = n => Math.min(1, Math.max(0, n))
const smooth = x => x*x*(3-2*x)

function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296)
}

// A periodic random field also supplies fine splat detail in the terrain shader.
function field(seed) {
  const r = random(seed)
  const data = Uint8Array.from({length:65536}, () => r()*256)
  function noise(x,z) {
    const a=Math.floor(x), b=Math.floor(z)
    const t=smooth(x-a), s=smooth(z-b)
    const i=a&255, j=(a+1)&255, k=(b&255)<<8, l=((b+1)&255)<<8
    return ((1-s)*((1-t)*data[k+i]+t*data[k+j]) + s*((1-t)*data[l+i]+t*data[l+j]))/127.5-1
  }
  const tex=new T.DataTexture(data,256,256,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return {noise,tex}
}

const aerial=`
  // Saturation falls sooner than contrast in the salt mist.
  vec3 atmosphere(vec3 colour, vec3 p){
    float d=length(cameraPosition-p);
    float mist=1.-exp(-.00235*d*exp(-max(0.,p.y)*.015));
    float height=clamp((p.y+3.)/44.,0.,1.);
    float veil=1.-exp(-.0000065*d*d);
    vec3 horizon=mix(vec3(.752,.887,.967),vec3(.575,.771,.925),height);
    vec3 cool=mix(colour,vec3(.315,.595,.782),mist*.92);
    return mix(cool,horizon,veil*.95+.045*mist);
  }`

function terrainMaterial(tex) {
  return new T.ShaderMaterial({
    toneMapped:false,
    uniforms:{field:{value:tex}},
    vertexShader:`
      varying vec3 p,n,lighting;
      attribute vec3 irradiance;
      void main() {
        p=position;
        n=normal;
        lighting=irradiance;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p,n,lighting;
      uniform sampler2D field;
      float f(vec2 q){return texture2D(field,q/256.).r-.5;}
      ${aerial}
      void main() {
        vec3 N=normalize(n);
        vec2 uv=vec2(p.x*.72+p.z*.81,p.y*.86-p.z*.22+p.x*.18);
        float flow=f(uv*.24);
        vec2 cliff=vec2(p.x*.86-p.z*.78,p.y+p.x*.083+p.z*.094+flow*.76);
        float strata=f(cliff*vec2(.29,3.8));
        float channel=f(cliff*vec2(1.9,.21));
        float m=f(uv*2.62);
        float grit=f(uv*6.73);
        float bushes=flow*.79+f(uv*.77)*.64+m*.44+grit*.31;
        float slope=N.y+channel*.24+grit*.17+flow*.29;
        float coverage=smoothstep(.39,.61,slope)*smoothstep(-2.55,-.28,p.y+.8*bushes);
        float beach=1.-smoothstep(-2.72,-1.91,p.y+.46*flow);
        vec3 rock=mix(vec3(.225,.258,.297),vec3(.54,.463,.381),clamp(.64+flow+channel*.79,0.,1.));
        rock*=1.+.45*strata+.38*channel+.34*m+.29*grit;
        vec3 leaf=mix(vec3(.059,.24,.137),vec3(.56,.715,.20),smoothstep(-.39,.68,bushes+.55*(N.y-.67)));
        leaf*=.93+.37*m+.30*grit;
        vec3 coast=mix(vec3(.208,.263,.274),vec3(.938,.824,.654),smoothstep(.63,.9,slope));
        vec3 albedo=mix(mix(rock,leaf,coverage),coast,beach);
        float sun=max(0.,dot(N,normalize(vec3(-.61,.75,-.54)))+.14);
        vec3 ambient=mix(vec3(.32,.49,.72),vec3(.67,.79,.9),.47+.49*N.y)*lighting.x;
        vec3 bounce=vec3(.035,.108,.16)*(1.-.72*N.y)*lighting.x;
        vec3 colour=albedo*(ambient+vec3(.91,.79,.48)*lighting.y*sun)+bounce;
        colour*=.88+.22*lighting.z;
        colour=atmosphere(colour,p);
        gl_FragColor=vec4(pow(max(colour,vec3(.001)),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  })
}

// Bake a small atlas of asymmetric, multilayered crowns and drooping fronds.
// The silhouettes remain detailed even on the closest headland.
function canopyMaterial() {
  const r=random(812)
  const c=document.createElement('canvas')
  c.width=1024;c.height=256
  const ctx=c.getContext('2d')
  const line=(x,y,x2,y2,color,width)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2)
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  for(let i=0;i<4;i++){
    ctx.save();ctx.translate(i*256,0);ctx.beginPath();ctx.rect(1,0,254,256);ctx.clip()
    if(i===3) {
      ctx.beginPath();ctx.moveTo(103,256);ctx.quadraticCurveTo(107,162,145,69)
      ctx.lineWidth=8;ctx.strokeStyle='#614732';ctx.stroke()
      for(let j=0;j<18;j++) {
        const a=(j/18)*PI*2,dx=Math.cos(a)*112,dy=Math.sin(a)*61
        const base=23+26*r()
        const col='hsl('+(83+33*r())+',48%,'+base+'%)'
        for(let k=0;k<60;k++){
          const u=k/60,x=145+u*dx,y=68+u*dy-111*u*(1-u)
          const v=(k%2?1:-1)*Math.sin(PI*u)*(.65+.42*r())
          line(x,y,x+dx*.14+dy*.21*v,y+21+dy*.14+dx*.13*v,col,2.5+r()*2)
        }
      }
    } else {
      line(123,256,128,74,'#5d4734',11)
      for(let j=0;j<37;j++) {
        const a=(j+1)*2.4,s=Math.sqrt(r())
        const x=128+s*Math.cos(a)*(i===1?52:86),y=110+s*Math.sin(a)*(i===2?43:80)
        const w=23+r()*26,lit=(1.4-y/210-x/550)
        const hue=87+r()*31,base=15+lit*19+r()*7
        for(let k=0;k<85;k++) {
          const t=r()*2*PI,d=r()*w,ox=Math.sin(t)*d,oy=Math.cos(t)*d*.8
          ctx.fillStyle='hsl('+hue+',49%,'+(base+5*r()-oy*.27)+'%)'
          ctx.beginPath();ctx.arc(x+ox,y+oy,3+r()*8,0,PI*2);ctx.fill()
        }
      }
    }
    ctx.restore()
  }
  const tex = new T.CanvasTexture(c)
  return new T.ShaderMaterial({
    uniforms:{grove:{value:tex}},toneMapped:false,alphaToCoverage:true,
    vertexShader:`
      varying vec2 texcoord;
      varying vec3 p;
      varying float light;
      attribute vec3 dimensions;
      void main() {
        float width=abs(dimensions.x);
        p=position+vec3(viewMatrix[0].x,0.,viewMatrix[2].x)*width*(uv.x-.5)+vec3(0.,abs(width)*uv.y,0.);
        texcoord=vec2((dimensions.y+.014+.972*(dimensions.x>0.?uv.x:1.-uv.x))*.25,uv.y);
        light=dimensions.z;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D grove;
      varying vec2 texcoord;
      varying vec3 p;
      varying float light;
      ${aerial}
      void main() {
        vec4 leaf=texture2D(grove,texcoord);
        if(leaf.a<.34)discard;
        vec3 sunlit=leaf.rgb*vec3(.88,1.,.78)*light*(.48+.62*texcoord.y)+vec3(.025,.065,.074);
        gl_FragColor=vec4(pow(atmosphere(sunlit,p),vec3(2.2)),smoothstep(.33,.78,leaf.a));
        #include <colorspace_fragment>
      }`
  })
}

function headland(scene,mat,foliage,noise,spec,seed) {
  // Elevation, visibility of the sun, and crevice occlusion are computed
  // once. Each island has its own bounds for camera-frustum culling.
  const [x,z,rx,rz,peak,N,type]=spec
  const n=N+1, length=n*n, dx=2*rx/N,dz=2*rz/N
  const rand=random(seed),a=rand()*80,b=rand()*90
  const pos=new Float32Array(length*3),illum=new Float32Array(length*3)
  const h=new Float32Array(length),index=[]
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const u=i*2/N-1,v=j*2/N-1
    const x0=u*2.74+a,z0=v*2.74+b
    const wx=noise(x0,z0)*.119+noise(x0*3,z0*3)*.039
    const wz=noise(z0,-x0)*.119+noise(z0*3,-x0*3)*.039
    const distance=Math.sqrt((u+wx)**2+(v+wz)**2)
    const radial=distance+.036*noise(6*x0,6*z0)
    const X=x0+wz*1.56,Z=z0+wx*1.56
    let ridges=0,weight=.48,frequency=1.12,limit=1
    for(let f=0;f<6;f++){
      const fractal=1-Math.abs(noise(X*frequency,Z*frequency))
      ridges+=weight*limit*fractal*fractal
      limit=clamp(fractal*1.53)
      weight*=.52
      frequency*=2.13
    }
    let elevation=(1-distance*1.23)*.79+ridges*(.34+distance*.36)
    elevation+=.031*noise(X*7,Z*7)+.012*noise(X*21,Z*21)
    elevation-=.4*smooth(clamp((radial-.57)*3.8))
    if(type==='beacon') {
      elevation=.39+.27*ridges+.29*(1-radial)-.99*smooth(clamp((radial-.41)*2.22))
      const pad=smooth(clamp((Math.hypot(u,v)-.32)*7))
      elevation=.87*(1-pad)+elevation*pad
    }
    const y=SEA+peak*Math.min(elevation,(.99-Math.max(Math.abs(u),Math.abs(v)))*7)
    h[k]=y
    pos[3*k]=x-rx+dx*i;pos[3*k+1]=y;pos[3*k+2]=z-rz+dz*j
    if(i&&j){
      const b=k-n-1
      if(Math.max(y,h[k-1],h[k-n],h[b])>=SEA-.1)index.push(b,k-1,k,b,k,k-n)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const normals=g.attributes.normal.array
  const crowns=[],coords=[],dimensions=[],triangles=[]
  const near = Math.hypot(x,z)<240
  for(let j=1;j<N;j++)for(let i=1;i<N;i++){
    const k=j*n+i,y=h[k]
    if(y<SEA-1)continue
    let curvature=0,sky=0,sun=1
    for(let s=1;s<=16;s*=2) {
      const left=h[k-Math.min(i,s)],right=h[k+Math.min(N-i,s)]
      const north=h[k-n*Math.min(j,s)],south=h[k+n*Math.min(N-j,s)]
      const lap=(left+right+north+south-4*y)/((dx+dz)*s)
      curvature+=Math.max(-.3,Math.min(.3,lap))*.18
      sky+=clamp(lap)*.12
    }
    for(let s=1;s<i&&s<j;s+=1+Math.floor(s*.25)){
      const obstacle=(h[k-s*n-s]-y)/((dx+dz)*s)
      sun=Math.min(sun,clamp(2.1-2.32*obstacle))
    }
    const ny=normals[3*k+1],nx=normals[3*k],nz=normals[3*k+2]
    illum[k*3]=1-sky
    illum[k*3+1]=sun
    illum[k*3+2]=.5-curvature*2
    if(!near || y<SEA+1.2 || ny<.51 || rand()>.26 || type==='beacon'&&Math.hypot(pos[3*k]-x,pos[3*k+2]-z)<7)continue
    const height=1.45+rand()*1.9
    const palm=ny>.71&&y<15&&rand()<.057
    const size=palm?4.6+rand()*3.5:height
    const q=crowns.length/3,id=palm?3:Math.floor(rand()*3)
    const bright=(.79+.63*sun*clamp(.75*ny-.55*nx-.48*nz))*(1-sky)*(.83+rand()*.37)
    const w=size*(rand()<.5?-1:1)
    for(let v=0;v<4;v++){
      crowns.push(pos[3*k],y-(palm?.46:.85),pos[3*k+2])
      dimensions.push(w,id,bright);coords.push(v%2,v>>1)
    }
    triangles.push(q,q+1,q+2,q+2,q+1,q+3)
  }
  g.setAttribute('irradiance',new T.BufferAttribute(illum,3))
  scene.add(new T.Mesh(g,mat))
  if(crowns.length){
    const trees = new T.BufferGeometry()
    trees.setAttribute('position',new T.Float32BufferAttribute(crowns,3))
    trees.setAttribute('dimensions',new T.Float32BufferAttribute(dimensions,3))
    trees.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
    trees.setIndex(triangles)
    scene.add(new T.Mesh(trees,foliage))
  }
}

// Merge the cast-iron balcony, lantern glazing, gallery rails and keeper's
// cottage into one static draw. The lantern room faces the player at spawn.
function lighthouse(scene,x,y,z) {
  const parts=[]
  const ivory=0xfff3d5,red=0xdb3520,iron=0x213246,glass=0x48809b
  function put(g,color,X,Y,Z,rx=0,ry=0,rz=0) {
    g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(X,Y,Z)
    const pixels=new Float32Array(g.attributes.position.count*3),tint=new T.Color(color)
    for(let i=0;i<pixels.length;i+=3)tint.toArray(pixels,i)
    g.setAttribute('color',new T.BufferAttribute(pixels,3))
    parts.push(g)
  }
  const box=(c,x,y,z,w,h,d,a=0)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,0,a)
  const shaft=(c,y,h,r,top=r)=>put(new T.CylinderGeometry(top,r,h,40),c,0,y+h*.5,0)
  const rail=(h,r,bore)=>put(new T.TorusGeometry(r,bore,6,48),iron,0,h,0,PI/2)
  shaft(0x827966,-1.7,2,4)
  shaft(iron,.3,.23,3.64)
  shaft(ivory,.53,.83,3.36,3.23)
  shaft(red,1.36,1.1,3.23,3.13)
  shaft(ivory,2.46,8,3.13,2.36)
  shaft(red,10.46,3.2,2.36,2.10)
  shaft(ivory,13.66,3.29,2.10,1.86)
  shaft(iron,16.95,.37,1.92,2.38)
  shaft(ivory,17.32,.58,2.32,2.94)
  shaft(iron,17.9,.24,3.12)
  shaft(red,18.14,.58,1.95)
  shaft(glass,18.72,2.36,1.83)
  shaft(iron,21.08,.17,2.15)
  shaft(red,21.25,1.58,2.18,.36)
  shaft(iron,22.83,.32,.35)
  shaft(iron,23.15,1.62,.071)
  rail(19.08,3,.056);rail(18.63,3,.035)
  for(let i=0;i<16;i++) {
    const a=i*PI/8,s=Math.sin(a),c=Math.cos(a)
    box(iron,s*3,18.59,c*3,.076,1,.076,a)
    box(iron,s*1.81,19.91,c*1.81,.087,2.44,.1,a)
    if(i%4===0) {
      for(let j=0;j<4;j++) {
        const h=3.8+j*3.6,r=3.14-(h-2.46)*.09
        box(iron,s*r,h,c*r,.66,1.14,.16,a)
        box(ivory,s*r,h-.61,c*r,.87,.11,.34,a)
      }
    }
  }
  box(iron,0,1.61,3.24,1.74,2.29,.18)
  box(red,0,1.58,3.36,1.34,2.10,.1)
  box(iron,0,2.91,3.45,2.1,.19,.93)
  box(iron,5.52,.03,0,5.44,.46,4.4)
  box(ivory,5.52,1.56,0,5.25,2.63,4.13)
  for(const sign of [-1,1])
    put(new T.BoxGeometry(5.83,.25,2.62),red,5.52,3.28,sign*1.13,sign*.42)
  for(let i=0;i<3;i++)box(iron,3.67+1.81*i,1.75,2.1,.85,1.23,.09)
  box(iron,6.74,3.78,.81,.41,1.42,.5)
  const keeper=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.7}))
  keeper.position.set(x,y,z);keeper.rotation.y=-.32
  scene.add(keeper)
}

export function islands(scene) {
  const {noise,tex}=field(70412)
  const ground=terrainMaterial(tex),foliage=canopyMaterial()
  // x, z, width radius, depth radius, height, resolution
  const shapes=[
    [-101,-139,78,69,58,144],[-89,-77,41,32,21,86],
    [128,-112,79,59,43,136],[105,-64,40,34,14,80],
    [45,-96,26,24,12,86,'beacon'],
    [-185,45,88,61,32,108],[-87,128,72,59,49,120],
    [-60,89,35,31,15,78],[96,161,68,59,37,112],[127,85,42,53,19,86],
    [-183,-256,133,90,74,96],[-56,-315,102,70,33,86],
    [214,-234,104,83,68,96],[323,-102,114,90,46,86],
    [-358,-35,97,88,81,96],[-254,219,152,95,56,86],
    [147,341,142,94,71,88],[292,142,96,102,36,74],
    [34,-414,163,83,34,86],[-74,393,129,77,48,86]
  ]
  shapes.slice(10).forEach((spec,i)=>{
    if(i===1||i===8)return
    spec[4]*=.39
    headland(scene,ground,foliage,noise,spec,7328+74937*i)
  })
}
