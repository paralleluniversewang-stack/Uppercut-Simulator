import {lane,windowBay} from './hanamura-layout.js'
import * as T from 'three'

// The two gables share the same straight stone alley. Only the timber
// landing behind the blind east wall is on the diagonal grid of the keep.
export function windowHouse(t,solid,pendant){
  const {face,box,band,post,slab,beam,masonry,plaster,timber,roof,basic,add,glow,metal}=t
  const oak=0x573224,brown=0x845235,teak=0xad7049,cream=0xffe3c8,slate=0x897d79
  const half=Math.PI/2,pi=Math.PI
  const {west:L,east:R,top,low,front,rear,run,steps,exit,teaDoor}=lane
  const {west,east,north,south}=windowBay
  const wall=(x,z,w,d,h,b=0)=>solid(x,z,w,d,h,b,false)
  function planks(a,b,c,d,h){
    face(0,0)
    const x=(a+b)/2,z=(c+d)/2,w=b-a,D=d-c,n=Math.ceil(D/.3)
    solid(x,z,w,D,h,h-.253,true)
    box(oak,x,h-.163,z,w,.18,D)
    for(let i=0;i<n;i++)box(i%3?0x95613f:0x9e6640,x,h-.05,c+(i+.5)*D/n,w,.10,D/n-.005)
  }
  function stone(a,b,c,d,y){
    face(0,0)
    const w=b-a,D=d-c,x=(a+b)/2,z=(c+d)/2
    slab(x,y/2-.058,z,w,y+.028,D,slate)
    solid(x,z,w,D,y,0,true)
    const n=Math.ceil(w/1.08),m=Math.ceil(D/.92)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++)
      slab(a+(i+.5)*w/n,y-.033,c+(j+.5)*D/m,w/n-.013,.065,D/m-.013,
        [0xb2a492,0xa99d94,0xb9aa9c,0xc6b6a9][(i+2*j)%4])
  }
  // Both end coordinates are nosings. The same interval controls the
  // timber/stone tread, the riser, the collision and the sloping trim.
  function flight(a,c,b,d,width,from,to,n,wood=false){
    face(0,0)
    const side=a!==b,dx=(b-a)/n,dz=(d-c)/n,dy=(to-from)/n
    const w=side?Math.abs(dx):width,D=side?width:Math.abs(dz)
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*dx,z=c+(i+.5)*dz,y=from+dy*(i+1)
      solid(x,z,w,D,y,0,true)
      box(wood?oak:slate,x,y/2-.038,z,w,y-.076,D,wood?timber:plaster)
      box(wood?teak:(i%3?0xd1c1ab:0xb6a59a),x,y-.046,z,w+.013,.092,D+.013,
        wood?timber:plaster,0,0,true)
      if(!wood){
        const m=Math.ceil(width/1.56)
        for(let j=1;j<m;j++){
          const k=(j/m-.5)*width
          slab(x+(side?0:k),y+.001,z+(side?k:0),side?w:.009,.003,side?.009:D,slate)
        }
      }
    }
    for(const sign of [-1,1]){
      const x=side?0:sign*(width/2-.091),z=side?sign*(width/2-.091):0
      beam(wood?brown:0xb49f8b,[a+x,from+.111,c+z],[b+x,to+.111,d+z],.105,wood?timber:basic,6)
    }
  }
  // A facade is cut into full-height piers, sills and headers, so the
  // floors above the stair never leave an invisible sheet in a doorway.
  function facade(x,z,angle,width,base,cap,bays=[],shade=cream){
    face(x,z,angle)
    const C=Math.round(Math.cos(angle)),S=Math.round(Math.sin(angle))
    const panel=(a,b,l,h)=>{
      if(b-a<.001||h-l<.001)return
      const u=(a+b)/2
      box(shade,u,(l+h)/2,0,b-a,h-l,.235,plaster,0,0,false,.72,.99)
      wall(x+C*u,z-S*u,Math.abs(C)?b-a:.235,Math.abs(C)?.235:b-a,h,l)
      const n=Math.floor((b-a)/2.49)
      for(let j=1;j<=n;j++)box(brown,a+(b-a)*j/(n+1),(l+h)/2,0,.129,h-l,.281)
    }
    let prev=-width/2
    for(const [center,span,sill,head] of bays){
      const a=center-span/2,b=center+span/2
      panel(prev,a,base,cap)
      panel(a,b,base,sill)
      panel(a,b,head,cap)
      for(const u of [a,b]){
        box(oak,u,(base+cap)/2,0,.186,cap-base,.316)
        wall(x+C*u,z-S*u,.209,.209,cap,base)
      }
      if(sill>base+.05)box(teak,center,sill,0,span+.216,.138,.382)
      box(oak,center,head,0,span+.39,.192,.419)
      box(brown,center,head+.151,.021,span+.58,.111,.38)
      prev=b
    }
    panel(prev,width/2,base,cap)
    for(const end of [-1,1])post(end*(width/2-.022),0,base,cap,oak,.232)
    for(const h of [base+.069,cap-.158])band(0,h,width+.148,brown,.025)
  }
  // The elevated lane narrows to the width between the actual walls.
  // The side facing the valley stops at the stone coping over the bench.
  const mid=(L+R)/2
  stone(L,R,rear,front,top)
  flight(mid,front+run,mid,front,R-L,low,top,steps)
  face(mid,rear,pi)
  masonry((R-L-.972)/2,.054,.972,top-.8,.755,1.32)
  box(0xb9a793,(R-L-.972)/2,top-.084,.059,.998,.149,.207,plaster,0,0,true)
  face(0,0)
  // A narrow flight from the stone yard. Its top meets the alley by
  // the tea-room door; the short drop beside it remains visible.
  const rearX=R-1.49
  flight(rearX,rear-2.893,rearX,rear,2.91,low,top,steps)
  // Seen from the stair, the tea entrance is on the right. Leave a
  // continuous stone wall directly opposite the landing (clip 2, 22 s).
  const teaHigh=4.45,ceiling=7.585
  const teaLeft=teaDoor-1.243,teaRight=teaDoor+1.243
  flight(L-run,teaDoor,L,teaDoor,2.19,low,top,steps,true)
  planks(15,20.26,-10.128,2,teaHigh)
  planks(20.26,L,-10.128,teaLeft,teaHigh)
  planks(20.26,L,teaRight,2,teaHigh)
  face(0,0)
  for(const [x,z,w,d] of [[20.26,teaDoor,.111,2.562],[21.35,teaLeft,2.21,.116],[21.35,teaRight,2.21,.116]]){
    for(const y of [4.419,4.751,5.236])box(oak,x,y,z,w,.11,d)
    wall(x,z,w,d,5.297,4.316)
  }
  for(const x of [20.26,L])for(const z of [teaLeft,teaRight])
    box(brown,x,4.823,z,.142,.865,.142)
  for(const z of [teaLeft+.046,teaRight-.046]){
    box(oak,21.363,3.416,z,2.278,1.935,.15)
    wall(21.363,z,2.278,.151,4.426,2.452)
  }
  facade(L,-4.04,half,12.08,low,ceiling,[[-.154,4.309,5.071,6.986],[-4.04-teaDoor,2.346,top,5.452]])
  facade(18.745,-10.08,pi,7.48,teaHigh,ceiling)
  facade(18.745,2,0,7.48,teaHigh,ceiling,[[0,2.511,5.202,6.98]])
  face(0,0)
  box(oak,18.743,7.573,-4.04,7.489,.265,12.092)
  wall(18.743,-4.04,7.489,12.092,7.84,7.441)
  for(let j=0;j<11;j++)box(brown,18.748,7.346,-9.86+1.141*j,7.462,.197,.141)
  pendant(18.745,6.478,-3.938)
  face(18.733,-10.219,pi)
  masonry(0,.012,7.448,4.002)
  box(brown,0,4.116,.04,7.448,.285,.37)
  face(L,teaDoor,half)
  for(const [a,b] of [[teaDoor-2,-1.173],[1.173,teaDoor+10.11]]){
    const k=(a+b)/2
    masonry(k,.134,b-a,4.706)
    box(brown,k,4.812,.136,b-a,.234,.37)
  }
  box(oak,0,5.423,.099,2.751,.21,.405)
  for(let i=0;i<5;i++)box(brown,i*.399-.798,5.749,.132,.106,.513,.113)
  t.batch('茶室与临崖夹道')

  // Garden entrance -> short flight -> left turn -> opening onto
  // the alley. A return along the inside wall reaches the window floor.
  const x=(west+east)/2,z=(north+south)/2,w=east-west,d=south-north
  const loft=4.28,cap=8.035,door=32.944,turn=31.53,head=29.102
  const middle=1.824,second=-6.326,first=second+1.58
  const upperZ=second-1.298,lip=-4.116,side=28.487,stairFoot=exit+1.105
  const shelf=-5.321
  face(0,0)
  stone(west,east,north,south,low)
  stone(west,head,north,stairFoot,top)
  stone(turn,east,north,second,middle)
  flight(door,first,door,second,2.83,low,middle,5)
  flight(turn,upperZ,head,upperZ,2.596,middle,top,6)
  flight((west+side)/2,stairFoot,(west+side)/2,lip,side-west,top,loft,7,true)
  // The return wall is only as tall as the stairs it carries. Its
  // sloping stone cap stays below the view to the landing and door.
  face((side+head)/2,stairFoot)
  masonry(0,.033,head-side,top-low,low,.872)
  stone(head,turn,north,upperZ-1.298,top)
  face((turn+head)/2,upperZ-1.299)
  masonry(0,.033,turn-head,top-low,low)
  for(let j=0;j<6;j++){
    const width=(turn-head)/6,u=turn-(j+.5)*width,h=middle+(top-middle)*(j+1)/6
    face(u,second)
    masonry(0,.024,width,h-low,low,.902)
  }
  face(0,0)
  const dy=top-middle,dx=turn-head
  box(0xab9989,(turn+head)/2,(middle+top)/2+.162,second,Math.hypot(dx,dy)+.084,
    .181,.332,plaster,0,-Math.atan2(dy,dx),true)
  box(0x9c9081,(side+head)/2,top+.087,stairFoot,head-side+.074,.166,.31,plaster,0,0,true)
  // A narrow flight against the left wall gives access to the timber
  // floor. The upper gallery stops short of the tall stone landing.
  planks(west,east,lip,south,loft)
  planks(side,turn,shelf,lip,loft)
  face(side,(lip+stairFoot)/2,half)
  masonry(0,.017,lip-stairFoot,loft-low-.075,low)
  face(0,0)
  // Dark corner posts and inset screens leave the garden and alley
  // windows on adjacent walls. The two cliff faces stay completely blind.
  facade(x,south,0,w,low,loft,[[door-x,2.469,low,3.614]])
  facade(x,south,0,w,loft,cap,[[-.946,4.463,4.712,7.24]])
  facade(west,z,-half,d,low,cap,[[exit-z,2.207,top,5.413],[-4.139-z,2.679,4.67,7.278]])
  facade(east,z,half,d,low,cap)
  facade(x,north,pi,w,low,cap)
  for(const [a,b,W,yaw] of [[x,north,w,pi],[east,z,d,half],[west,z,d,-half]]){
    face(a,b,yaw)
    masonry(0,.04,W,7.93,-7.081,1.857)
    box(slate,0,.669,.06,W+.039,.281,.156,plaster)
  }
  face(x,north,pi)
  box(brown,0,4.182,.073,w+.171,.236,.301)
  for(let j=-1;j<=1;j++){
    const u=j*2.741
    box(0x403537,u,6.959,.144,2.372,.728,.075)
    for(let k=-7;k<=7;k++)box(oak,u+k*.154,6.96,.214,.047,.711,.083)
    for(const y of [6.57,7.34])box(brown,u,y,.207,2.461,.081,.125)
  }
  face(0,0)
  for(const [a,b,W,D] of [[(side+turn)/2,shelf,turn-side,.106],[turn,(shelf+lip)/2,.106,lip-shelf],
    [side,(shelf+lip)/2,.106,lip-shelf],[(turn+east)/2,lip,east-turn,.106]]){
    for(const h of [loft-.103,loft+.291,loft+.672])box(brown,a,h,b,W,.11,D)
    wall(a,b,W,D,loft+.746,loft)
    const n=Math.ceil(Math.max(W,D)/1.2)
    for(let i=0;i<=n;i++)
      box(oak,a+(W>D?W:0)*(i/n-.5),loft+.334,b+(W>D?0:D)*(i/n-.5),.125,.738,.125)
  }
  for(let i=0;i<3;i++){
    const u=28.975+i*.699
    box(0x704934,u,1.225,-5.277,.694,.135,.461)
    for(const k of [-1,1])box(oak,u+.255*k,1.039,-5.28,.067,.347,.322)
  }
  const bronze=0xc18c54
  for(const [a,b,Y] of [[30.982,-5.615,low],[26.97,-9.723,top]]){
    const jar=[0,.075,.271,.439,.51,.579].map((v,i)=>new T.Vector2([.19,.222,.271,.214,.127,.169][i],v))
    add(new T.LatheGeometry(jar,20).translate(a,Y,b),bronze,metal)
    beam(0x60513d,[a,Y+.578,b],[a,Y+.624,b],.168,metal)
  }
  face(0,0)
  for(const v of [-9.33,-7.64,-5.94,-4.21,-2.68])box(oak,x,7.862,v,w,.195,.167)
  for(const [a,b,h] of [[door,-3.633,3.947],[31.278,-7.986,7.62],[30.194,-4.764,3.947]]){
    box(oak,a,h+.041,b,.689,.117,.681)
    box(0xffeac4,a,h-.029,b,.534,.064,.548,new T.MeshBasicMaterial({vertexColors:true}))
    glow(a,h-.15,b,2.67,0xffca75,.282)
  }
  pendant(29.214,6.941,-3.687)
  face(0,0)
  box(0x553930,x,8.103,z,w+.142,.219,d+.141)
  wall(x,z,w+.142,d+.141,8.21,7.989)
  const A=w/2+.87,B=d/2+.88
  roof(x,z,A,B,8.206,1.816,brown,teak,true)
  for(let i=0;i<9;i++){
    const p=i/9,shrink=1.64*Math.min(A,B)*p
    solid(x,z,2*A-shrink,2*B-shrink,8.309+1.816*p*(.52+.48*p),7.988,true)
  }
  t.batch('临崖窗楼与石砌折梯')
}
