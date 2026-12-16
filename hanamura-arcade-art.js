import * as T from 'three'
import {stageImage} from './stage.js'

// Four original 256x192 attract-mode scenes. Draw once into a second
// area of each cabinet atlas. The shader cycles the images with no video
// decode, offscreen renderer or per-frame texture uploads.
function preview(ctx,theme){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=192
  const c=canvas.getContext('2d')
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  function disc(color,x,y,r){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function poly(color,...p){
    c.fillStyle=color;c.beginPath()
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.closePath();c.fill()
  }
  const [top,sky,sea]=[['#0f2788','#ffb998','#336dad'],['#661246','#ff992f','#531932'],
    ['#2c88db','#a9fffd','#156dc2'],['#150f42','#de3f96','#16144b']][theme]
  const bg=c.createLinearGradient(0,0,0,116)
  bg.addColorStop(0,top);bg.addColorStop(1,sky)
  rect(bg,0,0,256,192)
  disc('#fffbd2',theme===1?128:180,79,theme===1?43:24)
  for(let k=0;k<4;k++){
    const col=['#74518366','#562e6e80','#222158bf','#231e49'][k]
    for(let x=0;x<256;x+=3){
      const y=114+k*7-Math.abs(23*Math.cos(x*.023+k*3)+8*Math.sin(x*.101+k))
      rect(col,x,Math.round(y),3,86)
    }
  }
  rect(sea,0,123,256,69)
  if(theme===0||theme===3){
    // Illuminated city at the water's edge and a steadily widening road.
    for(let k=0;k<22;k++){
      const x=k*12,y=110-Math.floor(54*Math.abs(Math.sin(1.729*k))**3)
      rect(k%2?'#2a2159':'#161944',x,y,11,123-y)
      rect(k%2?'#ff6eb9':'#6feaff',x,y,9,1)
      for(let j=y+4;j<115;j+=5)for(let v=1;v<9;v+=3)
        if((j+k*v)%4)rect((j+k)%3?'#9ed2ff':'#ffd681',x+v,j,2,2)
    }
    if(theme===3){
      for(let j=0;j<83;j++){
        const x=164-38*Math.sin(j*.028),r=9+j*1.94
        rect('#2b1947',x-r,110+j,2*r,1)
        for(const s of [-1,1]){
          rect(s>0?'#54d7fd':'#e83382',x+s*r,110+j,1+j*.064,1)
          if((j*j*.001+1.3)%1<.439)rect('#9e7bb8',x+s*r*.38,110+j,1+j*.044,1)
        }
      }
      for(const s of [-1,1]){
        c.save();c.translate(126,151);c.scale(s,1)
        poly('#5c1939',0,12,36,12,25,41,11,41)
        poly('#10122c',-1,-25,21,-25,32,-13,39,-11,40,13,-1,13)
        poly('#e2acde',0,-24,20,-24,31,-12,39,-9,39,6,0,6)
        poly('#1b1e51',0,-22,18,-22,24,-13,0,-13)
        rect('#301135',0,-9,37,10);rect('#ff214d',10,-8,26,7)
        rect('#ffeaaf',12,-7,23,3);rect('#3e3d80',0,6,39,2)
        rect('#b0f6ff',0,0,7,6);rect('#ffd66e',21,10,9,2);c.restore()
      }
    }else{
      for(let i=0;i<28;i++)rect(i%3?'#73cbfa':'#ffe681',(i*37)%250,126+i*2,i+5,1)
      for(const s of [-1,1]){
        c.save();c.translate(121,126);c.rotate(-.16);c.scale(s,1)
        poly('#251668',0,-33,9,-5,56,12,48,20,13,11,10,20,0,15)
        poly('#f3faff',0,-36,8,-6,47,10,55,-1,52,14,12,7,0,12)
        poly('#38f6ff',9,4,26,9,10,10,6,45,4,9)
        poly('#4976bd',0,-24,4,-5,0,1);c.restore()
      }
    }
  }else if(theme===1){
    // Two festival dancers meeting at the foot of a torii.
    for(const s of [-1,1]){
      c.save();c.translate(128,0);c.scale(s,1)
      rect('#641527',40,44,8,84);rect('#3e1632',0,64,57,4)
      poly('#28122e',-1,42,45,40,65,36,60,45,45,48,-1,50)
      const color=s>0?'#4ae6fc':'#f36236'
      c.translate(46,133)
      poly('#160e2a',7,-18,-6,12,-21,14,-12,3,-10,-20,3,-45,18,-21,32,12,23,12)
      disc('#251232',3,-47,10)
      poly(color,-9,-40,12,-42,29,-28,19,-19,6,-29,2,-17,-23,-30,-29,-45)
      poly('#ffc372',-17,-45,8,-46,28,-55,16,-45,2,-43)
      disc('#ffffa3',-34,-38,7);disc('#fff3b5',0,-49,2);c.restore()
    }
    for(let j=0;j<5;j++)rect('#a13137',0,153+j*2*j,256,1)
    for(let k=0;k<45;k++)rect('#ffe686',k*47%237,39+k*83%97,2,2)
  }else{
    for(let i=0;i<5;i++){
      const x=i*63
      for(let t=-1;t<=1;t++)disc('#ffffffcc',x+t*12,39+i*17%31,17-t*t*7)
      poly('#0d5871',x-26,145,x-13,99+i*7,x+11,110,x+22,142)
      disc('#63bb62',x-5,104+i*7,13)
    }
    for(let i=0;i<23;i++)rect('#75e6ff',i*53%245,143+i*17%39,9+i%17,2)
    c.translate(88,100);c.rotate(-.151)
    disc('#502e25',0,-19,15);disc('#b97636',-11,-31,6);disc('#ffe6bc',7,-17,10)
    disc('#382822',8,-21,2);rect('#ffb52d',-13,-29,24,6)
    rect('#f26924',-41,-22,12,18)
    poly('#ffbe27',-42,-12,22,-12,33,-4,24,8,4,11,-43,-3)
    poly('#e14a21',-5,-3,16,-2,-12,20,-27,19)
    rect('#fffcda',22,-11,6,18);rect('#183d5a',32,-21,3,39)
  }
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(canvas,0,512,512,384);ctx.restore()
}

function attract(material,clock){
  material.onBeforeCompile=shader=>{
    shader.uniforms.arcadeTime=clock
    shader.vertexShader='uniform float arcadeTime; varying float demo;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 cell=instanceMatrix[3].xyz;
        float cycle=(cell.x+cell.z)*2.78017+cell.y*1.61;
        demo=smoothstep(-.22,.22,cos(arcadeTime*.484+cycle));
      `)
    shader.fragmentShader='varying float demo;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 face=texture2D(map,vMapUv);
      if(vMapUv.y>.622)face=mix(face,texture2D(map,vMapUv-vec2(0.,.5)),demo);
      diffuseColor*=face;
    `)
  }
}

