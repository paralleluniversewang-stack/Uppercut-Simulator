import {MeshBasicMaterial} from 'three'

// South gate as viewed looking back from the bell. The gate facade faces
// -Z, so the street opening is on the +X side of the large carved panel.
const pi=Math.PI, deck=.86, upper=4.45
const red=0xc1472f, light=0xe3653e, dark=0x8c3023, tile=0x344058, cap=0x555c6e
const pine=0x77422b, oak=0x482322, iron=0x352428, brass=0xe4ad59
const cedar=0xa26943, bark=0x73432e, honey=0xd79359

export function gateQuarter(tools,solid){
  const {face,box,beam,roof,slab,masonry,terrace,stairs,post,band,timber,metal}=tools
  terrace(-2.185,14.11,15.97,4.64,deck)
  stairs(-1.62,11.79,pi,3.96)
  terrace(4.515,10.065,2.65,3.45,deck)
  stairs(3.19,9.97,-pi/2,2.1)
  terrace(7.1,7.55,2.52,1.58,deck)
  face(0,0)
  box(cedar,-2.18,.37,12.23,15.82,.71,.246)
  for(let k=-9;k<=9;k++)box(pine,-2.21+k*.82,.437,12.05,.14,.788,.33)
  box(bark,7.11,.36,6.86,2.44,.68,.13)

  face(0,16.15,pi)
  for(const x of [-5.57,-.51,5.9,10.2]){
    post(x,0,deck,9.45,cedar,.72)
    box(pine,x,4.11,-.59,.61,6.68,.73)
    for(const y of [1.34,6.29,8.41,9.1]){
      box(oak,x,y,0,.763,.18,.78,metal)
      for(const s of [-1,1])beam(brass,[x+s*.2,y,.389],[x+s*.2,y,.409],.043,metal,8)
    }
    for(let k=0;k<3;k++)box(bark,x,8.13+k*.128,.18+k*.098,.81+k*.34,.115,.54+k*.27)
    for(const y of [2.11,6.32,7.14])box(0x9a6547,x,y,.362,.22,.44,.077,timber,0,0,true)
    solid(-x,16.45,.72,1.35,9.65,deck,false)
  }
  for(const y of [6.56,8.53,9.24]){
    box(cedar,2.26,y,0,16.89,.47,.64)
    band(2.26,y-.05,17.03,bark,.32)
  }
  for(let j=0;j<24;j++)box(cedar,-5.45+j*.669,8.96,0,.139,.57,.285)
  for(let k=-4;k<=4;k++)box(cedar,-3.14+k*.524,6.62,.245,.125,.29,.36)
  solid(-2.26,16.15,16.89,.85,9.72,6.3,false)

  // The two leaves sit at right angles. Their pivots and thickness keep
  // the low passage open while still occluding the full panel.
  box(pine,2.7,3.57,0,6,5.53,.31)
  for(let j=-10;j<=10;j++){
    const x=2.7+j*.284
    box([0x995b39,0xa26641,0x975537][(j+12)%3],x,3.57,.194,.278,5.56,.102,timber,0,0,true)
    for(const y of [1.37,5.88])if(j%2===0)beam(iron,[x,y,.3],[x,y,.362],.05,metal,8)
  }
  for(const y of [1.37,5.88])box(bark,2.7,y,.254,6,.28,.12)
  crest(tools,2.7,3.61,.43,1.2)
  solid(-2.7,16.03,6.03,.64,6.52,deck,false)
  face(5.39,14.93,-pi/2)
  for(let j=-6;j<=6;j++)box(cedar,j*.23,3.55,0,.224,5.39,.21)
  for(const y of [1.4,3.69,5.78])box(oak,0,y,.105,2.91,.165,.1)
  box(cedar,-1.36,3.53,.04,.21,5.37,.24)
  crest(tools,0,3.59,.2,.97)
  solid(5.33,14.93,.43,3.02,6.34,deck,false)

  // A second, elevated opening has a deep landing and a clear head gap.
  face(0,16.15,pi)
  slab(8.05,2.34,0,4.4,3.1,.49)
  for(const x of [6.09,8.05,10])box(cedar,x,2.36,.225,.197,2.97,.21)
  for(const x of [6.06,10.07])box(cedar,x,5.13,.14,.8,2.47,.66)
  band(8.05,3.03,4.16,cedar,.27)
  for(let i=-2;i<=2;i++)box(pine,8.05+i*.69,7.06,.07,.11,1.04,.21)
  band(8.05,7.55,4.46,cedar)
  box(cedar,8.05,3.69,.83,4.38,.44,1.99)
  slab(8.05,3.935,.97,4.11,.072,1.64,0xd8c2b0)
  band(8.05,3.9,4.55,cedar)
  for(const s of [-1,1]){
    post(8.05+s*1.59,.67,deck,3.77,pine,.21)
    box(bark,8.05+s*1.59,3.39,.94,.2,.23,.95,timber,-.56)
    solid(-8.05+s*1.59,15.48,.22,.25,3.76,deck,false)
    solid(-8.06+s*2,16.01,.81,.66,6.4,3.9,false)
  }
  solid(-8.05,16.15,4.4,.52,3.9,deck,false)
  solid(-8.05,15.32,4.38,1.99,3.97,3.47,true)
  slab(12.65,3.88,0,4.9,7.89,.53)
  masonry(12.67,.26,4.94,2.9)
  for(const y of [3.02,5.65,7.45])band(12.45,y,4.64,cedar,.32)
  for(const x of [10.31,12.2,14.6])post(x,.29,0,7.8,cedar,.32)
  solid(-12.65,16.06,4.9,.74,7.85,0,false)
  roof(-2.29,16.46,9.32,2.35,9.68,2.23,pine,honey,true)
  roof(-2.7,15.61,3.17,.83,6.44,.94,cedar,honey,false)
  roof(-12.88,16.2,3.6,1.72,7.84,1.25,pine,cedar,false)
  solid(-2.29,16.46,18.64,4.7,10.11,9.49,true)
  solid(-2.29,16.46,16.08,2.14,11.91,10.11,true)
  solid(-2.7,15.61,6.34,1.66,7.34,6.27,true)
  solid(-12.88,16.2,7.2,3.44,9.09,7.8,true)

  gateHouse(tools,solid)

}

