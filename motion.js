import {Vector3,Quaternion,MathUtils} from 'three'

export const homeR=[.454,-.240,-.621,.22,.48,-.57]
export const homeL=[-.334,-.222,-.59,.34,-.45,.75]
const downL=[-.46,-.51,-.55,.42,-.62,.31]
const outside=[.74,-.29,-.427,.18,.43,-.50]
const low=[.19,-.605,-.68,-.48,.71,.23]
const openL=[-.32,-.19,-.71,.1,-.55,-.34]
export const smooth=(a,b,t)=>MathUtils.smoothstep(t,a,b)
// A knot stores time, then the local poses of both hands (metres, YXZ angles).
// Use a continuous velocity at moving knots and zero velocity at reversals.
function track(keys,t){
  let i=1
  while(i<keys.length-1&&t>keys[i][0])i++
  const start=keys[i-1],end=keys[i],before=keys[i-2],after=keys[i+1]
  const len=end[0]-start[0],u=MathUtils.clamp((t-start[0])/len,0,1)
  const slope=(a,b)=>a*b<=0?0:2*a*b/(a+b)
  function interp(side){
    return start[side].map((a,j)=>{
      const b=end[side][j],s=(b-a)/len
      const da=before?slope((a-before[side][j])/(start[0]-before[0]),s):0
      const db=after?slope(s,(after[side][j]-b)/(after[0]-end[0])):0
      return a+(b-a)*u*u*(3-2*u)+len*u*(1-u)*((1-u)*da-u*db)
    })
  }
  return {R:interp(1),L:interp(2),spread:false}
}
// Second clip, 42.58–43.33. Roll the palm inward first, drive the fist
// through the top edge, hold the forearm in view then roll back out.
const upper=[
  [0,homeR,homeL],
  [.059,[.345,-.305,-.58,.27,.54,-.91],[-.29,-.22,-.57,.29,-.44,.16]],
  [.106,[.17,-.19,-.57,.58,.83,-1.57],[-.4,-.4,-.56,.4,-.52,.06]],
  [.146,[.107,.202,-.49,1.26,.85,-.28],downL],
  [.196,[.135,.443,-.49,1.23,.83,.08],downL],
  [.267,[.209,.422,-.523,1.22,.8,.21],downL],
  [.409,[.226,.397,-.53,1.22,.79,.23],downL],
  [.505,[.218,.313,-.57,1.11,.81,.22],[-.415,-.33,-.58,.37,-.5,.31]],
  [.612,[.256,.012,-.64,.57,.76,-.38],[-.34,-.215,-.64,.22,-.42,.36]],
  [.707,[.428,-.21,-.629,.24,.53,-.55],homeL],
  [.774,homeR,homeL]
]
// Normalized airtime, 76.87–77.54. Back-swing exits the right edge;
// keep the final accelerating downswing close to contact for aerial slams.
const slam=[
  [0,homeR,homeL],
  [.128,[.38,-.218,-.56,.2,.49,-.53],[-.33,-.25,-.62,.21,-.48,.28]],
  [.264,outside,[-.32,-.29,-.65,.17,-.48,.18]],
  [.46,[.78,.21,-.43,.83,.62,-.38],openL],
  [.595,[.45,.425,-.46,1.05,.76,.2],[-.48,-.32,-.66,.21,-.59,-.31]],
  [.715,[.24,.339,-.51,1.18,.75,.17],downL],
  [.774,[.19,.144,-.55,.96,.95,.22],downL],
  [.866,[.113,-.466,-.747,-.28,.82,.28],[-.48,-.41,-.6,.22,-.6,.27]],
  [1,low,[-.349,-.282,-.576,.31,-.54,.46]]
]
const recover=[
  [0,low,slam.at(-1)[2]],
  [.06,[.35,-.401,-.581,-.04,.57,-.28],[-.317,-.179,-.583,.26,-.45,.29]],
  [.175,[.417,-.178,-.62,.31,.45,-.47],[-.31,-.194,-.6,.32,-.46,.57]],
  [.325,homeR,homeL]
]
const launch=[
  [0,homeR,homeL],
  [.04,[.33,-.17,-.65,.24,.47,-.54],[-.3,-.21,-.63,.26,-.44,.43]],
  [.10,outside,downL]
]
const impact=[
  [0,[.32,-.53,-.56,.28,.52,-.3],downL],
  [.39,[.32,-.53,-.56,.28,.52,-.3],downL],
  [.49,[.37,-.25,-.58,.21,.53,-.38],[-.306,-.27,-.61,.27,-.46,.47]],
  [.625,homeR,homeL]
]
export function skillPose(g,ago){
  let p
  if(g.state==='lift'){
    p=track(launch,g.age);p.spread=g.age>.112
  }else if(g.state==='fall'){
    p=track(impact,0)
  }else if(g.state==='slam'){
    const t=g.age/g.duration
    p=track(slam,t);p.spread=t>.297&&t<.71
  }else if(g.state==='walk'){
    const a=ago('upper'),s=ago('slam'),m=ago('meteor')
    if(a<.774&&a<=s&&a<=m)p=track(upper,a)
    else if(s<.325&&s<m)p=track(recover,s)
    else if(m<.625)p=track(impact,m)
  }
  return p
}

