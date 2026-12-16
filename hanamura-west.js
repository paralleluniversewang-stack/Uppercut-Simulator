const pi=Math.PI, h=.86, deck=2.9
const red=0xc1472f, dark=0x8c3023, light=0xe3653e, paper=0xffebd4
const cedar=0xa26943, bark=0x73432e, iron=0x352428, cap=0x555c6e

// An open apron faces the courtyard. Its two staircases land on the
// gate gallery to the south and the lower cliff walk to the north.
export function westBalcony(tools,solid){
  const {box,beam,face,roof,masonry,plaster,timber,basic,terrace,rail,stairs,post,band,slab}=tools
  terrace(-10.6,4.49,4.11,9.11,deck)
  face(-8.65,4.49,pi/2)
  masonry(0,-.04,9.17,2.58)
  band(0,2.66,9.29,red,.06)
  box(light,0,2.81,.158,9.35,.074,.16)
  box(dark,0,2.51,.089,9.28,.091,.213)
  for(const x of [-4.44,-1.56,1.47,4.51]){
    post(x,.06,0,deck,red,.222)
    box(dark,x,2.58,.128,.287,.201,.221)
    box(red,x,2.786,.126,.325,.186,.316)
    box(light,x,2.884,.126,.35,.044,.34)
    solid(-8.54,4.49-x,.32,.26,deck,0,true)
  }
  // Return walls close the exposed ends underneath the boards.
  for(const side of [-1,1]){
    face(-10.61,4.49+side*4.54,side>0?0:pi)
    masonry(0,-.065,4.05,2.58)
    band(0,2.66,4.19,red,.04)
    box(light,0,2.81,.145,4.21,.074,.167)
    for(const x of [-1.91,0,1.91])post(x,.05,0,deck,red,.206)
  }

  // Slightly staggered ashlar paving. The overlapping strip beneath the
  // timber apron sits a few millimetres lower to avoid depth flicker.
  face(-15.91,5.03)
  slab(0,1.398,0,7.9,2.796,10.52,0x908183)
  solid(-15.91,5.03,7.9,10.52,deck,0,true)
  const paving=[0xd2bcb0,0xc9b6ad,0xe2cfbb,0xd9c2af]
  for(let j=0;j<12;j++){
    const dz=10.52/12,n=j%2?7:6
    for(let i=0;i<n;i++){
      const a=Math.max(0,i-.5*(j%2)),b=Math.min(6,i+1-.5*(j%2))
      slab(((a+b)/12-.5)*7.9,2.844,(j-5.5)*dz,(b-a)*7.9/6-.011,.102,dz-.012,paving[(i*3+j)%4])
    }
  }
  terrace(-11.53,13.85,2.83,4.25,h)
  terrace(-13.93,14.4,3.01,2.9,h)
  stairs(-14.01,10.28,0,3.08,h,deck,9)
  // The stair cheek follows the pitch of the treads.
  face(-12.44,11.693)
  for(let j=0;j<9;j++){
    const y=h+(deck-h)*(9-j)/9
    slab(0,y/2,(j-4)*.314,.117,y,.314,0x9b8b89)
  }
  box(0xe3cfbd,0,1.93,0,.145,.173,3.51,plaster,Math.atan2(deck-h,2.826))
  face(-15.55,13.14,pi/2)
  masonry(0,-.063,5.74,2.62)
  slab(0,4.11,-.105,5.74,3.03,.32,paper)
  band(0,5.49,5.86,bark,.07)
  for(const x of [-2.79,2.79])post(x,.03,2.52,5.57,cedar,.16)
  solid(-15.6,13.14,.34,5.74,5.66)
  roof(-15.6,13.14,.59,3.16,5.62,.31,bark,cedar,false)

  // Behind the room, stairs turn away from the gate toward the cliff.
  stairs(-18.4,-.23,pi,2.82,h,deck,9)
  terrace(-18.48,-6.703,2.68,7.294,h)
  terrace(-16.345,-5.026,1.59,3.94,h)
  rail(-19.69,5.03,10.5,deck,pi/2)
  rail(-19.69,-6.703,7.294,h,pi/2)
  rail(-17.69,10.19,4.1,deck)
  face(-19.69,-.23)
  for(const y of [.22,.55,.89])beam(iron,[0,deck+y,0],[0,h+y,-2.826],.049,timber,8)
  for(const i of [1,4,7]){
    const t=(i+.5)/9,y=deck+(h-deck)*t
    box(iron,0,y+.42,-t*2.826,.127,.964,.127)
    solid(-19.69,-.23-t*2.826,.13,.942,y+.91,0,false)
  }

  // Front elevation, looking west. The opening is offset toward the
  // gate stair and remains unobstructed all the way through the lintel.
  const front=-12.68,back=-17.2,center=-14.96,z=3.81,door=-2.68
  face(front,z,pi/2)
  for(const [a,b] of [[-4,-3.77],[-1.59,4]]){
    const u=(a+b)/2,w=b-a
    slab(u,4.22,0,w,2.64,.181,paper)
    box(red,u,3.03,.035,w,.174,.22)
    solid(front,z-u,.232,w,5.54,deck,false)
  }
  for(const x of [-3.98,-3.77,-1.59,.36,2.24,3.97]){
    post(x,.04,deck,5.54,red,.182)
    slab(x,3.007,.045,.249,.214,.29,0xbfae9d)
    box(dark,x,5.18,.123,.264,.212,.296)
    box(red,x,5.34,.19,.408,.148,.458)
    box(red,x,5.467,.27,.524,.118,.59)
  }
  box(bark,door,5.229,0,2.238,.388,.26)
  for(const side of [-1,1]){
    box(cedar,door+side*.977,4.907,.01,.162,.32,.198,timber,0,side*.69)
    box(bark,door+side*1.02,3.979,-.093,.074,2.142,.138)
  }
  solid(front,z-door,.26,2.18,5.54,5.035,false)
  band(0,5.45,8.17,red,.066)

  // Recessed timber lining, transoms and lattice openings light the room.
  face(back,z,pi/2)
  box(bark,0,4.19,0,8,2.58,.204)
  for(let i=-12;i<=12;i++)box(cedar,i*.32,4.17,.113,.311,2.49,.063)
  for(const y of [3.07,4.27,4.85,5.31])box(bark,0,y,.167,8,.124,.162)
  for(let i=-2;i<=2;i++)post(i*1.96,.171,deck,5.5,bark,.169)
  for(let i=-2;i<2;i++){
    const u=(i+.5)*1.96
    slab(u,4.56,.157,1.78,.45,.042,0xffcc8b)
    for(let k=-3;k<=3;k++)box(cedar,u+k*.22,4.56,.201,.034,.47,.076)
  }
  solid(back,z,.295,8,5.53,deck,false)
  for(const side of [-1,1]){
    const end=z+side*3.97
    face(center,end,side>0?0:pi)
    slab(0,3.48,0,4.52,1.16,.163,paper)
    slab(0,5.181,0,4.52,.689,.163,paper)
    for(let i=-7;i<=7;i++)box(red,i*.286,4.45,0,.055,.798,.091)
    for(const y of [3.074,4.014,4.886,5.398])box(red,0,y,0,4.56,.139,.252)
    for(const u of [-2.17,0,2.17])post(u,.018,deck,5.48,red,.188)
    solid(center,end,4.52,.25,5.56,deck,false)
  }
  face(center,z)
  box(bark,0,5.534,0,4.67,.208,8.12)
  for(let i=-5;i<=5;i++)box(cedar,0,5.365,i*.773,4.52,.139,.144)
  const A=3.27,B=4.82,Y=5.68,rise=1.41
  roof(center,z,A,B,Y,rise,bark,cedar,true)
  face(center,z)
  beam(cap,[0,7.16,-2.14],[0,7.16,2.14],.129,basic)
  for(let i=0;i<10;i++){
    const t=i/9,inset=A*.82*t
    solid(center,z,2*(A-inset),2*(B-inset),Y+.09+rise*(.52*t+.48*t*t),i?Y:5.43,true)
  }
}
