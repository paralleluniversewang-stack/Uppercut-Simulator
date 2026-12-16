import {LatheGeometry,Vector2} from 'three'
import {nave,cliff,pit,rightWing} from './hanamura-layout.js'

const {low,deck,court,bridge,rear,high}=nave
const pine=0x733d28,brown=0x502d25,teak=0xaf7044,honey=0xefad67,brass=0xb78a4d,
  cedar=0x985737,plaster=0xe0b48b,cream=0xffe6c8
// Parallel slats and two inclined stringers for the open flights. The
// collision step is solid even where there is a reveal between risers.
export function woodRun(t,solid,x0,z0,x1,z1,w,b,h,n,open=true){
  const {face,box,beam,timber,metal}=t
  const dx=(x1-x0)/n,dz=(z1-z0)/n,dy=(h-b)/n,alongX=dx!==0
  const depth=Math.hypot(dx,dz)
  face(x0,z0,Math.atan2(dx,dz))
  for(let i=0;i<n;i++){
    const k=i+.5,y=b+dy*(i+1),v=k*depth
    box(i%3?teak:0xb6794e,0,y-.043,v,w,.086,depth+.023,timber,0,0,true)
    box(honey,0,y-.034,v-depth/2-.011,w-.02,.018,.012)
    if(!open)box(pine,0,(b+y)/2-.043,v,w-.036,y-b-.063,depth)
    for(const a of [-1,1])beam(brass,[w*a*.417,y,v],[w*a*.417,y+.003,v],.021,metal,7)
    solid(x0+dx*k,z0+dz*k,alongX?depth:w,alongX?w:depth,y,b,true)
  }
  for(const q of [-.417,0,.417]){
    box(pine,w*q,(b+h)/2-.095,n*depth/2,.143,.196,n*Math.hypot(dy,depth),
      timber,-Math.atan2(dy,depth))
    if(!open||!q)continue
    for(let j=0;j<3;j++){
      const u=.36+j*.28,H=(h-b)*u
      box(brown,w*q,b+H/2-.042,u*depth*n,.144,H-.084,.156)
    }
  }
  face(0,0)
}