// Read the four edges of the supplied poster in screen space. Each strip
// follows the photographed slope, so the original title and vertical type
// stay inside the frame. The wall, CRT and marquee share this one page.
function characterPoster(source){
  if(!source)return
  const page=document.createElement('canvas')
  page.width=288;page.height=480
  const ctx=page.getContext('2d')
  for(let y=0;y<page.height;y++){
    const v=(y+.5)/page.height
    const left=14.5+v,right=142+15.7*v
    const top=12.9+232.3*v,far=6.6+239.5*v
    const sx=page.width/(right-left),sy=page.height/236
    const shear=(top-far)*sy/(right-left)
    ctx.save()
    ctx.beginPath();ctx.rect(0,y,page.width,1);ctx.clip()
    ctx.setTransform(sx,shear,0,sy,-left*sx,y+.5-top*sy-left*shear)
    ctx.drawImage(source,0,0)
    ctx.restore()
  }
  return page
}

// Keep display crops on separate canvases so lower mips never bleed into
// another game. Slot zero is the supplied portrait, the others use the sheet.
export function arcadePrints(paint,clock){
  const sheet=stageImage('arcade-art')
  const portrait=characterPoster(stageImage('arcade-dva'))
  const draw=(c,i,top,h,y,height)=>{
    if(sheet)c.drawImage(sheet,(i%2)*512+2,(i>>1)*768+top,508,h,0,y,512,height)
  }
  const posters=[],displays=[]
  for(let i=0;i<4;i++){
    const paper=paint(512,768,c=>{
      if(i===0){
        if(portrait)c.drawImage(portrait,0,0,512,768)
        return
      }
      draw(c,i,2,764,0,768)
      const wash=c.createLinearGradient(0,0,0,768)
      wash.addColorStop(0,'#ffdec335');wash.addColorStop(.23,'#fff7ed00')
      wash.addColorStop(1,'#19102962')
      c.fillStyle=wash;c.fillRect(0,0,512,768)
    },false)
    paper.emissiveMap=paper.map
    paper.emissive.setHex(0xfff5fa)
    paper.emissiveIntensity=i===0?1.05:.66
    paper.color.setHex(0x958c97)
    paper.roughness=.51
    paper.map.anisotropy=8
    posters.push(paper)
    const art=paint(512,1024,c=>{
      c.fillStyle='#0d0c21';c.fillRect(0,0,512,1024)
      preview(c,i)
      // Separate, backlit crown and a recessed 4:3 display. The bezels
      // hide a four-texel gutter around the two illuminated surfaces.
      if(i===0){
        // A face crop for the tube and the real footer, centred with room
        // for the illuminated stripes at the ends of the marquee.
        if(portrait){
          c.drawImage(portrait,21,39,262,197,0,0,512,385)
          c.drawImage(portrait,0,396,288,84,66,395,380,110)
        }
      }else{
        draw(c,i,[0,72,34,250][i],390,0,385)
        draw(c,i,[0,185,146,370][i],116,391,117)
      }
      const theme=['#54efff','#ff8135','#ffd547','#fb2e80'][i]
      const frame=(x,y,w,h,color)=>{
        c.fillStyle=color;c.fillRect(x,y,w,h)
      }
      const ring=(x,y,r,color,a=0,b=2*Math.PI,width=3)=>{
        c.strokeStyle=color;c.lineWidth=width;c.beginPath()
        c.arc(x,y,r,a,b);c.stroke()
      }
      for(const offset of [0,512]){
        c.save();c.translate(0,offset)
        if(i===3){
          // Tachometer with a red zone and split-time lights.
          ring(438,315,44,'#080c26cf',0,2*Math.PI,19)
          for(let k=0;k<19;k++){
            const a=2.32+.264*k
            ring(438,315,44,k<14?'#7bffff':'#ff617a',a,a+.168,k%3?7:12)
          }
          c.save();c.translate(438,315);c.rotate(5.92)
          frame(-6,-2,49,4,'#fffadb');c.restore()
          for(let k=0;k<3;k++)frame(22,340-k*10,49+18*k,5,['#ff3160','#fffffc','#56e6ff'][k])
        }else{
          for(let k=0;k<=(i===1?1:0);k++){
            c.save()
            if(k){c.translate(512,0);c.scale(-1,1)}
            c.transform(1,0,-.26,1,0,0)
            frame(36,26,194,18,'#101027df')
            for(let q=0;q<18;q++)frame(39+q*10.4,29,9,11,
              q<(k?10:15)?(k?'#58f7ff':theme):'#482136')
            frame(36,46,122,3,'#fff8eb')
            c.restore()
          }
          for(let k=0;k<4;k++){
            ring(38+k*22,342,8,'#09081b',0,2*Math.PI,7)
            ring(38+k*22,342,8,k===3?'#66729c':theme)
          }
          if(i===0)for(const r of [18,27])ring(389,106,r,'#f1ffffda',.47,5.4,2)
          if(i===2)for(let j=0;j<4;j++)ring(383+j*29,188-33*Math.sin(j*.83),10,'#ffed86',0,2*Math.PI,4)
        }
        const glass=c.createRadialGradient(254,185,89,254,185,316)
        glass.addColorStop(0,'#12112000');glass.addColorStop(.82,'#17113424')
        glass.addColorStop(1,'#09031ecc')
        c.fillStyle=glass;c.fillRect(0,0,512,384)
        for(let line=0;line<384;line+=3)frame(0,line,512,1,'#0b082e49')
        c.beginPath();c.moveTo(0,0);c.lineTo(382,0);c.lineTo(0,144)
        c.fillStyle='#e1f1ff20';c.fill()
        c.restore()
      }
      for(const y of [392,502]){
        frame(0,y,512,5,theme)
        frame(0,y+1,512,2,'#fffffd')
      }
      for(const side of [0,1]){
        c.save();if(side){c.translate(512,0);c.scale(-1,1)}
        c.transform(1,0,-.42,1,i===0?42:189,0)
        for(let k=0;k<3;k++)frame(k*14+2,408,7,78,k?'#ffffffdf':theme)
        c.restore()
      }
    })
    attract(art,clock)
    art.vertexColors=true
    art.map.anisotropy=8
    displays.push(art)
  }
  return {posters,displays}
}

// Key the two rows of actual recorded lettering against the enamel in
// the shader's source texture. No platform fonts are involved.
export function arcadeLettering(paint,name){
  const source=stageImage(name)
  const ink=paint(source?.width||1,source?.height||1,(c,w,h)=>{
    if(!source)return
    c.drawImage(source,0,0)
    const pixels=c.getImageData(0,0,w,h),data=pixels.data
    for(let i=0;i<data.length;i+=4){
      const white=data[i+1]-.41*data[i]
      data[i]=250;data[i+1]=248;data[i+2]=255
      data[i+3]=(white-10)*2.95
    }
    c.putImageData(pixels,0,0)
  },false)
  ink.transparent=true
  ink.depthWrite=false
  ink.emissive.setHex(0x737893)
  ink.map.anisotropy=8
  ink.roughness=.36
  return ink
}
