import * as T from 'three'

// The little court projects out from the upper gallery. Coordinates here
// are local to the keep, including all tread and parapet colliders.
export function statueCourt(t,solid){
  const {face,box,slab,post,roof,band,beam,masonry,add,plaster,metal}=t
  const deck=7.26,teak=0xa66e48,dark=0x57403a,cream=0xffedd6
  const x0=45.36,x1=57.82,z0=17.5,z1=25.63,xm=(x1+x0)/2,zm=(z1+z0)/2
  const width=x1-x0,depth=z1-z0
  let seed=862
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  face(0,0)
  slab(xm,-6.45,zm,width,26.93,depth,0x8d8184)
  solid(xm,zm,width,depth,deck,0,true)
  face(x0,zm,-Math.PI/2)
  masonry(0,0,depth,7)
  face(xm,z1)
  masonry(0,0,width,7)
  face(0,0)
  slab(xm,7.075,zm,width+.25,.16,depth+.23,0xc4af9a)
  slab(xm,7.175,zm,width,.116,depth,0x747a44)
  const dz=depth/9,dx=width/11
  for(let j=0;j<9;j++){
    const offset=j%2*.5
    for(let i=0;i<11+offset;i++){
      const a=Math.max(i-offset,0),b=Math.min(i+1-offset,11)
      const edge=j===0||j===8||i===0||i===11
      const joint=edge?.05+rnd()*.095:.012+rnd()*.015
      slab(x0+(a+b)*dx/2,7.239+rnd()*.004,z0+(j+.5)*dz,dx*(b-a)-joint,.042,dz-joint,
        [0xdfcdbb,0xd5c4b2,0xd5bfb0,0xe1cebd][Math.floor(rnd()*4)])
    }
  }

  // The low rail leaves the whole front of the ledge open to the skyline.
  face(x0+.19,zm,-Math.PI/2)
  for(let i=0;i<5;i++){
    const u=(i/4-.5)*(depth-.38)
    box(0x81735a,u,deck+.411,0,.17,.79,.17,plaster,0,0,true)
    beam(0x5c5145,[u,deck+.78,0],[u,deck+.882,0],.099,metal)
    add(new T.SphereGeometry(.087,8,5).scale(1,1.3,1).translate(u,deck+.91,0),0xad8656,metal)
  }
  for(const h of [.19,.46,.692])box(0x585046,0,deck+h,0,depth-.35,.079,.107)
  solid(x0+.19,zm,.18,depth,deck+.87,deck,false)

  // Two raised, tile-capped piers flank the cream garden wall.
  face(0,0)
  slab(xm,8.98,25.27,width-.13,3.48,.6,cream)
  slab(xm,7.409,25.27,width-.1,.3,.74,0xa69585)
  box(0x716264,xm,10.71,25.27,width,.164,.71)
  solid(xm,25.27,width,.64,10.97,deck,false)
  roof(xm,25.27,width/2+.09,.605,10.87,.411,dark,0x716362,false)
  for(const x of [46.55,56.82]){
    face(0,0)
    slab(x,9.61,25.04,1.38,4.72,1.13,cream)
    slab(x,7.464,25.04,1.52,.41,1.32,0xbbaa9a)
    for(let i=0;i<3;i++)box(0x716368,x,11.79+i*.09,25.04,1.48+i*.11,.1,1.22+i*.11)
    solid(x,25.04,1.4,1.15,12.41,deck,false)
    roof(x,25.04,1.06,.96,12.16,.59,dark,0x726975,false)
    roof(x,25.04,.731,.65,12.64,.39,dark,0x726975,false)
  }

  // The recessed double door is at the far end of the side garden.
  face(57.59,19.96,-Math.PI/2)
  slab(1.58,10.95,0,7.91,7.4,.4,cream)
  solid(57.59,21.54,.43,7.91,14.62,deck,false)
  for(const u of [-1.76,1.76,4.99])post(u,.3,deck,11.64,teak,.284)
  for(const y of [7.56,11.41,14.14])band(1.46,y,8.16,teak,.3)
  box(0x372627,0,9.59,.24,3.31,3.17,.16)
  for(let i=-9;i<9;i++)box(dark,(i+.5)*.17,9.59,.348,.107,2.96,.075)
  for(const y of [8.19,9.33,10.94])box(0x422d27,0,y,.41,3.12,.138,.07)
  for(const s of [-1,1])beam(0xd6a559,[s*.25,9.34,.421],[s*.25,9.34,.48],.082,metal)
  slab(0,7.643,.77,3.99,.802,1.54,0xc2aa91)
  solid(56.82,19.96,1.54,3.99,8.044,deck,true)
  for(let i=0;i<5;i++){
    const h=.157*(5-i),u=1.54+(i+.5)*.357
    slab(0,deck+h/2,u,3.97,h,.355,0xc0ac9e)
    slab(0,deck+h-.03,u+.015,4,.063,.36,0xdac4af)
    solid(57.59-u,19.96,.357,4,deck+h,deck,true)
  }
  roof(58.47,20.32,3.79,4.47,11.671,1.94,teak,0xde9f58)
  roof(58.61,20.32,2.36,4.01,14.56,1.88,dark,teak)

  // Seen through the exit from the hall. Keep a full walking lane
  // on the centre line of the four steps, past the right of the plinth.
  const sx=49.016,sz=16.397
  face(sx,sz,-Math.PI/2)
  for(const [y,w,h,c] of [[.093,1.858,.183,0x949557],[.29,1.654,.224,0x92866e],
      [.929,1.557,1.139,0xb7a882],[1.558,1.671,.183,0xdac8a2],[1.679,1.215,.105,0x8a7d68]]){
    box(c,0,deck+y,0,w,h,w,plaster,0,0,true)
  }
  for(let i=0;i<4;i++){
    face(sx,sz,i*Math.PI/2)
    box(0xa29471,0,8.202,.779,1.198,.786,.027,plaster,0,0,true)
    box(0xb6a580,0,8.202,.797,1.123,.715,.024,plaster,0,0,true)
  }
  solid(sx,sz,1.69,1.69,deck+1.74,deck,true)
  solid(sx,sz,.99,1.17,deck+3.81,deck+1.74,false)
  face(sx,sz,1.682)
  carp(t,deck+1.72)
  face(0,0)
  pineTree(t,rnd)
  pineTree(t,rnd,46.193,18.793,deck,-1.63)
  solid(46.193,18.793,.47,.48,11.747,deck,false)
  solid(47.33,24.06,.54,.47,11.81,deck,false)
  face(0,0)
}