// Entry into the left-hand pit, directly across from the lower side of
// the hall. The ceiling connects to the small platform over the exterior
// steps. Keep a clear opening both at the top and at the bottom.
export function cliffGates(t,solid,{floor,panel,pool}){
  const {face,box,post,beam,slab,timber}=t
  face(0,0)
  const {tunnel:[l,r],upper:[ul,ur]}=cliff
  const m=(l+r)/2,w=r-l
  for(const [a,b] of [[56,l],[r,61.3]]){
    panel(a,b,-8.38,-5.051,low,high-.421,plaster)
    for(const h of [low+.163,low+2.314])box(pine,(a+b)/2,h,-5.027,b-a,.145,.13)
  }
  // The left door hugs the outside wall. Most of the return to the
  // objective is a solid bay, visible along the full length of the pit.
  panel(l,r,-5.346,-5.051,low+3.045,high-.42,plaster)
  for(const x of [l,r]){
    post(x,-5.041,low,low+3.196,pine,.176)
    solid(x,-5.041,.179,.208,low+3.196,low,false)
  }
  for(const h of [low+3.066,court-.156,high-.487])box(brown,58.65,h,-5.014,5.3,.191,.168)
  for(const x of [r+.144,61.253])box(pine,x,(low+high)/2,-5.001,.157,high-low,.159)
  // Short plaster vestibule, then a straight wood-lined flight leading
  // to the lower boards outside. Keep all ceiling beams UNDER the lid.
  for(const sign of [-1,1]){
    const u=m+(w/2+.069)*sign
    panel(u-.089,u+.089,-10.974,-5.276,low,5.59,0x925b41)
    box(plaster,u-.094*sign,low+2.214,-6.177,.052,4.427,1.794,t.plaster)
    for(let i=0;i<14;i++)box(i%3?cedar:0x975d42,u-.095*sign,3.116,-7.194-.277*i,
      .045,4.473,.268)
    for(const z of [-5.491,-7.103,-10.785])post(u-.107*sign,z,low,5.563,pine,.127)
    for(const h of [low+.129,low+2.312])box(pine,u-.115*sign,h,-6.12,.129,.126,1.887)
    box(pine,u-.091*sign,5.274,-8.108,.15,.122,5.613)
  }
  floor(l,r,-10.974,-8,low)
  woodRun(t,solid,m,-6.415,m,-10.974,w,low,cliff.foot,18,false)
  box(brown,m,low+3.346,-5.958,w,.178,1.536)
  solid(m,-5.958,w,1.536,low+3.435,low+3.257,false)
  for(const v of [-5.625,-6.492])box(pine,m,low+3.181,v,w,.173,.156)
  slab(m,5.62,-6.657,w,.231,3.384,pine)
  solid(m,-6.657,w,3.384,5.772,5.504,false)
  for(let i=0;i<6;i++)box(brown,m,5.433,-6.873-.682*i,w,.165,.138)
  box(pine,m,5.508,-10.914,w+.246,.158,.24)
  // Back the upper opening with a single finished soffit. The horizontal
  // walk and the shoji perch remain separated by the open well.
  panel(58.433,61.997,-8,-5.076,5.59,high-.281,brown)
  for(let i=0;i<11;i++)box(cedar,60.214,high-.257,-7.87+i*.266,3.548,.049,.259)
  for(const v of [-7.91,-5.114])box(pine,60.214,high-.139,v,3.591,.247,.164)
  // The middle door serves the locker alcove. Its short back wall ends at
  // the jamb of the neighbouring entrance down to the tatami.
  const {deck:y,sideDoor,doorWidth}=cliff
  const start=sideDoor-doorWidth/2,end=sideDoor+doorWidth/2
  floor(61.778,start-.2,-8.385,-5.342,y,court)
  panel(61.576,61.798,-8,-5.187,court,high-.42,plaster)
  panel(start-.2,start,-8,-5.187,court,high-.42,plaster)
  panel(61.63,start,-5.396,-5.189,court,high-.42,plaster)
  for(const h of [3.352,6.386,6.771]){
    box(pine,(61.61+start)/2,h,-5.143,start-61.61,.16,.097)
    if(h>y)box(pine,(61.74+start)/2,h,-5.465,start-61.74,.124,.136)
  }
  for(const x of [61.711,66.206,start-.088])post(x,-5.178,court,high-.391,pine,.173)
  for(const x of [61.94,64.05,66.16,68.27])box(pine,x,high-.507,-6.725,.125,.188,2.702)
  // The short locker room opens only on the porch side. Looking in
  // from outside, the stool is on the left and the long recess on the
  // right returns behind the board wall of the climbing flight.
  const lockerX=65.935,seat=67.567
  lockers(t,solid,lockerX,-5.811,y,4)
  for(const x of [seat-.34,seat+.34])box(pine,x,y+.187,-5.894,.106,.374,.454)
  box(teak,seat,y+.386,-5.874,1.028,.116,.584)
  box(0x8e8849,seat,y+.491,-5.874,.948,.132,.533,t.plaster,0,0,true)
  solid(seat,-5.874,1.028,.584,y+.557,y,true)
  beam(0xa48453,[68.411,y,-5.966],[68.411,y+.454,-5.966],.202,t.metal,13)
  for(const h of [.062,.398])beam(brass,[68.411,y+h,-5.966],[68.411,y+h+.038,-5.966],.217,t.metal,13)
  const closetStart=61.807
  for(const h of [y+.104,6.337]){
    box(pine,closetStart,h,-6.672,.125,.127,2.718)
    box(pine,63.422,h,-7.968,3.293,.131,.154)
    box(pine,65.313,h,-5.438,6.943,.123,.122)
  }
  for(const x of [61.907,65.015,68.614])box(brown,x,5.547,-5.482,.128,2.6,.158)
  pool(65.714,y,-7.161,4.213,2.343)
  t.glow(62.021,y+.562,-6.657,1.947,0x6579c8,.19)

  // Go straight through the carved door beneath the upper walkway.
  // One level sill followed by six steps into the point, clear of the
  // return flight on the far side of the hall.
  panel(end,end+.2,-8,-5.187,court,high-.42,plaster)
  floor(start,end,-8.38,-7.62,y,court)
  woodRun(t,solid,sideDoor,-5.68,sideDoor,-7.62,doorWidth,court,y,6,false)
  for(const x of [start,end]){
    post(x,-5.216,court,high-.401,pine,.14)
    box(pine,x,6.643,-6.64,.117,.179,2.856)
    box(pine,x,5.185,-6.64,.082,.123,2.856)
  }
  box(brown,sideDoor,6.738,-5.164,doorWidth+.258,.189,.186)
  pool(sideDoor,court,-5.043,2.48,1.86)
  // Cut each opening in the actual facade, including the entrance to
  // the pit beneath the porch's upper landing.
  for(const [a,b] of [[55.9,l],[r,65.157],[67.873,start],[end,79]])
    panel(a,b,-8.38,-8,low,high,0xb79682)
  panel(l,r,-8.38,-8,5.62,high,plaster)
  for(const [a,b] of [[65.157,67.873],[start,end]]){
    panel(a,b,-8.38,-8,0,y,0x977965)
    panel(a,b,-8.38,-8,high-.42,high,0x977965)
    for(const x of [a,b])post(x,-8.142,y,high-.39,pine,.21)
  }
  // The transom continues over an enclosed run. The door frame is
  // down on the landing, rather than a second doorway at the top.
  for(const [a,b] of [[55.9,ul],[ur,79]])panel(a,b,-8.38,-8,high,14.54)
  panel(ul,ur,-8.38,-8,10.68,14.54,0x805036)
  for(let i=0;i<16;i++)box(i%2?0x744732:0x80533a,ul+(i+.5)*(ur-ul)/16,12.542,-7.97,
    (ur-ul)/16-.008,3.527,.063)
  solid((ul+ur)/2,-8.19,ur-ul,.38,high,5.62,true)
  box(cedar,(ul+ur)/2,high-.013,-8.19,ur-ul,.026,.411)
  box(brown,(ul+ur)/2,10.577,-8.19,ur-ul+.49,.241,.621)
  // Close the end of the left pit. No stair goes directly to the point.
  for(const z of [-3.68,-2.315,-.962])box(pine,61.23,(court+low)/2,z,.205,court-low,.156)
  for(let i=0;i<3;i++){
    const x=60.33-.394*i
    box(brown,x,low+.102,-4.782,.253,.193,.25)
    box(teak,x,low+.195,-4.778,.27,.067,.265)
  }
}