function crest({curve,beam,timber,metal},cx,cy,z,radius){
  const scale=radius/1.2
  for(const s of [-1,1]){
    const mark=(pts,r,col,d=0)=>curve(col,pts.map(([x,y])=>
      [cx+s*x*scale,cy+s*y*scale,z+d*scale]),r*scale,timber,Math.max(9,pts.length*2))
    mark(Array.from({length:15},(_,j)=>[1.2*Math.sin(pi*j/14),1.2*Math.cos(pi*j/14)]),.081,honey)
    mark([[.08,.74],[.46,.52],[.8,.12],[.75,-.34],[.46,-.67],[.07,-.83],[-.36,-1.05]],.139,bark)
    mark([[.08,.74],[.5,.54],[.8,.12],[.75,-.31],[.46,-.67],[.07,-.83],[-.36,-1.05]],.073,honey,.12)
    mark([[.29,.62],[.12,.78],[-.04,.8],[-.2,.83],[-.4,.77]],.12,cedar,.08)
    mark([[.16,.77],[.27,.93],[.34,1.12]],.049,honey,.12)
    mark([[.1,.69],[-.09,.55],[-.36,.65]],.047,honey,.12)
    for(let j=0;j<4;j++)mark([[.16,.81-.071*j],[.51,.78-.06*j],[.83,.52-j*.07]],.036,honey,.1)
    const x=cx+.019*s*scale,y=cy+.82*s*scale
    beam(iron,[x,y,z+.18*scale],[x,y,z+.23*scale],.051*scale,metal)
  }
}

// Sweep the small red eave up over the doorway. The straight return
// ends at the open gate leaf; the wall facing the gate has no eave.
function porch({box,beam,curve,timber,basic},j){
  const edge=[]
  for(let k=-21;k<=(j===0?7:21);k++){
    const x=k*.219
    const y=3.24+(j===0?.77*Math.exp(-1.16*(x+.09)**2):0)+.19*(x/4.4)**6
    for(let i=0;i<2;i++){
      const z=.932-i*.456,h=y+.363*i
      box(k%2===0?tile:0x435170,x,h,z,.239,.097,.712,basic,.69)
      box(dark,x,h-.094,z,.234,.117,.71,timber,.69)
      beam(cap,[x,h+.285,z-.254],[x,h-.113,z+.264],.04,basic,8)
    }
    edge.push([x,y-.24,1.24])
    if(k%2===0)box(red,x,y-.398,.91,.125,.141,.7,timber,.6)
  }
  curve(red,edge,.076,timber,48)
  curve(light,edge.map(([x,y,z])=>[x,y+.047,z+.04]),.047,timber,48)
}

