// Browser pointer-lock can emit a synthetic large delta on a cursor warp.
// Keep ordinary deltas unfiltered. A sudden large sample needs a second,
// similar movement in the same direction, as in a real flick.
export class LookInput {
  constructor(){this.reset()}
  reset(){
    this.pending=null
    this.last=null
    this.x=0;this.y=0
  }
  sample(dx,dy,mult,time){
    const pixels=Math.hypot(dx,dy)
    if(!Number.isFinite(pixels)||!Number.isFinite(time)||!pixels)return
    if(pixels>900||pixels*mult>1.35){
      this.pending=null
      return
    }
    const current={dx,dy,pixels,mult,time}
    const agrees=p=>p&&time>=p.time&&time-p.time<=35&&
      Math.min(p.pixels,pixels)*4>=Math.max(p.pixels,pixels)&&
      p.dx*dx+p.dy*dy>.68*p.pixels*pixels
    const confirmed=agrees(this.pending)
    if(confirmed)this.add(this.pending)
    this.pending=null
    if(!confirmed&&!agrees(this.last)&&(pixels>165||pixels*mult>.265)){
      this.pending=current
      return
    }
    this.add(current)
  }
  add(p){
    this.x+=p.dx*p.mult
    this.y+=p.dy*p.mult
    this.last=p
  }
  consume(dt){
    // Distribute large batches after a slow frame, without a long tail.
    const length=Math.hypot(this.x,this.y)
    if(!length)return null
    const limit=Math.min(.46,Math.max(.13,dt*31))
    const ratio=Math.min(1,limit/length)
    const move={x:this.x*ratio,y:this.y*ratio}
    const remaining=Math.min(1-ratio,limit*1.6/length)
    this.x*=remaining;this.y*=remaining
    return move
  }
}