// A curled cast-bronze shachihoko, nose down on the plinth. Elliptical
// sections change width and direction continuously up to the tail fork.
function carp({add,curve,beam,metal},y){
  const bronze=0x6e673e,patina=0x405348,gilt=0xc6a055
  const rings=[[-.04,.09,.24,.225],[-.025,.306,.412,.321],[.074,.557,.426,.348],
    [.215,.81,.372,.307],[.247,1.087,.257,.245],[.158,1.296,.176,.183],
    [-.041,1.467,.136,.145],[-.287,1.58,.135,.101]]
  // Rounded bronze body. The local frame follows the curved spine all
  // the way up to the tail. Each chased scale lies on that same skin.
  const spine=new T.CatmullRomCurve3(rings.map(([x,h])=>new T.Vector3(x,y+h,0)))
  const point=(t,a,offset=0)=>{
    const q=Math.min(6.99999,t*7),j=Math.floor(q),f=q-j
    const r=T.MathUtils.lerp(rings[j][2],rings[j+1][2],f)+offset
    const d=T.MathUtils.lerp(rings[j][3],rings[j+1][3],f)+offset
    const p=spine.getPoint(t),dir=spine.getTangent(t)
    return [p.x+r*Math.sin(a)*dir.y,p.y-r*Math.sin(a)*dir.x,d*Math.cos(a)]
  }
  function skin(u,v,fn,color){
    const p=[],uv=[],idx=[]
    for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
      const k=j*(u+1)+i
      p.push(...fn(j/v,i/u));uv.push(i/u,j/v)
      if(i&&j)idx.push(k-u-2,k-u-1,k,k-u-2,k,k-1)
    }
    add(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3))
      .setAttribute('uv',new T.Float32BufferAttribute(uv,2)).setIndex(idx),color,metal)
  }
  skin(40,32,(t,a)=>point(t,a*2*Math.PI),bronze)
  const oval=(x,h,z,w,H,d,c,n=20)=>add(new T.SphereGeometry(1,n,Math.ceil(n*.65)).scale(w,H,d).translate(x,y+h,z),c,metal)
  oval(-.258,.251,0,.374,.24,.317,patina)
  oval(-.401,.154,0,.272,.129,.329,bronze)
  oval(-.291,1.58,0,.139,.143,.105,bronze)
  const tip=(t,a,s)=>[-.303-.59*t+.109*Math.sin(t*Math.PI)+a*.061*t,
    y+1.53+.727*t-.314*Math.sin(t*2.94)*t-a*.534*t,
    s*(.028+.195*t*t-.018*Math.cos(a*9*Math.PI))]
  const fin=(t,a,s)=>[.056+.41*t+.193*t*a,y+.447+.292*a+.28*t*t,
    s*(.273+.215*Math.sin(2.55*t)-.014*Math.cos(7*Math.PI*a))]
  for(const s of [-1,1]){
    oval(-.32,.344,s*.265,.112,.114,.099,gilt)
    oval(-.355,.355,s*.331,.071,.069,.061,patina)
    oval(-.386,.359,s*.373,.045,.044,.032,0x251e1b)
    oval(-.4,.376,s*.395,.014,.014,.012,0xffe099,12)
    curve(bronze,[[-.4,y+.429,s*.224],[-.285,y+.51,s*.332],[-.1,y+.679,s*.34]],.051,metal,8)
    curve(gilt,[[-.594,y+.228,s*.175],[-.56,y+.158,s*.401],[-.35,y+.18,s*.468],
      [-.27,y+.253,s*.483],[-.352,y+.296,s*.465]],.019,metal,13)
    curve(gilt,[[-.662,y+.16,0],[-.601,y+.171,s*.219],[-.459,y+.199,s*.31],[-.293,y+.249,s*.314]],.014,metal,8)
    skin(23,10,(t,a)=>tip(t,a,s),bronze)
    skin(15,9,(t,a)=>fin(t,a,s),patina)
    for(const [shape,count] of [[tip,10],[fin,7]])for(let i=0;i<=count;i++){
      const a=i/count,edge=i===0||i===count
      const pts=Array.from({length:7},(_,k)=>shape(k/6,a,s))
      curve(edge?gilt:bronze,pts,edge?.017:.009,metal,8)
      oval(pts[6][0],pts[6][1]-y,pts[6][2],.012,.012,.013,gilt,8)
    }
    curve(gilt,Array.from({length:11},(_,i)=>tip(1,i/10,s)),.015,metal,11)
  }
  // Raised overlapping rows on both flanks and a scalloped dorsal ridge.
  for(const side of [0,Math.PI])for(let i=0;i<9;i++){
    const t=.21+i*.071
    for(let j=-3;j<=3;j++){
      const a=side+(j+(i%2)*.47)*.396
      const arc=Array.from({length:6},(_,k)=>{
        const u=k*.4-1
        return point(t+.032*(1-u*u),a+.204*u,.006)
      })
      curve((i+j)%4?0xa0844c:gilt,arc,.0086,metal,5)
    }
  }
  for(let i=0;i<10;i++){
    const t=.15+i*.061
    const [x,h]=point(t,Math.PI/2),[u,H]=point(t+.085,Math.PI/2)
    const geom=new T.ConeGeometry(.089,.226,10)
    add(geom.scale(1,1,.57).rotateZ(-.566).translate((x+u)/2,(h+H)/2,0),bronze,metal)
  }
}

