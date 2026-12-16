import {MeshBasicMaterial,PointLight} from 'three'

const pine=0x79432b, cedar=0xac6b3e, oak=0x4e2823, gold=0xe1a95e
const paper=0xffe2c5, cream=0xf3cd99, iron=0x40303a
const lower=.86, upper=4.45, soffit=4.11, ceiling=7.24
const stepCount=18, pitch=.30, rise=(upper-lower)/stepCount
const foot=-5.25, head=foot+pitch*stepCount, stairX=13.7

// The door opens west onto the bell walk. The south door upstairs opens
// onto the bridge. Keep the open stairwell clear all the way to the rafters.
export function stairHouse(tools,solid){
  const {face,box,beam,masonry,roof,plaster,timber,metal,group}=tools
  const edge=(c,x,y,z,w,H,d)=>box(c,x,y,z,w,H,d,timber,0,0,true)
  const lightPaper=new MeshBasicMaterial({vertexColors:true})
  const wall=(x,y,z,w,H,d)=>box(paper,x,y,z,w,H,d,plaster,0,0,false,.68,.97)
  function lintel(x,y,w){
    edge(pine,x,y,0,w,.225,.43)
    box(cedar,x,y+.1,0,w+.04,.06,.456)
    box(oak,x,y-.129,0,w,.067,.39)
  }
  function post(x,y,to,z=0){
    edge(pine,x,(y+to)/2,z,.208,to-y,.295)
    box(iron,x,y+.10,z,.228,.193,.306,metal)
    box(cedar,x,to-.16,z,.29,.17,.36)
    box(pine,x,to-.049,z,.43,.115,.46)
  }
  function stone(x,w){
    masonry(x,.016,w,3.98)
    box(cream,x,2,-.137,w,4,.18,plaster)
    for(const y of [1.06,1.94,3.51])box(pine,x,y,-.232,w,.12,.09)
  }

  // Raised planks. Each floor section is also its own collision volume.
  face(0,0)
  function deck(x0,x1,z0,z1,y,base){
    const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
    solid(x,z,w,d,y,base,true)
    box(oak,x,(base+y)/2-.055,z,w,y-base-.11,d)
    const count=Math.ceil(d/.287),depth=d/count
    for(let i=0;i<count;i++)
      box(i%4?0xc28150:0xb8754a,x,y-.055,z0+(i+.5)*depth,w,.11,depth-.005)
  }
  deck(10,15,-10,2,lower,0)
  deck(10,12.55,-10,2,upper,soffit)
  deck(12.55,15,-10,foot,upper,soffit)
  deck(12.55,15,head,2,upper,soffit)
  for(let i=0;i<12;i++){
    const z=i-9.5
    box(pine,12.5,ceiling+.092,z,5,.18,.978)
    box(oak,12.5,ceiling-.064,z-.49,5,.152,.137)
    const w=z>foot&&z<head?2.54:5
    box(pine,10+w/2,soffit-.061,z,w,.122,.126)
  }
  box(oak,12.5,7.5,-4,5.05,.26,12.05)
  solid(12.5,-4,5,12,7.9,ceiling,false)

  // West facade. The bays stop at the two reveals so both openings
  // provide a real line of sight into the courtyard.
  face(10,-4,-Math.PI/2)
  for(const [u,w] of [[-4.35,3.30],[2.95,6.10]]){
    stone(u,w)
    solid(10,-4+u,.42,w,soffit)
  }
  wall(-1.4,3.84,0,2.6,.55,.29)
  for(const x of [-2.7,-.1])post(x,lower,3.59)
  lintel(-1.4,3.62,2.94)
  solid(10,-5.4,.36,2.6,soffit,3.47,false)
  for(const y of [4.02,4.46,6.88,7.39])lintel(0,y,12.34)
  for(const side of [-1,1]){
    wall(4.21*side,5.65,0,3.58,2.53,.226)
    solid(10,-4+4.21*side,.26,3.58,ceiling,upper,false)
    for(const u of [2.42,4.17,5.93])post(u*side,4.45,7.36,.05)
  }
  wall(0,7.10,0,12,.64,.23)
  edge(cedar,0,4.603,.057,5.09,.134,.554)
  solid(10,-4,.53,4.84,4.67,upper,false)
  solid(10,-4,.39,4.84,7.51,6.72,false)

  // South face, below and above the bridge. The open portal has no sill.
  face(12.5,2)
  stone(0,5)
  solid(12.5,2,5,.41,upper)
  for(const [x,w] of [[-2.325,.35],[1.425,2.15]]){
    wall(x,5.89,0,w,3.09,.23)
    solid(12.5+x,2,w,.25,ceiling,upper,false)
  }
  wall(-.9,7.12,0,2.5,.65,.22)
  for(const x of [-2.43,-2.15,.35,2.41])post(x,upper,7.38)
  for(const y of [4.06,6.85,7.39])lintel(0,y,5.21)
  solid(11.6,2,2.5,.39,7.5,6.68,false)
  // Indigo silk and a five-petal crest mark the turn at the top.
  const silk=0x3f476b
  box(silk,1.38,5.71,-.162,1.02,1.76,.042,plaster)
  for(const end of [-1,1]){
    const y=5.71+end*.88
    beam(oak,[.73,y,-.18],[2.03,y,-.18],.041,timber)
    box(gold,1.38,y-end*.101,-.189,1.02,.025,.013)
  }
  const seal=(x,y,z,r,c)=>beam(c,[x,y,z],[x,y,z-.009],r,plaster,24)
  seal(1.38,5.76,-.187,.389,gold)
  seal(1.38,5.76,-.2,.354,silk)
  for(let j=0;j<5;j++){
    const t=j*2*Math.PI/5
    seal(1.38+.204*Math.sin(t),5.76+.204*Math.cos(t),-.212,.111,cream)
  }
  seal(1.38,5.76,-.212,.067,gold)

  // Short north return and the long timber-framed back wall.
  face(12.5,-10,Math.PI)
  stone(0,5)
  wall(0,5.85,0,5,3.26,.24)
  for(const x of [-2.41,0,2.41])post(x,4.07,7.38)
  for(const y of [4.06,6.85,7.39])lintel(0,y,5.24)
  solid(12.5,-10,5,.49,7.52)
  // Above the tea room the two halves share a level loft. A doorway
  // behind the stairwell connects the landings; the ground wall stays solid.
  face(15,-4,Math.PI/2)
  wall(0,2.55,0,12,3.39,.29)
  solid(15,-4,.43,12,upper)
  for(const [u,w] of [[-1.94,8.12],[5.34,1.32]]){
    wall(u,5.948,0,w,3.024,.29)
    solid(15,-4-u,.33,w,7.5,upper,false)
  }
  for(const u of [-5.91,-4,-2,0,2.1,4.68,5.95])post(u,lower,7.38,-.08)
  for(const y of [1.05,3.95,4.41,6.86,7.39])lintel(0,y,12.32)
  solid(15,-7.4,.43,2.58,7.5,6.77,false)

  // The pale panels face the lower landing. Dark lattices deeper inside
  // the upper room give the open west window a sense of depth.
  face(0,0)
  for(const [z,y,length,H] of [[-7.82,2.43,3.52,1.78],[-3.85,5.78,4.08,1.69]]){
    box(oak,14.77,y,z,.081,H+.18,length+.21)
    box(y>upper?0x593224:0xfed598,14.72,y,z,.052,H,length,plaster)
    for(let j=-5;j<=5;j++)box(pine,14.66,y,z+length*j/10,.096,H,.052)
    for(let j=-2;j<=2;j++)box(cedar,14.64,y+j*H/4,z,.096,.055,length+.16)
  }
  for(const y of [lower,upper]){
    box(oak,12.5,y+.55,-9.77,4.79,1.1,.105)
    for(let i=-11;i<=11;i++)box(pine,12.5+i*.202,y+.54,-9.70,.196,.95,.084)
    edge(cedar,12.5,y+1.066,-9.65,4.83,.13,.178)
  }

  // Both the visible nosings and the support volumes follow the same rise.
  // At .1994 m per step the full run can be walked in either direction.
  for(let i=0;i<stepCount;i++){
    const z=foot+pitch*(i+.5),y=lower+(i+1)*rise
    box(pine,stairX,(y+lower)/2-.033,z,2.17,y-lower-.066,pitch)
    edge(0xda995c,stairX,y-.037,z-.009,2.16,.074,pitch+.022)
    box(cream,stairX,y-.022,z-.171,2.02,.019,.01)
    solid(stairX,z,2.17,pitch,y,lower,true)
  }
  const angle=-Math.atan(rise/pitch),span=stepCount*Math.hypot(pitch,rise)
  for(const x of [12.65,14.69]){
    for(const offset of [.048,.92])
      box(offset>.1?cedar:oak,x,(lower+upper)/2+offset,(foot+head)/2,
        .136,.128,span,timber,angle)
    for(let i=0;i<=stepCount;i+=3){
      const y=lower+i*rise,z=foot+i*pitch
      edge(pine,x,y+.48,z,.109,.97,.109)
      box(gold,x,y+.818,z,.136,.072,.136,metal)
    }
  }
  // Keep the guard on the open edge of the gallery independent from
  // the descending handrail. Stop it short of the turning space.
  for(let i=0;i<=6;i++){
    const z=foot+i*.9
    edge(pine,12.52,upper+.43,z,.113,.875,.113)
    box(iron,12.52,upper+.827,z,.134,.092,.134,metal)
  }
  for(const y of [4.62,4.95,5.31])box(pine,12.52,y,(foot+head)/2,.112,.099,head-foot+.14)
  solid(12.57,(foot+head)/2,.25,head-foot+.12,5.36,lower,false)
  for(let i=0;i<=3;i++)post(12.56+i*.73,upper,5.29,foot)
  for(const y of [4.62,4.95,5.31])box(pine,13.69,y,foot,2.35,.099,.113)
  solid(13.7,foot,2.35,.113,5.36,upper,false)
  box(cedar,12.58,4.28,(foot+head)/2,.158,.36,head-foot)
  for(let i=0;i<12;i++)box(pine,12.57,2.47,foot+.23+i*.45,.118,3.18,.084)

  function lantern(x,y,z,anchor){
    beam(iron,[x,y+.38,z],[x,anchor,z],.021,metal)
    beam(0xffce82,[x,y-.322,z],[x,y+.322,z],.215,lightPaper,16)
    for(let i=-4;i<=4;i++)beam(0xed923b,[x,y+i*.067,z],[x,y+i*.067+.009,z],.219,lightPaper,16)
    for(const s of [-1,1]){
      beam(oak,[x,y+s*.32,z],[x,y+s*.398,z],.197,timber,16)
      beam(gold,[x,y+s*.32,z],[x,y+s*.337,z],.206,metal,16)
    }
  }
  lantern(11.97,3.56,-7.84,soffit)
  lantern(14.38,5.32,-3.53,ceiling)
  lantern(11.96,6.79,.61,ceiling)
  if(group){
    const glow=new PointLight(0xffb266,11,6.5,2)
    glow.position.set(13.94,4.89,-3.58)
    group.add(glow)
  }
  // A single hipped roof covers the stone block up to the tea-room wall.
  roof(16.225,-4.04,7.26,7.13,7.79,2.31,pine,cedar,true)
  for(let i=0;i<10;i++){
    const t=i/9,inset=t*.82*7.13
    solid(16.225,-4.04,14.52-2*inset,14.26-2*inset,7.89+2.31*t*(.52+.48*t),7.57,true)
  }
}
