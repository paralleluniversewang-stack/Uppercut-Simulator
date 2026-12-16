import * as T from 'three'
import {cabinetBank} from './hanamura-kiosks.js'

const pi=Math.PI,half=pi/2,ground=.86,gallery=4.21,upperDeck=7.56,arcadeCap=13.51
const amber=0xffb46a,ink=0x201b30

export function arcade(tools,solid,{lit,edge,wall,walk,flush,place,paint,panel,panelsDone,posters,displays,title}){
  const {group,face,box,slab,beam,metal,basic,glow,add}=tools
  face(0,0)
  const red=0xe52a41,steel=0x595167,core=0x382834
  const trim=(x,y,z,w,h,d,c=red)=>box(c,x,y,z,w,h,d,lit)
  function shell(x,z,w,d,top,bottom=ground,c=core){
    box(c,x,(bottom+top)/2,z,w,top-bottom,d,basic)
    wall(x,z,w,d,top,bottom)
  }
  // Shared world-space tile grid. The pools are tied to the two projectors
  // and the panel positions. No full-scene lights are added for the screens.
  function tileSheet(upstairs){
    const material=paint(1536,1472,(c,w,h)=>{
      const middle=['#c5b4a9','#c7bab1','#bdaba2','#c9beb4','#b77664','#cec3b9','#c9b8ab']
      const upper=['#65678b','#64678a','#524760','#626787','#676b8e','#626382','#575779']
      const lower=['#646682','#7b7795','#757790','#817688','#656381','#7f697d','#675b71']
      let seed=upstairs?916:54
      const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      for(let i=0;i<24;i++)for(let j=0;j<23;j++){
        const aisle=i>=10&&i<14
        const colors=upstairs?upper:aisle?middle:lower
        c.fillStyle=colors[Math.floor(roll()*colors.length)]
        c.fillRect(i*64,j*64,64,64)
        c.fillStyle='#12132669';c.fillRect(i*64,j*64,1,64);c.fillRect(i*64,j*64,64,1)
        c.fillStyle='#fff3f12e';c.fillRect(i*64+1,j*64+1,63,1)
      }
      for(let i=0;i<28000;i++){
        c.fillStyle=i%3?'#17112f10':'#dedaff19'
        c.fillRect(w*roll(),h*roll(),2.3*roll()+.4,.6)
      }
      function pool(x,z,r,color){
        const u=(x+13)*64,v=(z-64)*64
        const g=c.createRadialGradient(u,v,2,u,v,r*64)
        g.addColorStop(0,color);g.addColorStop(1,'#000')
        c.fillStyle=g;c.fillRect(u-r*64,v-r*64,r*128,r*128)
      }
      c.globalCompositeOperation='screen'
      const lights=upstairs?
        [[-6,67,6,'#697bf6'],[-1,68,4,'#836a92'],[-8,72,6,'#4b4ae4'],[-9.6,81,5,'#67465a'],
          [0,84,5,'#7165b1'],[-3,78,5,'#5761b8']]:
        [[-1,65.6,6,'#ffedba'],[-1,70,5,'#f2bb7e'],[-1,83,5,'#6869b5'],
          [-6.15,72,4.4,'#41baff'],[4.68,72,4.5,'#3c9bfa'],[9,68.5,5,'#cc3a33'],
          [-9.5,77,4,'#425fe4'],[-9.7,69,5,'#4041fa'],[8.3,78,6,'#3e48b3']]
      for(const light of lights)pool(...light)
      c.globalCompositeOperation='source-over'
      // The two columns and the wall base soften into the floor.
      for(const x of [-5.25,1.85])for(const z of [66.4,78.23]){
        const g=c.createRadialGradient((x+13)*64,(z-64)*64,21,(x+13)*64,(z-64)*64,74)
        g.addColorStop(0,'#09091eb8');g.addColorStop(1,'#09091e00')
        c.fillStyle=g;c.fillRect((x+11)*64,(z-66)*64,256,256)
      }
    },false)
    material.roughness=upstairs?.51:.35
    material.map.anisotropy=8
    return material
  }
  const floor=tileSheet(false),deck=tileSheet(true)
  function deckSurface(g){
    const {uv,position:p}=g.attributes
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+13)/24,(87-p.getZ(i))/23)
    add(g,0xffffff,deck)
  }
  panel(floor,-1,ground,75.5,24,23,0,-half)
  slab(-1,.378,75.5,24,.935,23,0x241e37)
  walk(-1,75.5,24,23,ground)
  shell(-1,87,24,.32,arcadeCap)
  shell(11,75.5,.36,23,arcadeCap)
  // The west exit is in the side wall, in addition to the three front bays.
  shell(-13,65.1,.36,2.2,arcadeCap)
  shell(-13,78.3,.36,17.4,arcadeCap)
  shell(-13,67.9,.36,3.4,arcadeCap,3.6)
  for(const z of [66.2,69.6]){
    edge(steel,-13,2.23,z,.68,2.82,.22)
    trim(-13,2.23,z,.72,2.68,.067,amber)
  }
  edge(steel,-13,3.61,67.9,.72,.22,3.67)
  function exitMarker(x,y,z,a){
    face(x,z,a)
    edge(0x121f2a,0,y,0,1.061,.288,.131)
    for(const u of [-.221,0,.221])for(const s of [-1,1])
      box(0x8ae7cb,u+s*.052,y,.069,.137,.042,.015,lit,0,.723*s)
    face(0,0)
  }
  exitMarker(-12.583,3.687,67.9,half)
  for(const [a,b] of [[-13,-10.95],[-7.75,-3.7],[1.7,5.75],[8.95,11]])shell((a+b)/2,64,b-a,.5,arcadeCap)
  for(const [x,w] of [[-9.35,3.2],[-1,5.4],[7.35,3.2]]){
    shell(x,64,w,.5,arcadeCap,3.94)
    for(const s of [-1,1]){
      edge(steel,x+s*w*.5,2.37,64,.25,3.07,.73)
      trim(x+s*(w/2-.095),2.33,64,.042,2.74,.75,amber)
    }
    trim(x,3.9,64,w,.078,.72,amber)
  }
  box(core,-1,arcadeCap-.22,75.5,24.4,.44,23.25,basic)
  walk(-1,75.5,24.36,23.25,arcadeCap,arcadeCap-.44)

  function diffuser(tint,dark){
    return paint(256,256,(c,w,h)=>{
      c.fillStyle=dark;c.fillRect(0,0,w,h)
      const g=c.createRadialGradient(128,139,8,128,138,220)
      g.addColorStop(0,tint);g.addColorStop(.47,tint+'dc');g.addColorStop(1,dark)
      c.fillStyle=g;c.fillRect(0,0,w,h)
      c.strokeStyle='#18071144';c.lineWidth=5;c.strokeRect(0,0,w,h)
    })
  }
  const redGlass=diffuser('#f94a43','#8f1e29')
  const dimGlass=diffuser('#942633','#350f1a')
  const shadeGlass=diffuser('#491823','#180f18')
  function wallPrint(mat,x,y,z,w,a=0){
    const h=w*1.5
    if(mat===posters[0])w=h*.6 // Portrait format, keep the same mounting height.
    face(x,z,a)
    edge(0x282234,0,y,0,w+.124,h+.124,.077)
    panel(mat,x+.046*Math.sin(a),y,z+.046*Math.cos(a),w,h,a)
    edge(0x443445,0,y+h*.5+.09,.077,w+.16,.11,.233)
    trim(0,y+h*.5+.026,.139,w-.027,.026,.081,0xffe4d5)
    face(0,0)
  }
  // Large inset diffusers on the right grow darker towards the ceiling.
  // Keep their bottom edges above the glass cases along the wall.
  for(const s of [-1,1]){
    const x=-1+11.72*s
    for(let j=0;j<9;j++)for(let k=0;k<4;k++){
      if(s<0&&k===0&&j<=2)continue
      const z=65.52+j*2.49,y=2.38+k*3.08
      box((j+k)%3?0x532330:0x672331,x,y,z,.13,3.058,2.468,basic,0,0,false,1.3,.57)
    }
    for(const y of [3.73,7.108,12.73]){
      box(steel,x-s*.1,y,75.5,.145,.103,22.7,metal)
    }
  }
  for(let j=0;j<5;j++){
    const z=66.583+j*4.469
    for(let k=0;k<3;k++){
      const y=4.638+k*2.983
      edge(0x251723,10.493,y,z,.194,3.009,4.485)
      panel([redGlass,dimGlass,shadeGlass][k],10.386,y,z,4.37,2.872,-half)
    }
  }
  for(const z of [65.43,75.71,85.65]){
    edge(0x565063,10.222,6.985,z,.386,12.18,.447)
    for(const y of [3.082,6.123,9.175,12.12])edge(steel,10.215,y,z,.431,.081,.488)
  }
  wallPrint(posters[1],-12.59,5.696,66.368,1.766,half)
  wallPrint(posters[3],-12.59,5.698,68.482,1.77,half)
  wallPrint(posters[2],-12.59,9.589,71.771,2.623,half)
  wallPrint(posters[0],-12.59,9.615,78.569,2.354,half)
  wallPrint(posters[3],-12.59,9.6,84.292,2.474,half)
  for(const y of [6.836,11.66])for(const z of (y>10?[66.3,74.66,81.022]:[74.66,81.022])){
    edge(ink,-12.36,y,z,.41,.167,2.858)
    trim(-12.277,y-.096,z,.091,.039,2.73,0xe5eaff)
  }
  for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){
    const x=-1+i*4.52,z=67+j*5.31
    box(0x4b2a35,x,12.894,z,4.483,.31,5.27,basic)
    if((i+j)%3===0){
      edge(ink,x,12.614,z,2.855,.25,1.63)
      panel(j%2?dimGlass:redGlass,x,12.477,z,2.711,1.55,0,half)
    }else if(i===0)trim(x,12.674,z,2.71,.069,.115,0xffe9e2)
  }

  // Only half of each upper floor is decked. Two opposing rounded balconies
  // share a slim west passage, leaving the full height of the east hall open.
  const endX=3.53,r=2.18,cx=endX-r,west=-6.58,north=70.13,south=77
  const topX=-3.2,stairZ=81.8,flight=17,step=.314,startX=topX-step*flight
  const under=.44
  function loft(x0,x1,z0,z1,y){
    const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
    walk(x,z,w,d,y,y-under)
    box(core,x,y-.24,z,w,.4,d,basic)
    deckSurface(new T.BoxGeometry(w,.05,d).translate(x,y-.025,z))
  }
  const fascia=new T.MeshStandardMaterial({vertexColors:true,roughness:.313,metalness:.4})
  const rails=[[-.451,.065,0x968c97],[.019,.067,0x988d9a],
    [.532,.023,0x584a58],[.66,.017,0x786879],[.919,.043,0xa23532]]
  function rail(a,b,y,arcIndex=-1){
    const [x,z]=a,[X,Z]=b,L=Math.hypot(X-x,Z-z)
    const mid=[(x+X)/2,(z+Z)/2],angle=Math.atan2(z-Z,X-x)
    solid(...mid,L,.103,y+.925,y,false,angle)
    face(...mid,angle)
    if(arcIndex<0){
      box(0x665660,0,y-.212,0,L+.015,.495,.121,fascia,0,0,false,1.24,.49)
      for(const [dy,radius,col] of rails)
        beam(col,[-L/2-.008,y+dy,0],[L/2+.008,y+dy,0],radius,fascia,12)
    }
    if(arcIndex<0||arcIndex%4===0)for(let i=0,n=Math.ceil(L/1.81);i<n;i++){
      const u=-L/2+L*i/n
      edge(0x514656,u,y+.467,0,.063,.91,.067,fascia)
      edge(0x918196,u,y+.08,0,.085,.101,.088,fascia)
      for(const dy of [-.355,-.083])box(0xd2cbd1,u,y+dy,0,.025,.026,.128,fascia)
    }
    face(0,0)
  }
  function roundedEnd(z,side,y){
    // True quarter-circle section with matching short collision chords.
    const cz=z-side*r
    const outline=new T.Shape()
    outline.moveTo(0,0)
    outline.lineTo(r,0)
    outline.absarc(0,0,r,0,-side*half,side>0)
    outline.lineTo(0,0)
    for(const [d,color,h] of [[.05,0x464564,0],[.39,core,-.05]]){
      const g=new T.ExtrudeGeometry(outline,{depth:d,curveSegments:10,bevelEnabled:false})
      g.rotateX(-half).translate(cx,y+h-d,cz)
      if(h===0)deckSurface(g)
      else add(g,color,basic)
    }
    // The continuous satin-metal sweep has no hard normals between the
    // twelve short collision chords. Return the rim around both lips.
    const band=new T.CylinderGeometry(r+.061,r+.061,.495,48,1,true,side>0?0:half,half)
    add(band.translate(cx,y-.212,cz),0x665660,fascia,1.24,.49)
    for(const [dy,radius,col] of rails){
      const sweep=new T.TorusGeometry(r,radius,12,48,half).rotateX(side*half)
      add(sweep.translate(cx,y+dy,cz),col,fascia)
    }
    const arc=i=>[cx+r*Math.cos(i*half/12),cz+side*r*Math.sin(i*half/12)]
    rail([west,z],[cx,z],y)
    for(let i=0;i<12;i++){
      const [x0,z0]=arc(i),[x1,z1]=arc(i+1)
      walk((cx+x0)/2,(z0+z1)/2,x0-cx,Math.abs(z1-z0),y,y-under)
      rail([x0,z0],[x1,z1],y,i)
    }
    rail([endX,cz],[endX,side>0?64:87],y)
  }
  for(const y of [gallery,upperDeck]){
    loft(-13,cx,64,north,y)
    loft(cx,endX,64,north-r,y)
    roundedEnd(north,1,y)
    if(y===gallery){
      loft(-13,cx,south,87,y)
      loft(-13,-11.4,north,south,y)
      loft(-8.8,west,north,south,y)
      loft(-11.4,-8.8,north,south-step*flight,y)
    }else{
      loft(-13,cx,south,80.57,y)
      loft(-13,startX,80.57,83.03,y)
      loft(topX,cx,80.57,83.03,y)
      loft(-13,cx,83.03,87,y)
      loft(-13,west,north,south,y)
      rail([startX,80.57],[startX,83.03],y)
      for(const v of [80.57,83.03])rail([startX,v],[topX,v],y)
    }
    loft(cx,endX,south+r,87,y)
    roundedEnd(south,-1,y)
    rail([west,north],[west,south],y)
    // A sparse mix of large and small flush fixtures matches the rhythm
    // of the two soffits without lighting every tile the same colour.
    for(const [x,z,w,d,on] of [
      [-9,65.97,2.64,1.56,0],[-2.18,65.97,2.42,1.53,1],
      [-8.51,68.83,2.4,1.5,1],[-4.64,68.83,2.76,1.5,0],[-.81,68.83,2.58,1.5,1],[1.39,68.53,.884,1.48,1],
      [-8.87,78.719,2.35,1.572,0],[-4.46,78.834,2.76,1.709,1],[-.157,78.816,2.138,1.596,1],
      [1.548,79.096,.819,1.616,1],[-8.87,84.17,2.268,1.56,1],[-1.01,84.18,2.754,1.56,0]]){
      edge(0x2c1b2a,x,y-.509,z,w+.126,.174,d+.126)
      panel(on?redGlass:shadeGlass,x,y-.603,z,w,d,0,half)
    }
    for(const [x,z] of [[-6.88,66.23],[-2.064,67.37],[-8.88,79.942],[-1.116,83.09]]){
      edge(0x251621,x,y-.492,z,2.483,.131,.287)
      trim(x,y-.566,z,2.347,.027,.124,0xe2e6ee)
    }
  }
  // Both staircases have a closed stringer below the treads. A shared
  // collider and geometry transform keeps the riser edges aligned.
  function flightOfStairs(x,z,angle,w,y){
    face(x,z,angle)
    const rise=(gallery-ground)/flight
    for(let i=0;i<flight;i++){
      const h=(i+1)*rise,t=(i+.5)*step
      box(core,0,y+h/2,t,w,h,step,basic)
      box(steel,0,y+h-.024,t,w,.048,step,metal)
      trim(0,y+h-.06,t-step*.5,w-.13,.048,.034,i%3?0xe14c44:0xffae77)
      const [u,v]=place(x,z,angle,0,t)
      solid(u,v,w,step,y+h,y,true,angle)
    }
    for(const s of [-1,1]){
      const q=s*(w/2-.027),l=step*flight
      beam(0xc03538,[q,y+.98,0],[q,y+4.33,l],.055,metal)
      beam(steel,[q,y+.49,0],[q,y+3.84,l],.034,metal)
      for(let k=0;k<=4;k++)box(steel,q,y+.49+k*rise*flight/4,l*k/4,.071,.99,.081,metal)
      const [u,v]=place(x,z,angle,q,l/2)
      solid(u,v,.086,l,y+4.33,y,false,angle)
    }
    face(0,0)
  }
  flightOfStairs(-10.1,south-step*flight,0,2.6,ground)
  flightOfStairs(startX,stairZ,half,2.46,gallery)
  exitMarker(startX-.056,7.782,stairZ,-half)
  exitMarker(-12.489,5.641,81.093,half)
  exitMarker(-11.965,4.406,71.552,pi)
  for(const x of [-5.25,1.85])for(const z of [66.4,78.23]){
    shell(x,z,.78,.78,13.195)
    for(const y of [1.04,3.62,4.52,7.03,7.86,12.57]){
      box(steel,x,y,z,.86,.25,.86,metal)
      box(0x8a7786,x,y,z,.882,.036,.882,metal)
    }
  }
  wallPrint(posters[0],6.692,7.416,64.325,4.199)
  wallPrint(posters[3],10.535,2.033,67.52,1.406,-half)
  wallPrint(posters[1],10.535,2.025,83.281,1.386,-half)
  // Recessed prize displays fill the two solid piers between the exits.
  // Set the face behind the columns so all door jambs stay clear.
  for(const side of [-1,1]){
    const x=-1+side*4.752
    edge(0x39253b,x,2.394,64.337,3.463,2.664,.183,basic)
    const vending=x+side*.344
    edge(0x8e2034,vending,2.081,64.495,1.599,2.441,.262)
    edge(0x241929,vending,2.412,64.644,1.402,1.544,.056)
    for(let i=0;i<3;i++){
      const y=1.761+i*.465
      box(0x939ca6,vending,y,64.699,1.373,.066,.149,metal)
      trim(vending,y+.038,64.755,1.317,.013,.031,0xa7f2ff)
      for(let j=0;j<7;j++){
        const u=vending+(j-3)*.183
        const c=[0x2ba588,0xf04732,0xefa238,0x3492d3,0xfee85e][(i+j*2)%5]
        beam(c,[u,y+.052,64.696],[u,y+.299,64.696],.071,basic,12)
        for(const dy of [.057,.308])beam(0xd0d6e4,[u,y+dy,64.696],[u,y+dy+.012,64.696],.069,metal,12)
        box(0xfcf1eb,u,y+.184,64.771,.087,.042,.012,lit,0,-.22)
      }
    }
    edge(ink,vending,1.266,64.635,.981,.242,.076)
    box(0xc6a9a6,vending,1.23,64.685,.877,.026,.051,metal)
    trim(vending,3.18,64.67,1.345,.064,.087,0xffdfc4)
    wallPrint(posters[side>0?2:1],x-side*1.046,2.281,64.509,.989)
  }
  // Luminous arrows keep the doors legible from the respawn point.
  for(const x of [-9.35,-1,7.35])exitMarker(x,3.688,64.399,0)
  const bank=cabinetBank(group,displays,paint)
  function row(x,z,a,n,y,variation,prizeSlots=[]){
    for(let i=0;i<n;i++){
      const u=(i-(n-1)*.5)*1.13
      const [sx,sz]=place(x,z,a,u,0)
      const index=(Math.floor(i/2)+variation)%4
      bank.put(sx,y,sz,a,index,prizeSlots.includes(i))
    }
    const [cx,cz]=place(x,z,a,0,.381),side=Math.abs(Math.sin(a))>.55
    wall(cx,cz,side?1.543:n*1.13,side?n*1.13:1.543,y+2.04,y)
  }

  for(const s of [-1,1]){
    row(-1+s*2.98,73.06,-s*half,5,ground,s+1)
    row(-1+s*5.05,85.86,pi,7,ground,1,[5,6])
  }
  row(9.64,74.18,-half,7,ground,2,[0,1])
  row(-11.9,81.25,half,5,ground,0)
  for(const y of [gallery,upperDeck]){
    row(-1.87,65.07,0,5,y,y===gallery?0:3,[4])
    row(-9.08,65.07,0,5,y,1,[0,1])
    row(-8.12,85.88,pi,6,y,2)
    row(-.93,85.88,pi,5,y,3,[0,1])
  }
  row(-11.824,73.76,half,5,upperDeck,1)
  bank.finish()
  face(0,0)
  // Ring projectors. Three nested cones taper off above the plinth.
  const haze=new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,opacity:.183,side:T.DoubleSide})
  for(const x of [-6.15,4.68]){
    const z=72.03
    walk(x,z,1.76,1.76,ground+.32,ground)
    for(const [y,h,r,c,mat] of [[0,.24,.939,steel,metal],[.242,.038,.95,0x67daff,lit],
      [.275,.055,.904,0x455587,metal],[.325,.014,.772,0xb5f5ff,lit]]){
      beam(c,[x,ground+y,z],[x,ground+y+h,z],r,mat,56)
    }
    for(const [r,h,power] of [[.801,1.864,1.25],[.657,1.768,.84],[.502,1.655,.621]]){
      const shaft=new T.CylinderGeometry(r*.683,r,h,48,4,true)
      add(shaft.translate(x,ground+.337+h*.5,z),0x46cbff,haze,.136,power)
    }
    for(const [y,r,w] of [[.127,.945,.015],[.423,.829,.013],[1.969,.728,.011],[2.019,.611,.009],
      [2.189,.518,.021],[2.367,.527,.011]]){
      add(new T.TorusGeometry(r,w,6,56).rotateX(half).translate(x,ground+y,z),0x97faff,lit,1.8,1.18)
    }
    for(let i=0;i<48;i++){
      const a=2*pi*i/48
      face(x,z,a)
      const h=i%4===0?.099:.054
      box(0xc3f9ff,0,ground+2.217+h/2,.514,.023,h,.011,lit)
      if(i%3===0)box(0x8af3ff,0,ground+.215,.943,.076,.117,.015,lit)
    }
    face(0,0)
    glow(x,ground+2.217,z,2.59,0x76dfff,.66)
    glow(x,ground+1.027,z,4.01,0x40b5ff,.493)
    glow(x,ground+.44,z,4.73,0x296aff,.54)
  }
  for(const y of [1.2,3.48,4.67,7.001,11.201])trim(-1,y,86.78,22.8,.057,.106,0x6a182c)
  for(const s of [-1,1]){
    wallPrint(posters[s===1?3:2],-1+s*4.358,10.983,86.727,2.406,pi)
    for(const z of [66.45,81.02])glow(-1+s*3.94,2.96,z,5.2,0x437cff,.179)
  }
  edge(0xb01f32,-1,10.984,86.783,3.442,2.413,.168,basic)
  panel(title,-1,10.984,86.659,3.251,2.259,pi)
  const fill=new T.PointLight(0xffb492,19,13,2)
  fill.position.set(-1.27,4.976,71.82);group.add(fill)
  panelsDone()
  flush('街机厅 · 半幅挑台')
}