export function pineTree({face,add,curve,basic,timber,beam},rnd,X=47.33,Z=24.06,base=7.22,angle=0){
  const dy=base-7.22
  face(X,Z,angle)
  curve(0x86502f,[[0,7.22,0],[.037,8.2,-.16],[-.31,9.11,.05],[.07,10.16,.17],[-.114,11.05,.065]].map(([x,y,z])=>[x,y+dy,z]),.157,timber)
  const blades=[]
  function leaves(color,top,bottom){
    add(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(blades,3)),color,basic,top,bottom)
    blades.length=0
  }
  function tuft(x,y,z,r){
    for(let i=0;i<68;i++){
      const a=rnd()*6.283,l=(.51+.56*rnd())*r,v=rnd()*.88
      const dx=l*Math.sin(a),dz=l*Math.cos(a)
      blades.push(x-.054*dz,y,z+.054*dx,x+.054*dz,y,z-.054*dx,x+dx*v,y+l*(1-.75*v),z+dz*v)
    }
  }
  for(let i=0;i<15;i++){
    const h=dy+8.162+i*.209,a=i*2.36,r=1.481-i*.069,x=r*Math.cos(a),z=Math.min(.116,r*Math.sin(a))
    curve(0x76452c,[[h>8.83+dy&&h<9.99+dy?-.24:0,h-.264,.04],[x*.42,h-.158,z*.23],
      [x*.69,h+.046,z*.61],[x,h,z]],.064,timber,7)
    for(let j=0;j<5;j++){
      const u=x+.293*Math.cos(j*1.37),v=z+.267*Math.sin(j*1.37),y=h+.119*(j%2)+.039
      beam(0x704526,[x,h,z],[u,y,v],.031,timber,5)
      tuft(u,y,v,.54+.346*rnd())
    }
    tuft(x,h,z,.86)
    leaves(i%3===1?0x6f8239:0x95a43b,1.46,.32)
  }
  tuft(-.114,11.047+dy,.065,.97)
  leaves(0x9ba740,1.62,.46)
  face(0,0)
  if(dy)return
  for(let j=0;j<47;j++){
    const x=45.84+rnd()*11.37,z=j<27?24.79-rnd()*.644:17.83+rnd()*.206
    if(z>23||x>49.9||x<46.33)tuft(x,7.239,z,.157+.295*rnd())
  }
  leaves(0x8c9936,1.59,.71)
}
