import * as THREE from 'three';

const PI = Math.PI, TAU = PI * 2;
function seeded() {
  let state = 622381;
  return () => ((state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 4294967296);
}

function canvasMap(n, draw, anisotropy) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  draw(c.getContext('2d'), n);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = anisotropy;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function plates(ctx) {
  const rand = seeded();
  ctx.fillStyle = '#607585';
  ctx.fillRect(0,0,1024,1024);
  for(let i = 0; i < 4; i++){
    ctx.save();
    ctx.translate((i%2)*512, Math.floor(i/2)*512);
    const p = new Path2D('M16 1H496L511 16V496L496 511H16L1 496V16Z');
    const grad = ctx.createLinearGradient(60,0,460,512);
    grad.addColorStop(0, ['#cad3da','#c4cfd6','#cad6dc','#d0d9dd'][i]);
    grad.addColorStop(1, '#bdccd5');
    ctx.fillStyle = grad;
    ctx.fill(p);
    ctx.lineWidth=2;
    ctx.strokeStyle='#8599a7';
    ctx.stroke(p);
    ctx.lineWidth=1.5;
    ctx.strokeStyle='#f1f7fa';
    ctx.stroke(new Path2D('M3 494V17L17 3H495'));
    for(let k=0;k<4;k++) {
      ctx.save();
      ctx.translate(256,256);
      ctx.rotate(k*PI/2);
      ctx.translate(-256,-256);
      ctx.fillStyle='#778f9f';
      ctx.beginPath();ctx.arc(17,17,4,0,TAU);ctx.fill();
      ctx.fillStyle='#d9e2e6';
      ctx.beginPath();ctx.arc(17,17,2,0,TAU);ctx.fill();
      if((k+i)%2===0) {
        ctx.fillStyle='#93a8b4';ctx.fillRect(214,4,84,4);
        ctx.fillStyle='#778c9c';ctx.fillRect(229,4,54,2);
      }
      ctx.restore();
    }
    ctx.fillStyle='#889ba8';
    ctx.fillRect(246,255,20,2);ctx.fillRect(255,246,2,20);
    if(i===2 || i===1){
      ctx.fillStyle='#8094a2';
      ctx.font='bold 8px monospace';
      ctx.fillText('L-'+(i+1)+'4   //   DECK',35,488);
      for(let j=0;j<6;j++) ctx.fillRect(420+j*8,480,4,10);
    }
    ctx.restore();
  }
  // Fine grain is embedded in mip levels, so it cannot flicker at a distance.
  const pixels=ctx.getImageData(0,0,1024,1024);
  for(let i=0; i<pixels.data.length; i+=4) {
    const d = (rand()-.5)*8;
    for(let k=0;k<3;k++) pixels.data[i+k]+=d;
  }
  ctx.putImageData(pixels,0,0);
}

function paint(ctx,n) {
  ctx.translate(n/2,n/2);
  ctx.scale(n/64,n/64);
  const white='#f7fdff', gold='#ff8822', blue='#177f9d', dark='#31485c';
  function rect(x,z,w,d,c){ctx.fillStyle=c;ctx.fillRect(x,z,w,d);}
  function arc(r,start,end,w,c) {
    ctx.strokeStyle=c;ctx.lineWidth=w;
    ctx.beginPath();ctx.arc(0,0,r,start,end);ctx.stroke();
  }
  for(let i=0;i<4;i++){
    rect(-32,-32,64,1.0,dark);
    rect(-31,-31,62,.22,gold);
    rect(-30.5,-30.45,61,.06,white);
    for(let j=-7;j<=7;j++){
      rect(4*j-1,-31.26,2,.06,'#75f5ff');
      rect(4*j-1.7,-31.84,3.4,.32,'#223347');
    }
    rect(-3,-31.92,6,1.16,gold);
    for(let j=-6;j<6;j++) {
      ctx.save();ctx.translate(j*.43,-31.8);ctx.transform(1,0,-.46,1,0,0);
      rect(0,0,.2,.85,dark);ctx.restore();
    }
for(let j=-7;j<8;j++){
      rect(4*j-.09,-30.4,.18,.46,gold);
      rect(4*j-.055,-30.4,.11,.37,dark);
    }
    ctx.rotate(PI/2);
  }
}

function noiseMap() {
  const r=seeded(), values=new Uint8Array(256*256);
  for(let i=0;i<values.length;i++) values[i]=r()*256;
  const tex=new THREE.DataTexture(values,256,256,THREE.RedFormat);
  tex.magFilter=THREE.LinearFilter;
  tex.minFilter=THREE.LinearMipMapLinearFilter;
  tex.generateMipmaps=true;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.needsUpdate=true;
  return tex;
}

import {pacific} from './pacific.js'
import {islands} from './islands.js'

function deck(scene,renderer,noise) {
  const af=Math.min(12,renderer.capabilities.getMaxAnisotropy());
  const platesMap=canvasMap(1024,plates,af),paintMap=canvasMap(4096,paint,af);
  platesMap.wrapS=platesMap.wrapT=THREE.RepeatWrapping;
  const mat=new THREE.ShaderMaterial({
    toneMapped:false,
    uniforms:{paint:{value:paintMap},plate:{value:platesMap},noiseMap:{value:noise}},
    vertexShader:`
      varying vec3 pos;
      varying vec2 coord;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        coord=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying vec3 pos;
      uniform sampler2D paint,plate,noiseMap;
      void main(){
        vec4 lines=texture2D(paint,coord);
        vec3 c=mix(texture2D(plate,coord*8.+.25).rgb,lines.rgb,lines.a);
        vec3 v=normalize(cameraPosition-pos);
        float n=texture2D(noiseMap,coord*.028+.028).r;
        float detail=texture2D(noiseMap,coord*.21).r;
        float stain=texture2D(noiseMap,coord*1.1).r;
        float mottling=texture2D(noiseMap,pos.xz*.17).r;
        float micro=texture2D(noiseMap,pos.xz*.87).r;
        float shade=.64+.18*n+.10*detail+.045*stain+.07*mottling+.08*micro;
        float feather=1.-smoothstep(.095,.32,abs(coord.x-.5)+.07*n);
        c*=mix(vec3(.79,.89,.98),vec3(1.04,1.03,1.),feather)*shade;
        float reflected=pow(max(0.,dot(v,normalize(vec3(.8,.28,1.)))),16.);
        vec2 seam=abs(fract(coord*16.)-.5)*2.;
        float groove=1.-smoothstep(.0005,.006,min(seam.x,seam.y));
        float fade=1.-smoothstep(8.,26.,distance(cameraPosition,pos));
        c*=1.-groove*.32*fade;
        float grazing=pow(1.-clamp(v.y,0.,1.),5.);
        float panel=texture2D(noiseMap,(floor(coord*16.)+.5)/256.).r;
        float check=mod(floor(coord.x*16.)+floor(coord.y*16.),2.);
        c*=vec3(.36,.41,.54)*(.89+.12*panel+.16*check);
        vec2 cell=abs(fract(coord*16.)-.5)*2.;
        float edge=max(cell.x,cell.y);
        c*=1.-.29*smoothstep(.96,.999,edge)*fade;
        c+=vec3(.032,.047,.06)*(smoothstep(.972,.994,edge)-step(.994,edge))*fade;
        c=mix(c,lines.rgb,lines.a*.87);
        c+=vec3(.17,.131,.095)*reflected*(.3+.41*detail+.29*mottling+.31*micro);
        c=mix(c,vec3(.48,.67,.96),grazing*(.16+.08*stain));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),mat);
  floor.rotation.x=-PI/2;
  scene.add(floor);
  const band=(size,y,h,color)=>{
    const block=new THREE.Mesh(new THREE.BoxGeometry(size,h,size),
      new THREE.MeshStandardMaterial({color,roughness:.64}));
    block.position.y=y;scene.add(block);
  };
  band(40,-.265,.51,0x273853);
  band(39.97,-.57,.1,0x61ebff);
  band(39.8,-1.03,.83,0xd4dee4);
  band(39.8,-1.46,.18,0xff7526);
  band(39,-2.6,2.16,0x33455b);
}

export async function arena(scene,renderer) {
  const time={value:0}, noise=noiseMap();
  scene.fog=new THREE.FogExp2(0xc1e2f5,.0031);
  const hemi=new THREE.HemisphereLight(0xe4f3ff,0xb8c5da,1.56);
  const key=new THREE.DirectionalLight(0xfff0d8,2.25);
  key.position.set(-5,7,-5);
  const fill=new THREE.DirectionalLight(0xd8f1ff,1.05);
  fill.position.set(4,2,3);
  scene.add(hemi,key,fill);
  await pacific(scene,time,noise);
  islands(scene);
  deck(scene,renderer,noise);
  return function update(timeSeconds,dtSeconds,camera) {
    time.value=timeSeconds;
  };
}
