import { Vector3 } from 'three'

// Positions refer to feet. A box is centred in XZ, from base (usually
// zero) up to h. Thin elevated boxes can be crossed underneath or landed on.
const epsilon = 1e-6
const stepHeight = .26
const radius = .4
const playerHeight = 1.84

// A yawed solid stores a world centre but local width and depth. Apply
// the inverse Three.js Y rotation to a relative position or a direction.
function localX(s,x,z){
  return s.cos===undefined?x:x*s.cos-z*s.sin
}
function localZ(s,x,z){
  return s.cos===undefined?z:z*s.cos+x*s.sin
}
export function inside(s,x,z,pad=0) {
  const dx=x-s.x,dz=z-s.z
  return Math.abs(localX(s,dx,dz))<s.w/2+pad-epsilon &&
         Math.abs(localZ(s,dx,dz))<s.d/2+pad-epsilon
}

// Conservative world bounds for culling and rasterisation. Expand in
// local space first so a padded corner isn't lost at an oblique angle.
export function halfSpanX(s,pad=0){
  return s.cos===undefined?s.w/2+pad:Math.abs(s.cos)*(s.w/2+pad)+Math.abs(s.sin)*(s.d/2+pad)
}
export function halfSpanZ(s,pad=0){
  return s.cos===undefined?s.d/2+pad:Math.abs(s.cos)*(s.d/2+pad)+Math.abs(s.sin)*(s.w/2+pad)
}

export function floorHeight(solids,x,z,ceiling=Infinity,pad=0) {
  let floor=0
  for (const s of solids) {
    if(s.h>floor && s.h<=ceiling+epsilon && inside(s,x,z,pad)) floor=s.h
  }
  return floor
}

// Explicit landing surfaces may include high decks and roofs. Keep the
// takeoff level while both points share a ceiling; outside it, aim from above.
export function landingArea({solids,landingSolids,maxLanding=2.4},cursor,origin){
  const surfaces=landingSolids??solids
  function settle(){
    for(let pass=0;pass<4;pass++){
      let limit=landingSolids?Infinity:maxLanding
      if(landingSolids&&origin){
        for(const s of solids){
          if(s.base>=origin.y+playerHeight-epsilon && inside(s,origin.x,origin.z,radius)
             && inside(s,cursor.x,cursor.z,radius))limit=Math.min(limit,s.base-playerHeight)
        }
      }
      cursor.y=floorHeight(surfaces,cursor.x,cursor.z,limit,radius)
      // Railings, walls and low beams remain solid even if they aren't targets.
      if(!resolveBody(solids,cursor,cursor.y,false).blocked)return true
    }
    return false
  }
  if(!settle()&&origin){
    // Two opposing walls can push the marker back and forth in a narrow gap.
    cursor.copy(origin)
    settle()
  }
  return cursor
}

// Shorten the third-person camera arm when it would enter the scenery.
export function cameraClearance(solids,anchor,eye){
  if(!obstructed(solids,anchor,eye))return 1
  const sample=anchor.clone()
  let low=0,high=1
  for(let i=0;i<8;i++){
    const t=(low+high)*.5
    sample.lerpVectors(anchor,eye,t)
    if(obstructed(solids,anchor,sample))high=t
    else low=t
  }
  return Math.max(0,low-.18/Math.max(.18,anchor.distanceTo(eye)))
}

// Intersect the entire segment, including very thin walls between ticks.
export function obstructed(solids,a,b) {
  const vx=b.x-a.x, dy=b.y-a.y, vz=b.z-a.z
  for(const s of solids) {
    const ax=a.x-s.x,az=a.z-s.z,w=s.w/2,d=s.d/2,low=s.base??0
    const x=localX(s,ax,az),z=localZ(s,ax,az)
    const dx=localX(s,vx,vz),dz=localZ(s,vx,vz)
    let enter=0,exit=1
    if(dx) {
      const t=(-w-x)/dx,u=(w-x)/dx
      enter=Math.max(enter,Math.min(t,u));exit=Math.min(exit,Math.max(t,u))
      if(enter>exit)continue
    }else if(Math.abs(x)>w)continue
    if(dz) {
      const t=(-d-z)/dz,u=(d-z)/dz
      enter=Math.max(enter,Math.min(t,u));exit=Math.min(exit,Math.max(t,u))
      if(enter>exit)continue
    }else if(Math.abs(z)>d)continue
    const y0=a.y+enter*dy,y1=a.y+exit*dy
    if(Math.max(y0,y1)>=low && Math.min(y0,y1)<=s.h)return true
  }
  return false
}

