import * as T from 'three'

// Half of the raised pixel badge, read from the provided oblique facade
// shots. Each horizontal colour run is one bevelled piece of the relief.
function badge(box){
  const logo=[
    '..........kkkkkk',
    '........kkhhhhhh',
    '.......kghllllll',
    '......kglsoyaaaa',
    '.....kkhloayywww',
    '.....kghoaywwwww',
    '...kkkhlaywwowww',
    '..khhhkoawwwooww',
    '.khhhhkoaywwwwww',
    'khhhhhkoaaywwywy',
    'khhwhhkkkoaywywy',
    'kkkhwhkkkkkoayyy',
    'kllkkkkgwwwgggkk',
    'klkkkkkkwwggkkkk',
    'kkkggghkkkhkkkkk',
    '...kkkkkkkkkggll',
    '..khhgkkk.kkhkkk',
    '..kkhgkkk.kkkggl',
    '..kkkhkkk.kgkkkk',
    '..kkkkkkk.kkkkk.',
    '...hhlllk.kkkkk.',
    '....gggg.khhlll.',
    '.........kggghh.'
  ]
  const colors={k:0x282534,g:0x585a71,h:0x464556,l:0x8891ac,s:0xadaac1,
    w:0xfaf5ff,y:0xffdf43,a:0xfab323,o:0xb86019}
  const plate=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.08})
  const white=new T.MeshBasicMaterial({vertexColors:true})
  const dx=.118,dy=.145
  for(const [i,half] of logo.entries()){
    const row=half+Array.from(half).reverse().slice(1).join('')
    for(let j=0,k;j<row.length;j=k){
      const c=row[j]
      for(k=j+1;k<row.length&&row[k]===c;k++){}
      if(c==='.')continue
      const d=c==='w'?.258:'yao'.includes(c)?.213:c==='k'?.133:.162
      box(colors[c],(j+(k-j)*.5-15.5)*dx,8.119+(11-i)*dy,1.025+d*.5,
        (k-j)*dx+.002,dy+.002,d,c==='w'?white:plate,0,0,true)
    }
  }
}

