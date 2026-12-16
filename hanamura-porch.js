import {woodRun} from './hanamura-trench.js'
import {nave,cliff,plankEnd} from './hanamura-layout.js'
import * as T from 'three'

// Two timber landings serve the cliff stairs, gallery and side entrances.
export function cliffPorch(t,solid,{lamp,pool,floor}){
  const {face,box,beam,curve,add,slab,roof,metal,timber}=t
  const {foot,deck,landing,abutment}=cliff,ledge=nave.high,ink=0x39363a,gold=0xc19357,oak=0x795749,cedar=0xa87550
  face(0,0)
  function post(x,z,lo,hi,r=.21){
    beam(ink,[x,lo,z],[x,hi,z],r,timber,16)
    for(const [dy,R,H,c] of [[lo,1.15,.19,gold],[lo+.19,1.07,.04,ink],[hi-.66,1.14,.07,gold],[hi-.54,1.4,.15,ink]]){
      beam(c,[x,dy,z],[x,dy+H,z],r*R,metal,16)
    }
    for(let i=0;i<3;i++){
      const k=.59+i*.21
      box(i===1?gold:oak,x,hi-.38+.155*i,z,k,.142,k,timber,0,0,true)
    }
    solid(x,z,2*r,2*r,hi,lo,false)
  }
  function fence(x0,z0,x1,z1,y,dy=0){
    const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.92)
    const p=(u,h)=>[x0+u*(x1-x0),y+u*dy+h,z0+u*(z1-z0)]
    for(let i=0;i<=n;i++){
      const u=i/n,[x,b,z]=p(u,0)
      beam(0x6a6558,p(u,0),p(u,.87),.091,metal)
      beam(gold,p(u,.81),p(u,.89),.104,metal)
      beam(ink,p(u,.89),p(u,.97),.078,metal)
      add(new T.SphereGeometry(.072,10,6).translate(x,b+1,z),ink,metal)
    }
    for(const h of [.23,.52,.78])beam(h===.78?0xb09062:0x575040,p(0,h),p(1,h),h===.78?.057:.04,metal)
    solid((x0+x1)/2,(z0+z1)/2,Math.abs(x1-x0)+.105,Math.abs(z1-z0)+.105,y+dy+.91,y,false)
  }
  // The end grain of each board is cut on the diagonal of the
  // house. No stone sill projects beyond the end of the wood.
  const {tunnel:[l,r],upper:[ul,ur],sill}=cliff
  const toe=-18.4
  slab(63.684,toe-26.793,-12.194,15.98,54,8.471,0x585261)
  // In these coordinates the wall lies at u+v=constant. Use a few
  // parallel strips for collision. Their overlap is buried in the plaster.
  function mitre(v0,v1,lo,hi,material,colour,n,walk,gap=0){
    const d=(v1-v0)/n
    for(let j=0;j<n;j++){
      const a=v0+d*j,b=a+d,u=plankEnd(b)-.016
      const mesh=new T.BoxGeometry(1,hi-lo,d-gap),p=mesh.attributes.position
      for(let k=0;k<p.count;k++){
        const v=(a+b)/2+p.getZ(k)
        p.setXYZ(k,p.getX(k)>0?abutment:plankEnd(v)-.019,p.getY(k)+(lo+hi)/2,v)
      }
      mesh.computeVertexNormals()
      add(mesh,colour,material)
      solid((abutment+u)/2,(a+b)/2,abutment-u,d,hi,lo,walk)
    }
  }
  const endZ=-10.974
  mitre(-13,endZ,foot-.351,foot-.098,timber,oak,9,false)
  mitre(-13,endZ,foot-.098,foot,timber,0xb2744b,11,true,.006)
  floor(abutment,l,-13,endZ,foot,foot-.377)
  // The new return has the same joint as the boards below it. It seals
  // the corner between the house and the timber screen at the stair.
  mitre(endZ,-8,-20,0,t.plaster,0x72687a,16,false)
  mitre(endZ,-8,0,9.591,t.plaster,0xe2c3a8,20,false)
  for(const v of [endZ,-8]){
    const a=plankEnd(v),u=(a+abutment)/2,w=abutment-a
    const dz=v===endZ?-.05:.05
    for(const y of [.213,foot-.164,5.734,9.416])box(ink,u,y,v+dz,w+.071,.204,.174)
    const n=Math.ceil(w/2.405)
    for(let j=0;j<=n;j++){
      const x=a+w*j/n
      box(oak,x,4.81,v+dz,.183,9.633,.172)
      if(v===endZ)beam(oak,[x,toe,v],[x,foot,v],.184,timber,10)
    }
    for(let j=0;j<n;j++){
      const x=a+w*(j+.5)/n
      box(0x3b2e2b,x,7.868,v+2*dz,w/n-.486,.814,.064)
      for(let k=-4;k<=4;k++)box(ink,x+k*(w/n-.5)/8,7.868,v+2.7*dz,.064,.822,.067)
    }
  }
  for(const v of [-12.811,-11.164]){
    const x=plankEnd(v)+.222
    beam(oak,[x,toe,v],[x,foot-.193,v],.169,timber,12)
    for(let y=foot-.51;y>toe;y-=3.67){
      box(oak,(x+56.1)/2,y,v,56.1-x+.146,.208,.211)
      beam(oak,[x,y-2.684,v],[56.1,y,v],.11,timber,8)
    }
  }
  for(const z of [-12.789,-11.187]){
    beam(oak,[56.102,toe,z],[56.102,foot-.276,z],.184,timber,12)
    for(let y=foot-.574;y>toe;y-=3.67){
      box(ink,57.281,y,z,2.865,.233,.214)
      beam(oak,[56.102,y-1.891,z],[58.204,y,z],.122,timber,8)
    }
  }
  for(let y=foot-.55;y>toe;y-=3.67)box(oak,56.102,y,-11.972,.222,.217,2.062)
  fence(plankEnd(-12.88)+.055,-12.88,58.33,-12.88,foot)
  // Keep the underground flight clear below the covered landing.
  floor(l,63.856,-13,-10.974,foot,foot-.377)
  floor(58.2,63.856,-16.35,-13,foot,foot-.377)
  floor(r,63.856,-10.974,-8,foot,foot-.377)
  floor(63.856,71.5,-16.35,-8,deck,deck-.419)
  woodRun(t,solid,61.187,-13.849,63.856,-13.849,3.578,foot,deck,9)
  for(const x of [l-.06,r+.06]){
    slab(x,3.944,-9.518,.17,3.292,2.827,0x805442)
    solid(x,-9.518,.17,2.827,landing-.196,foot-.15,false)
    post(x,-10.946,foot,landing-.147,.119)
  }
  for(const [a,b] of [[55.88,l],[r,62.188]]){
    box(0x573830,(a+b)/2,(foot+landing)/2,-10.942,b-a,landing-foot,.137)
    for(let i=0;i<8;i++)box(i%2?oak:cedar,a+(i+.5)*(b-a)/8,(foot+landing)/2,-11.037,
      (b-a)/8-.012,landing-foot,.085)
    solid((a+b)/2,-10.961,b-a,.195,landing-.092,foot,false)
  }
  box(oak,59.017,landing-.222,-10.998,6.264,.258,.291)
  box(ink,59.017,landing-.083,-11.044,6.488,.117,.397)
  for(const h of [.249,.68,1.093])box(ink,63.782,foot+h,-11.962,.184,.141,8.166)
  for(let j=0;j<20;j++){
    const z=-15.884+j*.385
    box(oak,63.711,(foot+deck-.149)/2,z,.136,deck-foot-.154,.135)
  }
  solid(63.782,-12.106,.16,8.07,deck-.414,foot,false)
  fence(58.33,-12.88,58.33,-16.16,foot)
  fence(58.33,-16.16,63.855,-16.16,foot)
  fence(63.856,-16.16,71.31,-16.16,deck)
  fence(71.31,-16.16,71.31,-8.31,deck)
  for(const x of [58.58,60.6,63.57,66.05,68.56,71.05]){
    const h=x<63.86?foot:deck
    for(const z of [-15.98,-12.9,-8.71]){
      if(x<61.96&&z>-10.98)continue
      beam(0x574037,[x,toe,z],[x,h-.429,z],.194,timber,12)
      for(let y=h-1;y>toe;y-=3.67)box(ink,x,y,z,2.65,.22,.25)
    }
    // At the lower portal the joists end against the outer frame,
    // before the rising stair. Carry the side joists all the way back.
    const end=x<61.96?-11.125:-8.275
    for(let y=h-.81;y>toe;y-=3.67)box(oak,x,y,(-16.405+end)/2,.19,.26,end+16.405)
  }
  for(let y=foot-1.5;y>toe+3.4;y-=3.67){
    for(const x of [58.58,63.57,71.05]){
      beam(0x6f4732,[x,y,-12.9],[x,y-3.53,-15.98],.119,timber,8)
      beam(0x624330,[x+.058,y-3.53,-12.9],[x+.058,y,-15.98],.108,timber,8)
    }
  }
  // From the colonnade a narrow stair climbs in the opposite direction
  // to the large flight. Turn left on reaching the high wooden landing.
  const out=-12.932,cap=9.801,door=(ul+ur)/2,doorW=ur-ul
  const corner=61.561
  floor(abutment,corner,out,-8,landing,landing-.222)
  floor(corner,62.188,-11.536,-8,landing,landing-.222)
  woodRun(t,solid,64.847,-9.677,62.188,-9.677,2.468,deck,landing,9)
  woodRun(t,solid,door,sill,door,-8.38,doorW-.201,landing,ledge,7,false)
  // Enclose the short stair on both sides. The transom belongs at the
  // foot of these steps. It lines up with the long wall on the landing.
  const boards=(a,b,z,y,h,n)=>{
    const u=(a+b)/2
    box(oak,u,(y+h)/2,z,b-a,h-y,.141)
    for(let i=0;i<n;i++)box(i%3?0x9f7150:0x96664b,a+(i+.5)*(b-a)/n,(y+h)/2,z-.076,
      (b-a)/n-.007,h-y,.041)
    solid(u,z,b-a,.178,h,y,false)
    for(const Y of [y+.074,h-.119])box(ink,u,Y,z-.085,b-a,.124,.127)
  }
  for(const x of [ul,ur]){
    const u=x+(x<door?-.064:.064)
    const depth=-8.279-sill
    box(oak,u,(landing+10.58)/2,sill+depth/2,.146,10.58-landing,depth)
    solid(u,sill+depth/2,.143,depth,10.58,landing,false)
    for(let i=0;i<10;i++)box(i%2?0x946042:0x8e5d42,x,(landing+10.58)/2,
      sill+(i+.5)*depth/10,.062,10.58-landing,depth/10-.007)
    box(ink,x,7.355,sill-.045,.159,3.105,.246)
    box(cedar,x,7.37,sill-.181,.049,3.061,.031)
    solid(x,sill,.17,.279,8.88,landing,false)
  }
  boards(55.89,ul,sill,landing,cap,3)
  boards(ur,59.816,sill,landing,cap,2)
  box(oak,59.636,(cap+landing)/2,-9.374,.359,cap-landing,2.137)
  solid(59.636,-9.374,.359,2.137,cap,landing,false)
  boards(ul,ur,sill,8.927,cap,14)
  box(ink,door,8.926,sill-.081,doorW+.426,.206,.32)
  box(cedar,door,8.842,sill-.091,doorW-.143,.04,.19)
  const rise=10.644-cap,depth=-8.33-sill
  box(0x81543d,door,(10.644+cap)/2,sill+depth/2,doorW+.3,.151,Math.hypot(depth,rise),
    timber,-Math.atan2(rise,depth))
  for(let i=0;i<5;i++)box(oak,door,cap-.127+i*rise/4,sill+i*depth/4,doorW,.148,.119)
  // Seal the strip between the canopy and the inner raked ceiling.
  box(ink,door,10.187,-8.364,doorW+.111,.814,.322)
  solid(door,-8.364,doorW+.111,.322,10.594,9.78,false)
  box(cedar,door,9.795,-8.313,doorW+.157,.119,.349)
  // A bench and basket at the closed end. There is clear floor between
  // the bench, doorway and balustrade; the stair does not run into a rail.
  box(oak,55.972,(cap+landing)/2,-10.586,.226,cap-landing,4.768)
  solid(55.972,-10.586,.226,4.768,cap,landing,false)
  for(let i=0;i<20;i++)box(i%2?0xaf825f:0x996f54,56.096,(cap+landing)/2,
    out+.117+i*.233,.069,cap-landing,.226)
  for(const z of [-12.817,-10.43,-8.592])post(56.164,z,landing,cap,.112)
  box(ink,56.411,landing+.399,-11.756,.421,.118,1.496)
  solid(56.411,-11.756,.421,1.496,landing+.477,landing,true)
  for(const z of [-12.32,-11.19])box(oak,56.411,landing+.188,z,.338,.372,.102)
  box(cedar,56.411,landing+.464,-11.761,.448,.048,1.523)
  beam(oak,[56.471,landing,-10.805],[56.471,landing+.296,-10.805],.176,timber,12)
  for(const h of [.068,.249])beam(gold,[56.471,landing+h,-10.805],[56.471,landing+h+.023,-10.805],.182,metal,12)
  // The long stair is separated from the lockers by full timber boards.
  // A lower screen on the cliff side continues ABOVE the upper treads.
  boards(59.391,65.132,-8.458,landing-.176,cap,25)
  boards(61.004,64.823,-8.461,deck,landing-.176,16)
  boards(corner,64.216,-11.279,foot,7.06,15)
  box(ink,62.889,7.077,-11.279,2.876,.144,.253)
  box(cedar,62.889,7.155,-11.279,2.872,.036,.241)
  for(const x of [corner+.048,64.174])box(oak,x,5.001,-11.218,.145,4.143,.193)
  box(oak,corner+.055,6.428,-12.058,.167,1.207,1.731)
  solid(corner+.055,-12.058,.156,1.731,7.032,landing,false)
  box(ink,corner+.052,7.071,-12.058,.209,.124,1.763)
  boards(abutment,corner+.044,out+.098,landing,landing+.978,22)
  box(cedar,58.725,landing+1.023,out+.098,5.809,.102,.271)
  for(const z of [out+.077,-10.568])box(ink,59.81,cap-.216,z,8.055,.293,.26)
  for(let i=0;i<7;i++)box(ink,56.049+i*1.309,cap-.226,-11.721,.141,.169,2.637)
  box(0xb78c6c,59.808,cap-.023,-11.756,8.215,.218,2.768)
  solid(59.808,-11.756,8.215,2.768,cap+.091,cap-.326,true)
  box(oak,61.606,cap-.023,-9.372,4.618,.218,2.236)
  solid(61.606,-9.372,4.618,2.236,cap+.091,cap-.135,true)
  for(let j=0;j<21;j++)box(oak,55.653+j*.386,cap-.017,-12.919,.123,.149,1.027)
  // The same roof covers the mitred return and the two timber levels.
  mitre(-12.932,-8,cap-.21,cap+.069,timber,oak,26,true)
  roof(57.033,-10.847,7.589,3.214,cap+.228,1.51,oak,gold,false)
  solid(57.033,-10.847,15.123,6.348,cap+.314,cap-.034,true)
  face(0,0)
  pool(57.956,landing,-11.741,2.889,2.334)
  box(oak,58.733,landing-.114,out,5.814,.221,.191)
  box(0xd49a63,58.733,landing+.014,out,5.823,.051,.2)
  for(const x of [60.301,60.973]){
    const z=-11.356
    beam(oak,[x,foot,z],[x,foot+.41,z],.267,timber,11)
    for(const h of [.094,.358])beam(gold,[x,foot+h,z],[x,foot+h+.047,z],.287,metal,11)
    solid(x,z,.551,.551,foot+.418,foot,true)
  }
  // The far end of the colonnade looks out past the last bay. The
  // short return is inset from the rail so the skyline stays visible.
  slab(71.47,1.14,-9.31,.34,13.9,2.145,0xc2a586)
  solid(71.47,-9.31,.34,2.145,8.09,deck,false)
  for(const z of [-10.491,-8.6])post(71.13,z,deck,8.27,.165)
  for(const y of [deck+.31,deck+3.3])box(oak,71.21,y,-9.31,.25,.16,2.145)
  for(const x of [63.75,66.12,68.49,70.86])post(x,-15.87,deck,8.27,.224)
  for(const x of [65.067,68.011])post(x,-8.73,deck,8.27)
  box(ink,67.29,8.29,-15.87,8.64,.36,.54)
  box(gold,67.29,8.11,-16.134,8.62,.047,.044,metal)
  // End the rafters inside the thickness of the side wall at z=-8.38.
  for(let i=0;i<28;i++)box(cedar,62.94+i*.321,8.52,-12.51,.134,.21,8.67)
  roof(67.27,-12.912,5.32,4.317,8.72,2.93,oak,gold)
  for(let i=0;i<5;i++){
    const q=i/5,depth=q*3.65
    solid(67.27,-12.7,10.22-2*depth,8.53-2*depth,
      8.96+2.93*q*(.52+.48*q),8.43,true)
  }
  face(0,0)
  // Projecting triangular gable, brass ridge tips and a shaded side door.
  for(let i=-18;i<=18;i++){
    const a=Math.abs(i)/18,y=11.79-2.86*(1.32*a-.32*a*a),x=67.27+i*.212
    slab(x,(y+8.79)/2,-16.63,.216,y-8.79,.27,0xf4e4c9)
    beam(0x454554,[x,y,-17.06],[x,y,-13.37],.119,metal,10)
  }
  for(const s of [-1,1]){
    const p=Array.from({length:10},(_,i)=>[67.27+s*i*.437,11.79-2.86*(1.32*i/9-.32*(i/9)**2),-17.09])
    curve(0x383444,p,.162,metal,28)
    curve(gold,p.map(([x,y,z])=>[x,y-.16,z]),.055,metal,28)
    box(oak,66.515+1.368*s,5.555,-8.464,.212,2.733,.205)
  }
  box(ink,66.515,6.993,-8.563,3.334,.277,.461)
  for(const x of [65.777,69.776]){
    lamp(x,7.434,-9.295,.677)
    pool(x,deck,-9.501,2.83,2.9)
  }
  // The little shoe shelves stand between the two doors.
  const {sideDoor,doorWidth}=cliff
  box(ink,sideDoor,6.988,-8.542,doorWidth+.371,.27,.412)
  box(cedar,sideDoor,6.872,-8.747,doorWidth+.326,.051,.047)
  box(oak,sideDoor-doorWidth/2,5.553,-8.485,.18,2.631,.185)
  for(const z of [-8.633,-8.11])box(gold,sideDoor,deck+.007,z,doorWidth-.17,.019,.046,metal)
  for(const x of [68.184,68.648]){
    box(ink,x,4.969,-8.624,.445,1.446,.298)
    for(let j=0;j<6;j++)box(cedar,x,4.313+j*.254,-8.798,.443,.054,.191)
    for(const q of [-.219,0,.219])box(oak,x+q,4.978,-8.825,.041,1.402,.105)
  }
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const x=68.103+(i%3)*.146+Math.floor(i/3)*.46,y=4.38+j*.251
    box(j%2?0xa34735:0x783439,x,y,-8.814,.149,.091,.186,timber,0,0,true)
  }
  for(const s of [-1,1]){
    const arc=[0,.3,.7,.88,1.16].map((q,i)=>[sideDoor+s*q,7.625-[0,.076,.296,.406,.343][i],-8.597])
    curve(ink,arc,.146,metal,13)
    curve(gold,arc.map(([x,y,z])=>[x,y-.117,z-.073]),.039,metal,13)
  }
  // The distant perimeter is below the playable timber decks. Its
  // tiled ridge is visible through the landing door, with the skyline
  // beyond. It is on the far cliff, outside the bounds of the map.
  const far=-27.462
  slab(60.4,-15.732,far,30.43,35.741,1.124,0x726678)
  slab(60.4,3.552,far,30.43,2.858,.824,0xd2bca5)
  box(ink,60.4,5.018,far,30.477,.29,1.024)
  for(let i=0;i<4;i++){
    roof(48.928+i*7.63,far,3.925,.839,5.191,.488,oak,cedar,false)
    face(0,0)
  }
  for(const x of [48.892,58.081,70.523]){
    slab(x,2.942,far,2.319,4.644,2.333,0xd6bea4)
    box(ink,x,5.294,far,2.44,.254,2.472)
    roof(x,far,1.753,1.713,5.426,1.127,ink,cedar,true)
    face(0,0)
    beam(gold,[x,6.518,far],[x,6.894,far],.097,metal,10)
  }
  for(let i=0;i<20;i++){
    const top=4.269+Math.sin(i*14.04)*3.992+Math.cos(i*.92)*1.949
    const x=32+i*3.534,z=far-13.848-Math.sin(i*11.92)*4.459
    slab(x,top-15,z,3.829,30,3.716,i%2?0x9494b5:0xa4acc6)
    slab(x-.167,top+.409,z,2.523,.81,1.812,0x8a94b6)
    const glass=0x6d7c96
    for(let j=0;j<11;j++){
      const y=top-.733-j*1.264
      slab(x,y,z+1.862,3.15,.584,.034,glass)
      for(const s of [-1,1])slab(x+s*1.914,y,z,.035,.584,3.127,glass)
    }
    for(const s of [-1,1])slab(x+s*.67,top-7,z+1.889,.051,13.68,.04,0xb7bbca)
    slab(x,top-.029,z,3.925,.172,3.833,0xb0b1c2)
  }
}
