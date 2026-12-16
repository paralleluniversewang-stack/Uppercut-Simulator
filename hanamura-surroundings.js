import * as T from 'three'

// The playable roofs stop at the outer shop walls. Keep the rest of the
// hillside in four instanced batches, with no simulation or collision cost.
export function surroundings(group){
  let seed=4835166
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=list=>list[Math.floor(random()*list.length)]
  const unit=new T.BoxGeometry()
  const barrel=new T.CylinderGeometry(.5,.5,1,9)
  const leaf=new T.IcosahedronGeometry(.5,0)
  const roof=new T.BoxGeometry()
  const bins=new Map([[unit,[]],[barrel,[]],[leaf,[]],[roof,[]]])
  const proxy=new T.Object3D(),half=Math.PI/2
  let ox=0,oz=0,angle=0,cos=1,sin=0,sink=0
  function local(x,z,yaw){
    ox=x;oz=z;angle=yaw
    cos=Math.cos(angle);sin=Math.sin(angle)
  }
  function add(geometry,c,x,y,z,w,h,d,tilt=0){
    proxy.position.set(ox+x*cos+z*sin,y-sink,oz-x*sin+z*cos)
    proxy.rotation.set(tilt,angle,0,'YXZ')
    proxy.scale.set(w,h,d)
    proxy.updateMatrix()
    bins.get(geometry).push([proxy.matrix.clone(),new T.Color(c)])
  }
  const box=(...args)=>add(unit,...args)
  const stone=[0xa19998,0x948c8a,0xbba999,0x9a989f,0xbcad9d]
  const stucco=[0xefe1c8,0xecd8b9,0xf6dfc8,0xd5af8c,0xc2b1a7]
  const wood=[0x725146,0x66402d,0x492d2b,0x724831]
  const tile=[0x494862,0x495170,0x514f68,0x4b5365,0x53566c]
  const trees=[0x799049,0x587238,0x506330,0x415c45]
  const glass=0x404359,steel=0x545467
  function tree(x,y,z,H){
    const c=random()<.23?0xe793aa:pick(trees)
    add(barrel,0x604239,x,y+H*.37,z,.26,H*.85,.26)
    for(let i=0;i<4;i++)add(leaf,c,x+Math.sin(i*2.1)*.39,y+H*(.66+i*.093),z+Math.cos(i*2.1)*.31,2.02-i*.17,1.78-i*.14,1.9-i*.079)
  }
  function oldHouse(w,d,b,h,near){
    const c=pick(wood),slate=pick(tile)
    const rise=1.37+random()*.77,run=d*.5+.57,slope=Math.atan(rise/run)
    box(pick(stucco),0,(b+h)*.5,0,w,h-b,d)
    for(const s of [-1,1]){
      add(roof,slate,0,h+rise*.5-.049,s*run*.5,w+.74,.191,Math.hypot(run,rise)+.053,s*slope)
      box(c,0,h-.152,s*run,w+.718,.21,.191)
      box(c,0,h-2.01,s*d*.5,w,.16,.221)
      box(glass,0,h-1.139,s*d*.507,w-.721,1.208,.123)
      // A deep verge follows the slope and closes the ends of the gable.
      box(c,0,h-.119,s*run*.477,w-.06,.469,run*.928)
      box(c,0,h+rise*.193,s*run*.311,w-.065,rise*.516,run*.628)
      box(c,0,h+rise*.534,s*run*.146,w-.069,rise*.443,run*.297)
      for(const f of [-1,1])box(c,f*(w*.5-.026),h+rise*.461-.204,s*run*.476,.149,.554,Math.hypot(run,rise)*.966,s*slope)
      if(!near)continue
      for(let i=-3;i<=3;i++)box(c,(w-.651)*i/6,h-1.11,s*(d*.5+.123),.114,1.826,.111)
      for(let i=-1;i<=1;i++)box(c,i*w*.47,(b+h)*.5,s*(d*.5+.067),.177,h-b,.175)
      box(slate,0,b+3.71,s*(d*.5+.465),w+.153,.145,1.162,s*.217)
      box(pick(wood),0,b+1.761,s*(d*.5+.037),w-.772,3.191,.13)
      for(let j=-2;j<=2;j++)box(0x9d734b,j*.823,b+1.89,s*(d*.5+.128),.123,2.969,.088)
    }
    box(slate,0,h+rise+.077,0,w+1.118,.215,.236)
    if(near&&random()>.51){
      box(steel,w*.483,h-.401,d*.336,.095,4.572,.096)
      for(let i=0;i<3;i++)box(steel,w*.483,h+1.755-i*.281,d*.336,1.219,.056,.058)
    }
  }
  function modern(w,d,b,h,near){
    const wall=pick(stone),windowColor=pick([glass,0x596480,0x677592,0x404756])
    box(wall,0,(b+h)*.5,0,w,h-b,d)
    box(steel,0,h,0,w+.243,.247,d+.251)
    box(0xcabeae,0,h+.732,0,w*.363,1.475,d*.371)
    box(steel,0,h+1.509,0,w*.376,.159,d*.381)
    for(let y=h-1.548;y>b+.638;y-=3.271){
      box(windowColor,0,y,0,w+.057,1.227,d-.89)
      box(windowColor,0,y,0,w-.78,1.211,d+.058)
      box(wall,0,y-.822,0,w+.329,.23,d+.299)
    }
    for(const s of [-1,1]){
      box(wall,0,(b+h)*.5,s*d*.5,.206,h-b,.151)
      box(wall,s*w*.5,(b+h)*.5,0,.151,h-b,.257)
    }
    if(near){
      for(const s of [-1,1]){
        for(const k of [-1,1])box(wall,k*w*.339,(b+h)*.5,s*d*.51,.199,h-b,.179)
        box(steel,s*w*.331,h+.463,-d*.272,1.649,.839,1.261)
        add(barrel,0x282637,s*w*.331,h+.893,-d*.272,.858,.071,.858)
      }
      add(barrel,0xb0a08c,w*.274,h+1.322,d*.217,1.681,2.718,1.681)
    }
    if(random()>.57)add(barrel,steel,0,h+2.826,0,.107,3.471,.107)
  }
  function block(x0,x1,z0,z1,cols,rows){
    const dx=(x1-x0)/cols,dz=(z1-z0)/rows
    sink=0
    local(0,0,0)
    box(0x625c69,(x0+x1)/2,-8.22,(z0+z1)/2,x1-x0,14.37,z1-z0)
    for(let iz=0;iz<rows;iz++)for(let ix=0;ix<cols;ix++){
      const x=x0+(ix+.5)*dx,z=z0+(iz+.5)*dz
      // The outer wall of the walk overlooks the city below the hill.
      // Preserve the street-front buildings beyond the arcade turn.
      sink=x>24&&z<57?Math.min(20,(57-z)*.7,(x-22)*1.2):0
      const distance=Math.max(Math.abs(x)-22,z-87,0)
      const near=distance<27,rise=distance*.028
      const w=Math.min(dx,dz)-2.34-random()*.974,d=w-.76
      const yaw=near?(Math.abs(x)>21?(x<0?half:-half):Math.PI):Math.floor(random()*4)*half
      local(x,z,yaw)
      const base=-.43+rise+.36*random()
      const side=Math.abs(sin)>.5
      box(pick(stone),0,(base-1.21)/2,0,(side?dz:dx)-.461,base+1.21,(side?dx:dz)-.68)
      if(random()<(near?.83:.54)){
        oldHouse(w,d,base,base+6.235+random()*3.641,near)
        if(near&&random()>.302)tree(-w*.463,base,d*.5+.311,4.242+random()*2.611)
      }else{
        modern(w,d,base,base+7.172+random()*(near?6.416:18.624),near)
      }
    }
  }
  block(-120,-24.12,18.44,121,9,10)
  block(24.12,120,25.32,121,9,10)
  block(-24.12,24.12,87.42,121,4,3)
  const walls=new T.MeshStandardMaterial({roughness:.88})
  // Small repeated highlight and a shadow groove under each clay tile.
  const n=256,data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const stripe=x%12,crease=y%17
    const t=crease<2?145:stripe<2?246:stripe<4?156:206+Math.floor(17*Math.sin(stripe*.33))
    data.set([t,t,t,255],(n*y+x)*4)
  }
  const map=new T.DataTexture(data,n,n)
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  const tiles=new T.MeshStandardMaterial({map,roughness:.76})
  for(const [geo,list] of bins){
    const mesh=new T.InstancedMesh(geo,geo===roof?tiles:walls,list.length)
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    mesh.receiveShadow=true
    mesh.name='城外町屋'
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
}