// A row of narrow metal lockers recessed into a wall perpendicular to Z.
export function lockers(t,solid,x,z,y,count=3){
  const {box,metal}=t
  const w=.474
  for(let i=0;i<count;i++){
    const u=x+(i-(count-1)*.5)*w
    box(0x51464b,u,y+.974,z,w-.008,1.94,.51,metal,0,0,true)
    box(i%2?0x84787a:0x796f72,u,y+.986,z-.257,w-.037,1.892,.036,metal,0,0,true)
    for(let j=0;j<4;j++)box(0x3b3641,u,y+1.766-.049*j,z-.277,.269,.022,.011,metal)
    box(0x3b3239,u-.141,y+.89,z-.291,.057,.219,.033,metal)
    box(brass,u-.13,y+.965,z-.313,.052,.048,.027,metal)
  }
  solid(x,z,w*count,.547,y+1.952,y,false)
}

export function lowerHall(t,solid,{floor,panel,frame,pool,shade,lamp,lampPaper}){
  const {face,box,beam,slab,post,metal,timber,glow}=t
  const wall=(x,z,w,d,h,base=0)=>solid(x,z,w,d,h,base,false)
  face(0,0)
  // Three distinct surfaces at the front. The foyer is below the bridge,
  // and the centre of the objective is one short flight below its crest.
  floor(53,56,-3,6,deck)
  floor(53,56,11.401,17.5,low)
  floor(53,56,-4.8,-3,low)
  t.rail(54.41,-4.71,2.66,low)
  face(0,0)
  floor(56,61.3,-8,9.16,low)
  floor(56,61.3,9.16,17.5,low)
  floor(61.3,pit.back,pit.wall,17.5,low)
  box(pine,54.5,(deck-.406)/2,1.5,3,deck-.406,9)
  // The front bridge rises *inside* the doorway. The underside carries
  // no floor-filling collision, including under the first downward step.
  woodRun(t,solid,55.54,2,56.82,2,4.43,deck,bridge,4,false)
  floor(56.82,59.68,-.22,4.22,bridge,bridge-.354)
  woodRun(t,solid,61.3,2,59.68,2,4.43,court,bridge,6,false)
  for(const [u,w,h] of [[56.41,.82,deck],[60.49,1.62,court]]){
    box(brown,u,(h+low-.09)/2,2,w,h-low-.065,4.433)
    wall(u,2,w,4.43,h)
  }
  for(const v of [-.199,4.199]){
    box(cedar,58.25,bridge-.175,v,3.15,.406,.204)
    box(brass,58.25,bridge-.078,v,3.143,.035,.221,metal)
    for(const side of [-1,1]){
      const x=58.25+side*1.541
      post(x,v,low,bridge-.32,pine,.217)
      beam(pine,[x,bridge-1.227,v],[x-side*.775,bridge-.341,v],.111)
      box(brass,x,bridge-.719,v,.238,.072,.242,metal)
    }
  }
  for(const z of [.81,2.13,3.34]){
    box(pine,58.25,bridge-.42,z,2.931,.162,.18)
    wall(58.25,z,2.931,.18,bridge-.332,bridge-.5)
    for(const a of [-1,1])beam(brown,[58.25+a*1.483,bridge-1.087,z],
      [58.25+a*.914,bridge-.422,z],.088)
  }
  // From the cliff pit the auxiliary lamp frames the opening under the
  // bridge. The open cross-section is visible in both directions.
  for(const z of [-2.47,5.17]){
    const x=56.81
    wall(x,z,1.022,1.01,low+2.266)
    for(const [dy,w,h,c] of [[.123,1.13,.246,pine],[.289,.998,.102,teak],[2.09,1.1,.154,pine],
        [2.202,.989,.093,brass],[2.27,.81,.068,pine]])box(c,x,low+dy,z,w,h,w)
    box(0xffbe60,x,low+1.15,z,.818,1.693,.818,lampPaper,0,0,false,3.13,.68)
    for(const a of [-1,1]){
      for(const j of [-.425,0,.425]){
        box(pine,x+j,low+1.15,z+a*.421,.044,1.713,.049)
        box(pine,x+a*.421,low+1.15,z+j,.05,1.713,.047)
      }
      for(const h of [.53,1.048,1.527,1.929]){
        box(brown,x,low+h,z+a*.421,.9,.041,.052)
        box(brown,x+a*.421,low+h,z,.052,.041,.9)
      }
    }
    glow(x+.51,low+1.31,z,2.37,0xffb347,.34)
    pool(x+.34,low,z,4.52,4.25)
    shade(x,low,z,2.25,2.13)
  }

  // L-shaped timber stair at the right end of the pit. The upper run
  // climbs alongside the edge of the mats, ending on its OWN wooden
  // landing. The low door is right across the floor, not in the landing.
  function platform(a,b,c,d,h=court,tatami=true){
    floor(a,b,c,d,h,0,tatami)
    box(0x937058,(a+b)/2,(h+low-.42)/2,(c+d)/2,b-a,h-low-.42,d-c,t.plaster)
  }
  const {lower:z,alcove:side,end}=rightWing
  const {turn,edge,back:inner,near,corner,top,wall:stop}=pit
  const width=inner-edge,axis=(edge+inner)/2,foot=(near+corner)/2
  platform(edge,73.9,-8,near)
  platform(inner,73.9,near,9.16)
  platform(inner,side,9.16,stop)
  platform(side,end,9.16,z)
  platform(side,end,z,stop,court,false)
  for(const [x,v,w,d] of [[edge,-1.87,.164,12.26],[inner,(stop+near)/2,.16,stop-near],
      [axis,near,width,.155]]){
    for(const h of [low+.19,court-.56,court-.141])box(brown,x,h,v,w,.153,d)
  }
  for(const v of [-7.83,-5.79,-3.63,-.29,3.25,4.145])box(pine,edge-.04,(court+low)/2,v,.19,court-low,.195)
  for(const v of [near+.112,corner,8.487,top])box(pine,inner-.037,(court+low)/2,v,.184,court-low,.173)
  woodRun(t,solid,58.645,foot,edge,foot,corner-near-.031,low,turn,9)
  floor(edge,inner,near,corner,turn,turn-.18)
  woodRun(t,solid,axis,corner,axis,top,width-.033,turn,court,12)
  floor(edge,inner,top,stop,court,court-.221)
  // The open rack continues underneath the entire return. Do not fill
  // this face with plaster, or put a life-size doorway under the stair.
  for(const v of [near+.134,foot,corner-.101,7.695,8.846,top,stop-.128]){
    const y=turn+(court-turn)*Math.max(0,Math.min(1,(v-corner)/(top-corner)))-.103
    for(const x of [edge+.09,inner-.171]){
      box(pine,x,(low+y)/2,v,.173,y-low,.138)
      box(brass,x,low+.049,v,.193,.078,.158,metal)
    }
  }
  for(let j=0;j<13;j++){
    const v=corner+(j+.5)*(top-corner)/13,h=turn+(j+.5)*(court-turn)/13-.163
    box(cedar,edge+.258,(h+turn)/2,v,.147,h-turn,.076)
  }
  for(const h of [low+.216,turn-.224]){
    box(pine,edge+.078,h,(stop+near)/2,.161,.159,stop-near)
    box(pine,axis,h,corner-.071,width,.153,.135)
  }
  for(const h of [turn+.53,court-.274])box(pine,edge+.078,h,(stop+top)/2,.171,.163,stop-top)
  box(teak,edge+.084,court-.087,(stop+top)/2,.234,.14,stop-top)
  wall(axis,foot,width,corner-near,turn-.176,low)
  wall(axis,(corner+top)/2,width,top-corner,turn,low)
  wall(axis,(top+stop)/2,width,stop-top,court-.218,low)
  for(const [v,W] of [[-3.96,3.56],[7.511,2.806]])
    woodRun(t,solid,71.185,v,73.9,v,W,court,rear,8)
  // Raised oak cheeks tie both return stairs into the sides of the
  // altar. The fronts are closed, the outer edges leave the steps free.
  for(const [a,b] of [[-2.08,-.29],[4.29,6.08]]){
    const v=(a+b)/2,w=b-a
    floor(71.31,73.76,a,b,rear,court)
    box(0xceaa84,71.305,(court+rear)/2,v,.076,rear-court-.18,w,t.plaster)
    for(const h of [court+.094,rear-.135])
      box(pine,71.281,h,v,.178,.162,w+.085)
    for(const z of [a+.057,b-.057]){
      box(pine,71.255,(court+rear)/2,z,.162,rear-court,.139)
      box(teak,72.527,rear-.091,z,2.683,.168,.139)
    }
    // The bronze incense vessel rests on the plinth, not in the doorway.
    const x=72.436
    const rim=[.19,0,.222,.045,.161,.104,.274,.187,.328,.292,.317,.378,
      .208,.459,.266,.498,.178,.528,.089,.57,.094,.606,.041,.673,.001,.674]
    const contour=[]
    for(let j=0;j<rim.length;j+=2)contour.push(new Vector2(rim[j],rim[j+1]))
    t.add(new LatheGeometry(contour,20).translate(x,rear,v),0x604732,metal,1.21,.78)
    for(const [h,r] of [[.055,.226],[.367,.327],[.502,.267],[.597,.094]])
      beam(brass,[x,rear+h,v],[x,rear+h+.026,v],r,metal,20)
    solid(x,v,.575,.575,rear+.674,rear,false)
    shade(x,rear,v,1.112,1.059)
  }
  panel(73.83,73.98,-8,9.16,0,rear,0x96857e)
  // The short room is entered from the stair landing, looking along
  // +X. The long wall facing the point is one solid plaster bay. Leave
  // a full strip of tatami beside the landing to turn back to the hall.
  const ceiling=high-.42,doorHead=court+2.871,centre=(side+end)/2
  const depth=stop-z,midDoor=(stop+z)/2,roomW=end-side
  panel(inner-.01,64.124,stop,17.5,low,ceiling,plaster)
  panel(inner,end,stop-.131,stop+.131,court,ceiling,plaster)
  panel(end-.168,end,z,stop,court,ceiling,plaster)
  panel(side-.102,end,z-.124,z+.124,court,ceiling,plaster)
  for(const h of [court+.161,court+1.683,5.898]){
    box(pine,centre,h,z-.153,roomW,.126,.118)
    box(pine,centre,h,z+.149,roomW-.142,.117,.098)
    box(pine,centre,h,stop-.146,roomW-.142,.122,.112)
    box(pine,end-.192,h,midDoor,.112,.122,depth-.237)
  }
  panel(side-.107,side+.107,z+.084,stop-.098,doorHead,ceiling,plaster)
  for(const v of [z+.092,stop-.099]){
    box(pine,side,(court+ceiling)/2,v,.236,ceiling-court,.204)
    wall(side,v,.236,.209,ceiling,court)
    box(0x947968,side,court+.093,v,.276,.186,.244,t.plaster)
    for(const [dy,w,d] of [[-.16,.308,.259],[-.056,.412,.366]])
      box(brown,side,doorHead+dy,v,w,.142,d)
  }
  box(brown,side,doorHead+.018,midDoor,.327,.162,depth+.367)
  box(teak,side,doorHead-.064,midDoor,.217,.033,depth-.294)
  box(teak,side,court+.007,midDoor,.185,.025,depth-.302)
  box(brown,centre,ceiling-.045,midDoor,roomW,.136,depth)
  wall(centre,midDoor,roomW,depth,ceiling+.023,ceiling-.113)
  for(let i=0;i<4;i++)box(pine,centre,ceiling-.161,z+(i+.5)*depth/4,roomW,.154,.114)
  // One continuous band runs around the corner and over the side door.
  for(const [x0,x1,v] of [[side,end,z-.151],[edge,side,stop-.158]]){
    const w=x1-x0,n=Math.ceil(w/.242)
    for(let j=0;j<n;j++)box(j%3?0x986040:0x905c3e,x0+w*(j+.5)/n,6.359,v,w/n-.006,.895,.068)
    box(brown,x0+w/2,5.914,v-.032,w,.131,.135)
  }
  for(let i=0;i<9;i++)box(i%3?0x986040:0x905c3e,side-.113,6.442,z+(i+.5)*depth/9,.064,.748,depth/9-.006)
  // Vertical post at the junction of the alcove and the rear steps.
  box(cedar,end-.061,(court+ceiling)/2,9.018,.529,ceiling-court,.517)
  wall(end-.061,9.018,.521,.513,ceiling,court)
  for(const h of [court+.116,ceiling-.136])box(brass,end-.061,h,9.018,.566,.221,.563,metal)
  for(const x of [64.105,64.522]){
    const v=stop-.396
    beam(0x966044,[x,court,v],[x,court+.289,v],.192,timber,11)
    for(const h of [.057,.246])beam(brass,[x,court+h,v],[x,court+h+.037,v],.201,metal,11)
    solid(x,v,.385,.385,court+.289,court,true)
  }
  glow(end-.284,court+.747,midDoor,1.911,0x849bff,.27)
  pool(centre,court,midDoor,2.851,2.103)
  // The storage doorway below the landing is independent of this room.
  const [a,b]=pit.door,head=low+3.002,ceilingH=low+3.834
  for(const [l,r,base] of [[56,a,low],[a,b,head],[b,inner,low]]){
    panel(l,r,stop-.131,stop+.131,base,ceiling,plaster)
    if(base===low)for(const y of [low+.187,low+2.29])
      box(pine,(l+r)/2,y,stop-.163,r-l,.131,.119)
  }
  for(const u of [a,b]){
    post(u,stop,low,head+.144,pine,.181)
    wall(u,stop,.185,.339,head+.146,low)
    for(const d of [-1,1]){
      box(pine,u,head-.064,stop+d*.171,.27,.234,.16)
      box(brown,u,head+.037,stop+d*.172,.416,.134,.164)
    }
  }
  box(brown,(a+b)/2,head,stop,b-a+.395,.172,.47)
  box(cedar,(a+b)/2,low+.016,stop,b-a,.039,.36)
  for(const y of [head+.196,court+.35])box(pine,(56+inner)/2,y,stop-.183,inner-56,.167,.18)
  for(const u of [56.212,59.24,61.65,inner-.12])post(u,stop-.192,court,ceiling,pine,.174)
  for(const y of [court+.174,court+1.646])box(pine,(edge+side)/2,y,stop-.181,side-edge,.122,.127)
  for(let i=0;i<5;i++)for(let j=0;j<6;j++){
    const x=pit.stairEnd+(i+.5)*(inner-pit.stairEnd)/5,v=stop+(j+.5)*(17.5-stop)/6
    slab(x,low-.044,v,(inner-pit.stairEnd)/5-.012,.103,(17.5-stop)/6-.012,
      [0xa39889,0xad9c89,0xb3a292][(i+j)%3])
  }
  for(const [v0,v1] of [[stop,13.684],[16.274,17.5]]){
    const count=Math.round((v1-v0)/1.06)
    for(let j=0;j<count;j++)slab((56+pit.stairEnd)/2,low-.044,v0+(j+.5)*(v1-v0)/count,
      pit.stairEnd-56-.012,.103,(v1-v0)/count-.012,0xaba090)
  }
  // A high, bright stairwell is cut out of the low, coffered ceiling.
  // The threshold and the two lockers line up. Shoji occupy the left
  // wall as seen on entering. The stair starts just round the right jamb.
  const roomCentre=(inner+56)/2,roomDepth=17.5-stop
  // Use the same notch for joists, soffit and head collision. The old
  // rectangular lid cut through the upper half of the stair.
  const chase=pit.stairEnd+.118
  for(const [l,r,c,d] of [[chase,inner,stop,17.5],[56,chase,stop,13.645],[56,chase,16.286,17.5]]){
    const x=(l+r)/2,v=(c+d)/2,w=r-l,dep=d-c
    for(let j=0;j<8;j++){
      const z=stop+(j+.5)*roomDepth/8
      if(z>c&&z<d)box(pine,x,ceilingH-.149,z,w,.211,.143)
    }
    for(let j=0;j<11;j++){
      const u=56.165+.724*j
      if(u>l&&u<r)box(pine,u,ceilingH-.063,v,.133,.133,dep)
    }
    box(0x795240,x,ceilingH+.091,v,w,.185,dep)
    wall(x,v,w,dep,ceilingH+.179,ceilingH-.253)
  }
  box(brown,chase,ceilingH-.122,14.969,.146,.241,2.863)
  panel(chase-.042,chase+.081,13.623,16.306,ceilingH,6.103,plaster)
  box(brown,(53+chase)/2,5.994,14.952,chase-53,.185,2.92)
  wall((53+chase)/2,14.952,chase-53,2.92,6.08,5.894)
  lockers(t,solid,(a+b)/2,17.026,low,2)
  for(const [c,d] of [[56.07,17.281],[59.683,17.326],[62.24,17.326],[63.718,17.329]])
    post(c,d,low,ceilingH,pine,.134)
  for(const h of [low+.124,low+2.765])box(pine,roomCentre,h,17.362,inner-56,.146,.176)
  for(const v of [12.994,14.452,15.91])frame(inner-.118,v,low+1.712,1.448,3.034,true,0xc1bebb)
  box(pine,inner-.213,low+.724,14.452,.118,.182,4.456)
  pool(62.334,low,14.593,3.679,4.399)
  pool(57.886,low,14.856,2.634,3.622)
  // A continuous side wall from the coffered room to the stair. No
  // slot to the garden, and no second door between pilaster and risers.
  panel(55.77,56.013,stop-.125,13.68,low,5.978,plaster)
  panel(55.282,56.013,11.403,13.569,low,5.997,plaster)
  panel(55.89,56.067,16.302,17.538,low,5.994,plaster)
  for(const v of [stop+.155,13.548,16.405])post(56.04,v,low,ceilingH,pine,.13)
  for(const y of [low+.146,low+2.342]){
    box(brown,56.466,y,stop+.157,.996,.113,.115)
    box(brown,56.084,y,12.644,.127,.113,2.02)
  }
  for(const u of [a-.118,b+.106])post(u,stop+.188,low,ceilingH,pine,.189)
  const halfY=pit.lockerTurn,firstEnd=55.024
  woodRun(t,solid,pit.stairEnd,14.979,firstEnd,14.979,2.59,low,halfY,10,false)
  platform(53,firstEnd,13.684,16.274,halfY,false)
  woodRun(t,solid,54.012,13.684,54.012,10.856,2.024,halfY,deck,10,false)
  for(const [v,h] of [[16.387,5.99],[13.58,halfY+1.586]]){
    const W=pit.stairEnd-(v>16?53:firstEnd),x=pit.stairEnd-W/2
    panel(x-W/2,x+W/2,v-.109,v+.109,low,h,plaster)
    const n=Math.ceil(W/.221)
    for(let i=0;i<n;i++)box(0xc38b59,x-W/2+(i+.5)*W/n,(low+halfY+1.414)/2,v,
      W/n-.008,halfY+1.414-low,.243)
    box(pine,x,halfY+1.476,v,W+.049,.141,.299)
  }
  for(const v of [13.593,16.377]){
    post(pit.stairEnd,v,low,ceilingH+.03,pine,.159)
    wall(pit.stairEnd,v,.153,.165,ceilingH,low)
  }
  panel(firstEnd,55.692,10.856,13.62,low,5.979,plaster)
  for(const y of [halfY+.165,deck+1.162])box(pine,firstEnd-.021,y,12.22,.078,.133,2.731)
  slab(54.414,3.506,16.88,2.831,5.204,1.197,cream)
  wall(54.414,16.88,2.831,1.197,6.114,low)
  // Passage between the paper screens, level with the front vestibule.
  floor(53,55.794,6,10.856,deck)
  for(const x of [53.116,55.667]){
    const sign=x<54?1:-1
    panel(x-.111,x+.111,5.963,11.434,deck,6.887,plaster)
    if(x>54)panel(x-.111,x+.111,11.434,13.55,low,6.081,plaster)
    for(const z of [6.93,8.656,10.382]){
      frame(x+.139*sign,z,5.064,1.68,2.54,true,0xffecd8)
      box(brown,x+.201*sign,4.35,z,.131,.128,1.688)
    }
    for(const z of [6,11.431])post(x+.118*sign,z,deck,6.47,pine,.158)
  }
  panel(52.94,53.157,11.358,17.51,low,6.21,plaster)
  for(const h of [halfY+1.482,5.912])box(pine,53.17,h,14.323,.197,.182,6.08)
  for(let j=0;j<16;j++){
    const v=13.572+.174*j
    box(0xbb8357,53.202,(halfY+1.429)/2,v,.142,halfY+1.429,.166)
  }
  for(let i=0;i<3;i++){
    box(0xffe9ba,54.431,6.02,8.71+i*2.954,.564,.077,.39,lampPaper)
    pool(54.179,i>1?halfY:deck,8.71+i*2.954,2.537,2.271)
  }
  // Short lintel into the bright front vestibule.
  for(const x of [53.27,55.624])post(x,5.885,deck,6.514,brown,.169)
  box(brown,54.449,6.508,5.885,2.524,.179,.259)
  wall(54.449,5.885,2.524,.259,6.839,6.417)
  face(0,0)
}