// The elbow follows the end of the posed forearm. The upper arm swings
// back to a shoulder behind the camera rather than rotating with the fist.
export function shoulderRig(group){
  const ul=group.getObjectByName('UpperLeft'),ur=group.getObjectByName('UpperRight')
  const delta=new Vector3(),axis=new Vector3(0,0,1),rot=new Quaternion()
  function connect(upper,hand,side,width){
    const p=upper.position
    if(side===1)p.set(0,-.013,.562)
    else p.set(.006,-.011,.407)
    p.multiply(hand.scale).applyQuaternion(hand.quaternion).add(hand.position)
    delta.set(side*.29*width,-.29,.14).sub(p)
    const dist=delta.length()
    upper.scale.z=dist/.4
    upper.quaternion.copy(rot.setFromUnitVectors(axis,delta.normalize()))
  }
  return (l,r,width)=>{connect(ul,l,-1,width);connect(ur,r,1,width)}
}

export const riseTime=.51,fallTime=.86
// User clip, 6.50–9.36: pull back behind the crouching player, climb to
// an oblique view, descend immediately after selection, hold on the beam.
export function ultimateCamera(g,ago,zoom){
  const a=g.age,lerp=MathUtils.lerp
  const floor=g.focus?.y||0
  const distance=.68*zoom,altitude=.61*zoom+floor
  const angle=-Math.atan2(.61*zoom-.83,distance)
  if(g.state==='lift'){
    const pull=smooth(0,.15,a),u=smooth(.15,riseTime,a)
    return {u,back:lerp(2.65*pull,distance,u),
      y:lerp(g.takeEye.y+.56*pull,altitude,u),
      pitch:lerp(lerp(g.takePitch,-.27,pull),angle,u),
      roll:0,fov:70+4*Math.sin(u*Math.PI),visible:a<.049}
  }
  if(g.state==='fall'){
    const t=smooth(0,.215,a)
    return {u:1,back:lerp(distance,5.2,t),y:lerp(altitude,1.83+floor,t),
      pitch:lerp(angle,-.133,t),roll:0,fov:70,visible:false}
  }
  const age=ago('meteor')
  if(age<.52&&g.state==='walk'){
    const t=smooth(.255,.52,age)
    return {u:1,back:5.2*(1-t),y:lerp(1.83+floor,g.eye.y,t)-.21*Math.sin(Math.PI*smooth(0,.27,age)),
      pitch:lerp(-.133,g.pitch,t),roll:0,fov:70,visible:age>=.403}
  }
}