export function arcadeFront(tools,{lit,edge,wall,panel,title,kana,posters}){
  const {face,box,add,beam,metal,basic,plaster}=tools
  const dark=0x312d39,steel=0x6b789b,aluminum=0x99a2b4
  face(-1,63.72,Math.PI)
  // Local depth points out towards the crossing. The curved metal
  // cover turns over the parapet, just above the two hooked fittings.
  function fascia(profile,w,x,color,material,r=.035){
    const g=new T.ExtrudeGeometry(profile,{depth:w,bevelEnabled:true,
      curveSegments:20,bevelSize:r,bevelThickness:r,bevelSegments:4})
    add(g.rotateY(-Math.PI/2).translate(x+w*.5,0,0),color,material)
  }
  const frame=new T.Shape()
  frame.moveTo(-.11,4.59);frame.lineTo(.654,4.59);frame.lineTo(.654,12.495)
  frame.quadraticCurveTo(.654,13.806,-.24,13.806)
  frame.lineTo(-.39,13.806);frame.lineTo(-.39,4.59);frame.closePath()
  fascia(frame,5.83,0,dark,metal)
  const red=new T.MeshStandardMaterial({vertexColors:true,roughness:.445,metalness:.12,
    emissive:0x641621,emissiveIntensity:.44})
  const lid=new T.Shape()
  lid.moveTo(.708,4.605);lid.lineTo(.989,4.605);lid.lineTo(.989,12.498)
  lid.bezierCurveTo(.989,13.388,.638,14.06,-.302,14.06)
  lid.lineTo(-.805,14.06);lid.lineTo(-.805,13.926);lid.lineTo(-.245,13.926)
  lid.bezierCurveTo(.444,13.926,.708,13.271,.708,12.498)
  lid.closePath()
  fascia(lid,4.055,0,0xca4243,red,.048)
  for(const y of [6.28,9.968])box(0x943138,0,y,1.038,4.045,.018,.008,basic)
  for(const s of [-1,1]){
    const u=s*.866
    edge(aluminum,u,13.393,.9,.266,1.08,.165,metal,-.47)
    edge(0xe3d7c1,u,12.973,1.172,.566,.405,.322,metal,-.22)
    edge(0xe3d7c1,u,13.773,.726,.336,.288,.286,metal,-.47)
    beam(dark,[u,12.93,1.283],[u,12.93,1.375],.066,metal,12)
    edge(0x4b4452,s*2.515,8.629,.649,.499,7.693,.136)
    for(const du of [-.218,.218])edge(aluminum,s*2.515+du,8.63,.734,.039,7.61,.04)
    for(const y of [4.846,12.419])edge(aluminum,s*2.515,y,.734,.471,.041,.042)
  }
  for(const [mat,y,w,h] of [[title,11.226,3.94,2.488],[kana,5.573,3.75,.941]]){
    // Leave a narrow dark return behind the letters at grazing angles.
    const edgeInk=new T.MeshBasicMaterial({map:mat.map,color:0x592735,alphaTest:.47})
    for(let i=0;i<4;i++)panel(edgeInk,-1,y-.045+.011*i,62.666-i*.015,w,h,Math.PI)
    panel(mat,-1,y,62.596,w,h,Math.PI)
  }
  badge(box)
  // In the supplied street shots the sign sits between two different
  // finishes. A pale office bay is on the left and tiled eaves on the right.
  const glazing=new T.MeshStandardMaterial({color:0x3d3841,roughness:.24,metalness:.34})
  glazing.onBeforeCompile=shader=>{
    // A cool sky and a warmer street-facing band on the glazing. The angle
    // of reflection follows the player, without a second scene render.
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float horizon=ray.y-.04*sin(ray.x*8.);
      vec3 glass=mix(vec3(.041,.028,.037),vec3(.118,.154,.25),smoothstep(.11,.79,horizon));
      glass+=vec3(.054,.043,.045)*exp(-42.*pow(abs(horizon-.18),2.));
      glass+=vec3(.022,.031,.046)*smoothstep(.81,.98,cos(18.*ray.x-3.*ray.y));
      totalEmissiveRadiance+=glass;
    `)
  }
  edge(0xf3e8e2,-7.488,9.039,.18,9.032,8.863,.553,plaster)
  edge(0xded4d0,-7.484,13.438,.234,9.043,.168,.811)
  for(const y of [6.36,9.136,11.886]){
    const x=-7.39
    edge(0xb2a5a1,x,y,.503,7.535,1.885,.212)
    edge(dark,x,y,.604,7.36,1.767,.078)
    panel(glazing,-1-x,y,63.065,7.196,1.61,Math.PI)
    for(let i=-2;i<=2;i++)edge(0xbbafaa,x+1.202*i,y,.673,.045,1.676,.076)
    edge(0xe4dacc,x,y-.934,.566,7.569,.105,.477)
    edge(0xaaa4a5,x,y+.884,.549,7.609,.055,.273)
    for(let k=0;k<4;k++)edge(0x67606d,-11.537,y+.043*k,.511,.361,.019,.092)
  }
  for(const x of [-11.84,-3.283])for(const r of [.075,.043])
    beam(r>.05?steel:aluminum,[x,4.682,.51+r],[x,13.441,.51+r],r,metal,14)

  const wood=0x603d37,tile=0x434968
  function eave(x,y,z,w,d,rise){
    const p=(u,v,dy=0)=>[x+u*w/2,y+dy+rise*(v*.624+v*v*.376)+.136*u**6*(1-v),z+d*(1-v)]
    const pos=[],uv=[],idx=[]
    for(let i=0;i<=24;i++)for(let j=0;j<=6;j++){
      const k=7*i+j
      pos.push(...p(i/12-1,j/6))
      uv.push(i/6,j/6)
      if(i&&j)idx.push(k-8,k-1,k,k-8,k,k-7)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);add(g,tile,basic)
    const row=(v,dy)=>Array.from({length:13},(_,i)=>p(i/6-1,v,dy))
    tools.curve(wood,row(0,-.116),.123,tools.timber,24)
    tools.curve(tile,row(0,.005),.069,basic,24)
    for(let j=1;j<=4;j++)tools.curve(tile,row(j/4,.008),.027,basic,16)
    const n=Math.round(w/.238)
    for(let k=0;k<=n;k++){
      const u=k*2/n-1
      tools.curve(0x69718d,Array.from({length:5},(_,i)=>p(u,i/4,.026)),.036,basic,6)
      beam(tile,p(u,.079,.026),p(u,-.048,.026),.063,basic,12)
      if(k%2===0)beam(wood,p(u,.024,-.177),p(u,.98,-.273),.068,tools.timber,8)
    }
  }
  edge(0xe3cec3,7.461,9.045,.019,9.072,8.967,.459,plaster)
  for(const x of [3.587,11.52])edge(0xd3bcac,x,9.109,.307,.887,8.848,.516,plaster)
  for(const x of [4.364,5.812,7.263,8.711,10.159]){
    box(wood,x,11.919,.28,.354,.699,.121)
    box(0x2f2132,x,11.928,.346,.175,.611,.067,basic)
    box(0xb18762,x,11.869,.386,.063,.424,.018,metal)
  }
  box(wood,7.555,11.517,.362,7.632,.148,.134)
  for(const x of [4.253,6.665,9.069,11.451]){
    box(wood,x,6.314,.419,.179,3.348,.364)
    box(0x91614d,x,7.774,.554,.346,.261,.323)
  }
  for(const x of [5.459,7.871,10.262]){
    box(0xe6ccb0,x,6.332,.398,2.284,3.244,.202,plaster)
    edge(wood,x,6.531,.504,2.165,1.949,.142)
    box(0x312533,x,6.58,.569,1.958,1.776,.064,basic)
    for(let j=-5;j<=5;j++)box(wood,x+.176*j,6.562,.645,.051,1.795,.103)
    for(const y of [5.632,6.56,7.474])box(wood,x,y,.647,2.116,.078,.13)
  }
  eave(7.785,7.928,.152,8.063,1.38,.823)
  eave(7.454,12.745,.1,8.886,.911,.754)
  for(const x of [3.587,11.52])tools.roof(-1-x,63.353,.708,.794,13.287,.721,wood,steel,false)
  face(-1,63.72,Math.PI)
  for(const s of [-1,1]){
    // Side bay posters sit in a thin recessed light box, clear of all exits.
    const x=s*4.75
    edge(dark,x,2.444,.096,3.963,3.107,.285)
    edge(steel,x,2.452,.279,2.024,2.972,.194)
    panel(posters[s===1?1:2],-1-x,2.451,63.321,1.816,2.747,Math.PI)
    for(const u of [2.895,6.564,10.136,11.736]){
      edge(0x353244,u*s,2.433,.212,.341,3.163,.383)
      box(0x8a2e36,u*s,2.443,.411,.165,3.137,.028,basic)
      for(const y of [1.047,3.859])edge(aluminum,u*s,y,.255,.358,.251,.412)
    }
    for(let k=0;k<15;k++)box(dark,s*10.937,1.147+k*.181,.099,1.286,.102,.129,metal,.219)
  }
  edge(0x36303f,0,4.257,.903,24.69,.442,2.412)
  for(let i=-4;i<=4;i++){
    edge(0x716e76,i*2.664,4.546,.92,2.649,.142,2.399)
    box(0x3c3849,i*2.664,4.242,2.121,2.612,.292,.096,metal)
    box(i%2?0xb22a37:0x9a2532,i*2.664,4.227,2.174,2.512,.073,.037,lit)
    if(i%3===0)box(0xffeed7,i*2.664,4.032,1.273,2.184,.044,.376,lit)
  }
  const brow=new T.Shape()
  brow.moveTo(.146,4.413);brow.lineTo(2.111,4.1)
  brow.quadraticCurveTo(2.379,4.163,2.274,4.506)
  brow.lineTo(1.217,5.023);brow.lineTo(.147,5.122);brow.closePath()
  fascia(brow,5.927,0,steel,metal,.072)
  for(const s of [-1,1])fascia(brow,.137,2.594*s,aluminum,metal,.084)
  for(let j=0;j<9;j++)box(0xf1e8d9,(j-4)*.963,.87,4.19,.58,.018,2.73,plaster)
  face(0,0)
  wall(-1,62.72,24.79,2.45,4.64,4.03)
}
