import {lane} from './hanamura-layout.js'

// The rear door faces -Z, so the garden is on the left when seen from
// the valley. The stairs run along the cliff, not out over the edge.
export function gardenLink(t,solid){
  const {face,box,beam,slab,masonry,roof,plaster,metal,timber}=t
  const low=.04,door=.86,west=2.75,cx=-2.7,front=-12.68,back=-10.3
  const base=0xc3bdb8,cap=0xe5d6c6,brass=0xc7a164,rail=0x829091,iron=0x443c39
  const stones=[0xdac8b8,0xd8c1ad,0xc9b8ae,0xe1cdbc]
  face(0,0)
  function paving(l,r,a,b,y){
    const w=r-l,d=b-a,n=Math.ceil(w/1.18),m=Math.ceil(d/.84)
    slab((l+r)/2,(y-.41)/2,(a+b)/2,w,y+.25,d,base)
    solid((l+r)/2,(a+b)/2,w,d,y,0,true)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      slab(l+(i+.5)*w/n,y-.044,a+(j+.5)*d/m,w/n-.009,.088,d/m-.009,stones[(i*3+j)%4])
    }
  }
  // Treads and blocking volumes share the same interval along each run.
  function flight(x,z,dx,dz,w,top,bottom,n){
    const side=dx!==0,step=(top-bottom)/n,tread=Math.hypot(dx,dz)/n
    const W=side?tread:w,D=side?w:tread
    for(let i=0;i<n;i++){
      const a=(i+.5)/n,u=x+dx*a,v=z+dz*a,y=top-step*(i+1)
      box(i%3?0xc9b5a7:0xc0aea3,u,y/2-.11,v,W,y+.22,D,plaster)
      box(cap,u,y-.033,v,W+.017,.066,D+.017,plaster,0,0,true)
      solid(u,v,W,D,y,0,true)
    }
  }
  function parapet(x,z,y,X,Z,Y=y,start=true){
    const dx=X-x,dz=Z-z,dy=Y-y,length=Math.hypot(dx,dz),n=Math.ceil(length/1.74)
    const side=dx!==0
    face((x+X)/2,(z+Z)/2,-Math.atan2(dz,dx))
    const pitch=Math.atan2(dy,length),span=Math.hypot(length,dy)
    box(cap,0,(y+Y)/2-.025,0,span+.09,.17,.284,plaster,0,pitch,true)
    for(const h of [.27,.562]){
      box(rail,0,(y+Y)/2+h,0,span,.067,.083,metal,0,pitch)
      box(brass,0,(y+Y)/2+h+.035,0,span,.019,.087,metal,0,pitch)
    }
    face(0,0)
    for(let i=0;i<=n;i++){
      const a=i/n,u=x+dx*a,v=z+dz*a,h=y+dy*a
      if(i){
        const w=length/n
        solid(u-dx/(2*n),v-dz/(2*n),side?w:.14,side?.14:w,Math.max(h,h-dy/n)+.65,0,false)
      }
      if(!i&&!start)continue
      box(rail,u,h+.345,v,.126,.69,.126,metal,0,0,true)
      for(const d of [.101,.639])box(brass,u,h+d,v,.155,.055,.155,metal)
      beam(iron,[u,h+.673,v],[u,h+.756,v],.076,metal,8)
      beam(brass,[u,h+.75,v],[u,h+.8,v],.048,metal,8)
    }
  }
  // One continuous stone foundation. The coping follows the rake of
  // each stair and hides the ends of the individual risers.
  slab(-3.69,-9.98,-11.37,13.62,19.86,2.58,0x9b9291)
  for(let i=0;i<7;i++)slab(-9.52+i*1.94,-5.54,-12.655,1.93,11,.10,0xe0dedf)
  paving(cx-2.4,cx+2.4,front,back,door)
  slab(cx,.33,-12.63,4.81,.85,.157,0xe0dedf)
  parapet(cx-2.4,-12.55,door,cx+2.4,-12.55)
  for(const s of [-1,1]){
    const x=cx+s*2.4
    flight(x,-11.49,s*2.52,0,2.38,door,low,7)
    parapet(x,-12.55,door,x+s*2.52,-12.55,low,false)
    box(0xe0dedf,x+s*1.26,-.12,-12.63,2.65,1,.163,plaster,0,-s*Math.atan2(door-low,2.52))
  }
  // To the west, the lower door sits in the retaining wall below
  // a raised outlook. The upper terrace has its own access from A.
  paving(-10.5,-7.62,front,back,low)
  parapet(-7.62,-12.55,low,-10.48,-12.55,low,false)
  flight(-9.425,-8.38,0,-1.92,2.15,door,low,5)
  paving(-10.5,-8.35,-8.38,-7,door)
  paving(-17.14,-10.5,-7.74,-7,door)
  paving(-17.14,-10.5,front,-7.74,west)
  flight(-12.25,-7.74,0,2.94,2.69,west,door,10)
  parapet(-10.62,-12.54,west,-17,-12.54)
  parapet(-17,-12.54,west,-17,-7.88,west,false)
  parapet(-10.62,-12.54,west,-10.62,-7.87,west,false)
  face(-13.82,front,Math.PI)
  slab(0,-6.78,-2.48,6.64,18.60,4.92,0xa99c95)
  slab(0,-.31,0,6.58,5.65,.11,0xe0cebc)
  for(let i=0;i<11;i++){
    const y=2.25-i*.627
    slab(3.02+i*.072,y,.04,.654,.61,.282,stones[i%4])
  }
  face(-10.5,-11.39,Math.PI/2)
  box(0x54362a,0,1.18,.039,1.89,2.3,.13)
  for(let i=-4;i<=4;i++)box(0x875839,i*.194,1.18,.12,.184,2.11,.04)
  for(const y of [.29,1.97])box(0x4b3428,0,y,.155,1.85,.097,.051)
  for(const s of [-1,1])box(0x865337,s*.92,1.18,.18,.124,2.38,.108,timber,0,0,true)
  face(-15.35,-7.74)
  masonry(0,.018,3.56,2.55)
  face(0,0)
  // Two runs of white plaster boundary, with charcoal tile caps.
  function wall(x,z,w,y,top){
    slab(x,(y+top)/2,z,w,top-y,.316,0xffead2)
    box(0x634032,x,top,z,w,.155,.408)
    solid(x,z,w,.354,top+.4,0,false)
    roof(x,z,w/2+.08,.425,top+.161,.228,0x4e4444,0x716061,false)
    face(0,0)
  }
  wall(-15,-7.94,2.54,west,4.73)
  wall(-16.59,-7.94,.68,west,5.52)

  // Low stone lane from the bell. The flight on the right climbs back
  // toward +Z to the existing timber deck, beside the open west doorway.
  paving(2.22,3.12,front,back,low)
  paving(3.12,10,-14.72,-10.3,low)
  paving(4.51,10,-10.3,-6.98,low)
  parapet(2.22,-12.55,low,3.20,-12.55,low,false)
  slab(6.56,-8.1,-12.46,6.88,16,4.521,0x97898b)
  wall(6.53,-14.65,6.96,-4.2,3.23)
  face(3.22,-13.58,Math.PI/2)
  slab(0,-.524,0,2.22,6.22,.429,0xffead2)
  solid(3.22,-13.58,.449,2.22,2.67,0,false)
  roof(3.22,-13.58,.45,1.305,2.66,.257,0x4e4444,0x716061,false)
  // Skirt the elevated walk with slats; end it at the stair stringer.
  face(0,0)
  for(let i=0;i<19;i++)box(0x805237,4.62+i*.182,.355,-7.003,.117,.71,.108)
  for(const y of [.122,.633])box(0x6f462d,6.215,y,-7.053,3.375,.114,.15)
  solid(6.215,-7.003,3.38,.162,.86,0,false)
  for(let i=0;i<6;i++){
    const y=low+(door-low)*(i+1)/6,z=-9.38+(i+.5)*.413
    box(0x694333,8.93,y/2,z,2.058,y,.413)
    box(0xbf8653,8.93,y-.035,z,2.128,.07,.426,timber,0,0,true)
    solid(8.93,z,2.13,.413,y,0,true)
  }
  for(const x of [7.909,9.95]){
    beam(0x8f603b,[x,.145,-9.432],[x,.986,-6.934],.093,timber,5)
    for(let i=0;i<9;i++)box(0x845234,x,.193+i*.043,-9.224+.276*i,.078,.25+i*.083,.082)
  }

  // White garden wall with a real break under its tiled gate. The path
  // beyond is stone, at the foot of both houses, and ends at the ravine.
  const gateX=10,gateZ=-11.919,halfW=1.49
  for(const [a,b] of [[-14.74,gateZ-halfW],[gateZ+halfW,-9.98]]){
    const z=(a+b)/2
    slab(gateX,1.776,z,.438,3.63,b-a,0xe2cbb1)
    solid(gateX,z,.438,b-a,3.789,0,false)
  }
  face(gateX,gateZ,-Math.PI/2)
  for(const s of [-1,1]){
    const u=s*halfW
    for(const [y,w,h,c] of [[1.825,.483,3.69,0xf0dfc6],[.32,.551,.641,base],[3.278,.552,.372,0xcdbba7]]){
      box(c,u,y,0,w,h,w,plaster,0,0,true)
    }
    box(0x79503a,u-s*.233,1.569,.086,.177,3.141,.351)
    solid(gateX,gateZ+u,.51,.688,4.045,0,false)
  }
  for(const y of [2.97,3.406,3.698])box(0x75442b,0,y,0,4.711,.182,.466)
  for(let i=-6;i<=6;i++)box(0x915e3c,i*.337,3.373,0,.159,.533,.794)
  solid(gateX,gateZ,.458,4.75,4.161,2.878,false)
  roof(gateX,gateZ,.914,2.651,3.807,.582,0x603d2f,0x8d6851,false)
  face(0,0)
  paving(10,14.02,-14.72,-10.26,low)
  flight(15.82,-12.49,-1.8,0,4.46,door,low,5)
  paving(15.82,26.38,-14.72,-10.26,door)
  slab(18.19,-31.598,-12.49,16.38,63,4.46,0x84797e)
  wall(13.2,-14.65,6.36,-4.4,3.778)
  wall(20.61,-14.65,8.46,-3.7,2.861)
  parapet(24.85,-14.535,door,26.26,-14.535)
  const riseStart=lane.rear-2.893
  parapet(26.26,-14.535,door,26.26,riseStart,door,false)
  parapet(26.26,riseStart,door,26.26,lane.rear,lane.top,false)
  for(const x of [3.31,10,16.38,24.584]){
    const top=x===16.38?4.49:x===24.584?3.38:3.971
    slab(x,(top-4)/2,-14.645,.591,top+4,.651,0xe6d3bc)
    roof(x,-14.645,.749,.738,top+.041,.44,0x67433a,0x836656,false)
    solid(x,-14.645,.64,.69,top+.55,0,false)
  }
  // A stone bench sits against the north wall. Its lower edge stops well
  // before the mouth of the narrow passage, leaving room to turn south.
  face(0,0)
  for(const x of [17.21,19.83]){
    for(const s of [-1,1])box(0x785441,x+s*.926,1.105,-10.777,.135,.52,.525)
    for(let i=-1;i<=1;i++)box(0xa47353,x,1.388,-10.767+.188*i,2.394,.122,.174,timber,0,0,true)
    solid(x,-10.777,2.38,.569,1.447,door,true)
  }
  for(const x of [12.81,21.51]){
    for(let j=0;j<7;j++){
      const z=-10.49-.231*Math.sin(j*1.24)
      box(j%2?0x858547:0x636b35,x+.123*(j-3),x<14?.04:.846,z,.36,.06,.258,plaster,0,j*.018,true)
    }
  }
}