function gateHouse(tools,solid){
  const {face,box,slab,post,band,roof,timber,metal,beam,grille}=tools
  const x=9.41,z=11.91,l=3.57
  face(x,z)
  for(let i=0;i<2;i++){
    const y=i?upper:deck
    box(oak,0,y-.23,0,7.13,.24,7.13)
    for(let k=-10;k<=10;k++)box(0xb27548,0,y-.06,k*.34,7.14,.12,.334)
    for(let k=-3;k<=3;k++)box(bark,k*.98,y-.385,0,.13,.15,7.11)
    solid(x,z,7.14,7.14,y,i?upper-.46:0,true)
  }
  // Walk in at ground level either from the front gate or from below
  // the bridge. Upstairs only the door at the end of the bridge is open.
  for(let j=0;j<4;j++){
    const s=-pi/2+j*pi/2
    face(x+Math.sin(s)*l,z+Math.cos(s)*l,s)
    if(j===0||j===3){
      const opening=j===0?-.1:-1.83
      const width=j===0?2.16:2.44
      for(const side of [-1,1]){
        const w=l-side*opening-width/2,u=side*(l-w/2)
        slab(u,2.47,0,w,3.26,.2)
        post(opening+side*(width/2+.08),.05,deck,3.73,red,.2)
        band(u,1.003,w,red)
        if(j===0)solid(5.84,z+u,.32,w+.24,upper,deck,false)
        else solid(x-u,8.34,w+.24,.32,upper,deck,false)
      }
      slab(opening,3.77,0,width+.08,.77,.2)
      band(opening,3.45,width+.2,red)
      if(j===0)solid(5.84,z+opening,.31,width,upper,3.28,false)
      else solid(x-opening,8.34,width,.31,upper,3.28,false)
    }else{
      slab(0,2.49,0,l*2,3.44,.25)
      band(0,1.003,l*2+.12,red)
      if(j===1)solid(x,z+l,2*l,.32,upper,deck,false)
      else solid(x+l,z,.32,2*l,upper,deck,false)
    }
    for(const u of (j===0?[-l,-2.26,2.26,l]:[-l,0,l]))post(u,.04,deck,3.99,red,.213)
    for(const u of [-l+.1,l-.1])box(dark,u,3.57,.08,.4,.31,.46)
    band(0,3.7,l*2+.12,red)
    if(j!==1)porch(tools,j)
  }
  // Under the balcony and through both room entrances the first 1.9 m
  // of clearance must be free of colliders on top of the raised deck.
  solid(5.19,10.55,1.31,5.35,3.99,2.86,true)
  solid(9.33,7.73,8.85,1.23,3.99,2.86,true)
  solid(13.59,11.94,1.22,9.1,3.99,2.86,true)
  for(let i=0;i<2;i++){
    const w=i?2.81:3.11,y=i?6.92:4.02,t=i?9.49:6.72
    for(let j=0;j<4;j++){
      const s=-pi/2+j*pi/2
      face(x+Math.sin(s)*w,z+Math.cos(s)*w,s)
      if(!i&&j===3){
        // The upper room is slightly set back on the ground floor.
        slab(1.25,5.4,0,3.72,2.79,.19)
        post(-3.035,.031,y,t,red,.19)
        post(-.541,.041,upper,t,red,.19)
        band(1.27,upper+.063,3.54,red,.083)
        box(dark,1.27,upper-.17,.34,3.54,.26,.66)
        band(-1.83,6.64,2.51,red)
        solid(8.16,8.8,3.93,.31,6.79,upper,false)
        solid(12.45,8.8,.2,.31,6.79,upper,false)
        solid(11.24,8.8,2.51,.31,6.79,6.47,false)
      }else{
        slab(0,(t+y)/2,0,w*2,t-y+.2,.19)
        if(j===3||j===0){
          box(0x28151a,0,y+1.34,.107,2.54,1.77,.15)
          for(let k=-6;k<=6;k++)box(k%2?red:0xaf2c23,k*.193,y+1.41,.469,.19,1.75,.117,timber,.327)
          for(const u of [-1.26,-.43,.43,1.26])box(dark,u,y+1.41,.55,.076,1.81,.084,timber,.327)
          for(const v of [-1,1])box(red,0,y+1.41+v*.79,.55+v*.269,2.59,.098,.11)
        }
        if(!i){
          if(j===1)solid(x,z+w,2*w,.32,t,upper,false)
          else solid(x+Math.sin(s)*w,z,.32,2*w,t,upper,false)
        }
      }
      for(const u of [-w,-w*.421,w*.421,w]){
        if(!i&&j===3&&u<0)continue
        post(u,.031,y,t,red,.187)
      }
      // Leave the lintel and sill clear of the bridge route.
      if(i||j!==3)band(0,y+.14,w*2+.12,red)
      band(0,t-.24,w*2+.12,red)
    }
    const span=w+(i?1.37:.49)
    roof(x,z,span,span,t,i?2.03:1.09,red,light,!!i)
  }
  solid(x,z,7.2,7.2,7.16,6.36,true)
  solid(x,z,5.7,5.7,9.5,7.16,false)
  solid(x,z,8.36,8.36,9.91,9.26,true)
  for(let k=1;k<=5;k++)solid(x,z,8.36-1.24*k,8.36-1.24*k,9.91+.323*k,9.91,true)

  // Return of the street wall between the main jamb and the east court.
  face(x,16.43)
  slab(0,2.1,-.486,7.18,4.2,.973)
  solid(x,15.95,7.18,.97,4.45,0,true)
  for(const u of [-2.29,0,2.29])grille(u,2.62,1.97,1.65,pine)
  for(const u of [-3.48,-1.135,1.135,3.48])post(u,.047,deck,4.12,red,.192)
  for(const v of [1.04,1.71,3.62,4.09])band(0,v,7.22,red)
  box(dark,0,4.29,-.09,7.32,.272,1.91)
  for(let i=-14;i<=14;i++){
    box(tile,i*.256,4.46,-.066,.258,.104,1.76,tools.basic,.125)
    beam(cap,[i*.256,4.601,-.79],[i*.256,4.423,.81],.048,tools.basic,8)
  }

  // Dark coves, woven shutters and a continuous rail inside each room.
  const paper=new MeshBasicMaterial({vertexColors:true})
  for(let i=0;i<2;i++){
    const y=i?upper:deck,w=i?3.11:3.57
    for(let j=0;j<3;j++){
      if(!i&&!j)continue
      const s=pi/2+j*pi/2
      face(x-Math.sin(s)*w,z-Math.cos(s)*w,s)
      for(const u of [-w+.19,-1.46,0,1.46,w-.19])
        box(pine,u,y+1.32,.18,.156,2.64,.192)
      for(const v of [.19,1.11,1.96])box(cedar,0,y+v,.18,w*2,.097,.163)
      for(let k=-13;k<=13;k++)box(bark,.21*k,y+.64,.163,.057,.89,.09)
    }
    face(x,z)
    const top=i?6.52:3.99
    if(i){
      box(pine,0,top+.073,0,6.24,.146,6.24)
      for(let k=-3;k<=3;k++)box(oak,k*.869,top-.036,0,.117,.146,6.19)
    }
    for(const s of [-1,1]){
      const u=s*(w-.76),v=w-.51,h=top-.53
      box(oak,u,top-.075,v,.133,.136,.9)
      box(0xffce88,u,h,v,.315,.484,.315,paper)
      for(const t of [-1,1]){
        box(oak,u,h+.276*t,v,.439,.092,.439)
        box(brass,u,h+.23*t,v,.372,.032,.372,metal)
        for(const r of [-1,1])box(pine,u+.158*t,h,v+.158*r,.032,.49,.032)
      }
      for(let j=-1;j<=1;j++)box(cedar,u,h+j*.114,v,.332,.014,.332)
      beam(iron,[u,h+.3,v],[u,top,v],.022,metal)
    }
  }
  face(0,0)
}