// The simulation runs at 120 Hz. Resolve support and head clearance before
// applying lateral separation, so a stair tread doesn't count as a wall hit.
export function resolveBody(solids,p,prevY,walking,r=radius,height=playerHeight) {
  let top=Infinity
  const step=walking?stepHeight:0
  for(const s of solids) {
    if(s.base>=prevY+height-epsilon && inside(s,p.x,p.z,r))top=Math.min(top,s.base-height)
  }
  const head=p.y>top
  if(head)p.y=top
  const limit=Math.min(top,prevY+step)
  let floor=floorHeight(solids,p.x,p.z,limit,r)
  let blocked=false
  for(const s of solids) {
    if(s.h<=Math.max(p.y,floor)+epsilon || (s.base??0)>=Math.max(p.y,floor)+height-epsilon)continue
    const x=p.x-s.x,z=p.z-s.z,dx=localX(s,x,z),dz=localZ(s,x,z)
    const px=s.w/2+r-Math.abs(dx),pz=s.d/2+r-Math.abs(dz)
    if(px<=epsilon || pz<=epsilon)continue
    // Move out along the nearest face normal, preserving tangential travel.
    const c=s.cos??1,sn=s.cos===undefined?0:s.sin
    if(px<pz){
      const push=Math.sign(dx||1)*px
      p.x+=push*c;p.z-=push*sn
    }else{
      const push=Math.sign(dz||1)*pz
      p.x+=push*sn;p.z+=push*c
    }
    blocked=true
  }
  if(blocked)floor=floorHeight(solids,p.x,p.z,limit,r)
  const ground=prevY>=0 && p.y<=floor+step+epsilon && p.y<=prevY+epsilon
  if(ground)p.y=floor
  return {ground,blocked,head}
}

// Sample a short arc once and use those same samples in the simulation.
// A side collision halts horizontal travel and drops onto the near-side
// surface. Head clearance and step-ups share the walking collision rules.
export function slamPath(solids,start,dir,range,flat,slope) {
  if(slope>0) {
    // The first visible upper surface on the downward aim ray takes priority.
    for(const s of solids) {
      const t=(start.y+1.68-s.h)/slope
      if(t>=.3 && t<range && s.h<=start.y && inside(s,start.x+dir.x*t,start.z+dir.z*t))range=t
    }
  }
  const apex=flat?1:.34
  const end=start.clone().addScaledVector(dir,range)
  // Only test solids in this cast's horizontal extent for each sample.
  const midX=(start.x+end.x)/2,midZ=(start.z+end.z)/2
  const halfW=Math.abs(start.x-end.x)/2,halfD=Math.abs(start.z-end.z)/2
  const nearby=solids.filter(s=>Math.abs(s.x-midX)<=halfW+halfSpanX(s,radius) &&
    Math.abs(s.z-midZ)<=halfD+halfSpanZ(s,radius))
  end.y=floorHeight(nearby,end.x,end.z,start.y+apex,radius)
  const count=Math.max(16,Math.ceil(range/.12))
  const path=[start.clone()]
  for(let i=1;i<=count;i++) {
    const t=i/count,prev=path[i-1]
    const p=new Vector3().lerpVectors(start,end,t)
    p.y+=4*t*(1-t)*apex
    const {blocked}=resolveBody(nearby,p,prev.y,false)
    if(blocked) {
      const landing=prev.clone()
      landing.y=floorHeight(nearby,prev.x,prev.z,prev.y,radius)
      // Maintain vertical travel time after hitting a wall in midair.
      const steps=Math.max(1,count-i+1,Math.ceil((prev.y-landing.y)/.15))
      for(let j=1;j<=steps;j++)path.push(new Vector3().lerpVectors(prev,landing,j/steps))
      break
    }
    path.push(p)
  }
  return path
}
