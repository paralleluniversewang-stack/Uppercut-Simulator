import {Vector3 as V, MathUtils} from 'three'
import {riseTime,fallTime} from './motion.js'
const {clamp}=MathUtils
const spawns=[[0,1],[-6,-2],[7,-6]]
export const wall={x:0,z:-10,w:10,h:4,d:.6}
const up=new V(0,1,0)
export const halfDeck=20
const onDeck=p=> Math.max(Math.abs(p.x),Math.abs(p.z))<=halfDeck
const flatTime=.42,flatRange=8.22
const slamPower=seconds=>Math.min(125,Math.round(49*seconds/flatTime))
const forward=a=>new V(-Math.sin(a),0,-Math.cos(a))
const bot=([x,z])=>({p:new V(x,0,z),v:new V(),hp:200,dead:0,bonus:0,flash:0,wait:0})
export class Game{
  constructor(emit=()=>{}){
    this.emit=emit
    this.keys=new Set()
    this.targets=true
    this.barrier=false
    this.free=false
    this.chargeTime=1.4
    this.reset()
  }
  reset(){
    Object.assign(this,{p:new V(0,0,12),v:new V(),yaw:0,pitch:-.105,ammo:4,reload:0,fire:0,
      state:'walk',age:0,shield:0,decay:0,ground:true,lock:0,cd:{punch:0,slam:0,upper:0},
      kills:0,shots:[],bots:spawns.map(bot),stride:0,jumpWindow:0,hover:0,carry:0,focus:new V(),zoom:false,
      buffered:null,follow:0,quickShot:false,quickMelee:false,lastSlamDamage:0})
    this.keys.clear()
    this.emit('reset')
  }
  get f(){return forward(this.yaw)}
  get aim(){return this.f.multiplyScalar(Math.cos(this.pitch)).setY(Math.sin(this.pitch))}
  get eye(){return this.p.clone().addScaledVector(up,this.keys.has('ControlLeft')&&this.ground?1.12:1.68)}
  get power(){return clamp(this.age/this.chargeTime,0,1)}
  get aiming(){return this.state==='lift'||this.state==='fall'}
  get active(){return this.targets?this.bots.filter(b=>b.hp>0):[]}
  change(s){this.state=s;this.age=0}
  cool(k){this.cd[k]=this.free?0:k==='punch'?4:6}
  input(key,down){
    if(!down){
      this.keys.delete(key)
      if(key==='RMB'&&this.state==='charge')this.dash()
      if(key==='RMB')this.zoom=false
      return
    }
    if(this.keys.has(key))return
    this.keys.add(key)
    if(key==='KeyR'){this.reset();return}
    if(key==='KeyF'){
      this.free=!this.free
      if(this.free)this.cd={punch:0,slam:0,upper:0}
      this.emit('option',this.free?'技能冷却已关闭':'技能冷却已恢复');return
    }
    if(key==='KeyT'){
      this.targets=!this.targets;this.bots=spawns.map(bot)
      this.emit('option',this.targets?'已放置训练靶':'已收起训练靶');return
    }
    if(key==='KeyB'){
      this.barrier=!this.barrier
      this.emit('option',this.barrier?'练习墙已升起':'练习墙已收起');return
    }
    if(this.state==='lift'){
      if(key==='LMB'||key==='KeyQ')this.fall()
      if(key==='RMB')this.zoom=true
      return
    }
    if((this.state==='punch'||this.follow>0)&&(key==='LMB'||key==='KeyV')){
      if(key==='LMB')this.quickShot=true
      else this.quickMelee=true
      return
    }
    if(this.state==='charge'&&(key==='LMB'||key==='KeyV')){
      this.emit('cancel');this.change('walk');this.cool('punch');this.lock=.16;this.keys.delete('LMB');return
    }
    if(key==='Space'&&(this.state==='punch'||this.jumpWindow>0)&&this.p.y>=-.05){
      if(this.state==='punch')this.endDash()
      this.v.copy(this.dir).multiplyScalar(11+this.strength*13).setY(8)
      this.carry=.58;this.jumpWindow=0;this.ground=false;this.emit('jump');return
    }
    // Accept a short early input at the end of the previous move.
    if((this.state==='slam'&&this.duration-this.age<.11||this.state==='walk'&&this.lock>0&&this.lock<.155)
       &&['KeyE','ShiftLeft','RMB','KeyV','KeyQ','LMB'].includes(key)){
      this.buffered={key,ttl:.27};return
    }
    if(this.state!=='walk'&&this.state!=='charge')return
    if(key==='Space'&&this.ground){
      this.v.y=7.9;this.ground=false;this.emit('jump');return
    }
    if(this.lock>0)return
    if(key==='KeyQ'){
      this.takeEye=this.eye;this.takePitch=this.pitch;this.commit=false
      this.carry=this.hover=this.jumpWindow=0
      this.emit('cancel');this.change('lift');this.focus.copy(this.p).setY(0)
      this.focus.clampScalar(.2-halfDeck,halfDeck-.2)
      this.v.setScalar(0);this.zoom=false;this.emit('lift');return
    }
    if(this.state!=='walk')return
    if(key==='RMB'&&!this.cd.punch){
      this.change('charge');this.emit('charge',this.chargeTime)
    }else if(key==='ShiftLeft'&&!this.cd.upper){
      this.carry=this.jumpWindow=0
      this.cool('upper');this.lock=.35;this.ground=false;this.hover=.83
      this.v.copy(this.f).multiplyScalar(2.3).setY(15.2)
      this.emit('upper',this.p.clone().addScaledVector(this.f,1.6))
      for(const b of this.active){
        const d=b.p.clone().sub(this.p)
        if(d.y>-1.6&&d.y<2.6&&d.setY(0).length()<5.1&&d.dot(this.f)>-.35&&this.clear(b)){
          this.damage(b,50,'upper')
          b.v.copy(this.f).multiplyScalar(1.8).setY(15.2);b.wait=.83;b.bonus=0
        }
      }
    }else if(key==='KeyE'&&!this.cd.slam&&this.p.y>=-.1){
      this.carry=this.jumpWindow=this.hover=0
      const dest=this.slamTarget()
      this.start=this.p.clone();this.dest=dest
      this.flatSlam=this.ground||this.p.y<=0
      // At the reachable uppercut apex (~4.6 m), even a short dive can
      // reach the damage cap. Ground travel time stays exactly 420 ms.
      this.duration=this.flatSlam?flatTime:clamp(flatTime+this.p.y*.15+
        Math.max(0,dest.distanceTo(this.p)-flatRange)*.019,flatTime,1.25)
      this.change('slam');this.emit('swoop');this.ground=false;this.v.setScalar(0)
    }else if(key==='KeyV'){
      this.lock=.42;this.emit('melee')
      for(const b of this.active){
        const d=b.p.clone().sub(this.p)
        if(d.length()<3&&d.normalize().dot(this.aim)>.43&&this.clear(b))this.damage(b,30,'melee')
      }
    }else if(key==='LMB')this.shoot()
  }
  clear(b){return !this.barrier||this.p.y>wall.h||b.p.y>wall.h||
    (b.p.z-wall.z)*(this.p.z-wall.z)>=0||Math.abs(this.p.x)>5&&Math.abs(b.p.x)>5}
  get slamDamage(){
    if(this.state!=='slam')return this.lastSlamDamage
    return slamPower(this.flatSlam?flatTime:Math.min(this.age,this.duration))
  }
  get canTargetSlam(){
    if(this.state==='slam')return onDeck(this.dest)
    if(this.state!=='walk'||this.cd.slam>0||this.p.y<-.1)return false
    const p=this.slamTarget()
    if(!onDeck(p))return false
    if(this.barrier){
      const dz=p.z-this.p.z
      const t=dz?(wall.z-this.p.z)/dz:-1
      if(t>=0&&t<=1&&Math.abs(this.p.x+t*(p.x-this.p.x)-wall.x)<wall.w/2+.38&&
        (this.p.y+1.68)*(1-t)<wall.h)return false
      if(Math.abs(p.z-wall.z)<wall.d/2+.38&&Math.abs(p.x-wall.x)<wall.w/2+.38)return false
    }
    return true
  }
  slamTarget(){
    if(this.state==='slam')return this.dest.clone()
    // The guide and cast use the same clamped destination. Looking just
    // above the 15 m limit must not switch off an otherwise valid preview.
    const range=!this.ground&&this.p.y>.45&&this.pitch<-.06?
      clamp((this.p.y+1.68)/-Math.tan(this.pitch),.3,15):flatRange
    return this.p.clone().addScaledVector(this.f,range).setY(0)
  }
  dash(){
    this.strength=this.power;this.dir=this.f;this.change('punch')
    this.duration=(6.5+13.5*this.strength)/45;this.v.setScalar(0)
    this.emit('punch',this.strength)
  }
  endDash(){
    this.change('walk');this.cool('punch');this.lock=.12;this.hover=this.carry=0
  }
  fall(){
    if(this.age<riseTime){this.commit=true;return}
    this.change('fall');this.emit('fall',this.focus.clone())
  }
  shoot(){
    if(this.fire>0||!this.ammo)return
    this.ammo--;this.fire=.30
    if(!this.reload)this.reload=.65
    const side=this.f.cross(up),dir=this.aim,vert=side.clone().cross(dir)
    const offset=Math.random()*Math.PI*2
    for(let i=0;i<11;i++){
      const a=i*2.4+offset,r=.071*Math.sqrt(i/10)
      const v=dir.clone().addScaledVector(side,r*Math.cos(a)).addScaledVector(vert,r*Math.sin(a)).normalize()
      this.shots.push({p:this.eye,v,t:0})
    }
    this.emit('shot')
  }
  damage(b,n,skill){
    if(b.hp<=0)return
    b.hp=Math.max(0,b.hp-n);b.flash=.12
    if(['punch','upper','slam','meteor'].includes(skill)){
      this.shield=Math.min(150,this.shield+(skill==='meteor'?75:30));this.decay=1
    }
    this.emit('hit',b,n,skill)
    if(!b.hp){b.dead=2.6;this.kills++;this.emit('kill',b.p.clone().setY(b.p.y+1))}
  }
  collide(p,r){
    if(!this.barrier||p.y>=wall.h||p.y< -1.9)return false
    const dx=p.x-wall.x,dz=p.z-wall.z,x=wall.w/2+r-Math.abs(dx),z=wall.d/2+r-Math.abs(dz)
    if(x<=0||z<=0)return false
    if(x<z)p.x+=Math.sign(dx||1)*x
    else p.z+=Math.sign(dz||1)*z
    return true
  }
  step(dt){
    const k=s=>+this.keys.has(s),f=this.f
    const move=f.clone().multiplyScalar(k('KeyW')-k('KeyS')).addScaledVector(this.f.cross(up),k('KeyD')-k('KeyA')).normalize()
    this.age+=dt
    for(const name of Object.keys(this.cd))this.cd[name]=Math.max(0,this.cd[name]-dt*(this.aiming?2:1))
    for(const n of ['lock','fire','jumpWindow','hover','decay','carry','follow'])this[n]=Math.max(0,this[n]-dt)
    if(this.buffered){
      const {key}=this.buffered
      if((this.buffered.ttl-=dt)<=0)this.buffered=null
      else if(!this.lock&&this.state==='walk'){
        this.buffered=null
        const held=this.keys.delete(key)
        this.input(key,true)
        if(!held)this.input(key,false)
      }
    }
    if(!this.decay)this.shield=Math.max(0,this.shield-dt*3)
    if(this.ammo<4){
      this.reload-=dt
      if(this.reload<=0){this.ammo++;this.reload=this.ammo===4?0:.65;this.emit('reload')}
    }
    if(this.state==='lift'){
      if(!this.commit)this.focus.addScaledVector(move,dt*14)
      this.focus.clampScalar(.2-halfDeck,halfDeck-.2)
      if(this.age>=4||this.commit&&this.age>=riseTime)this.fall()
    }else if(this.state==='fall'){
      if(this.age>=fallTime){
        this.p.copy(this.focus);this.ground=true;this.change('walk');this.lock=.32
        this.emit('meteor',this.p.clone())
        for(const b of this.active){
          const d=this.p.distanceTo(b.p)
          if(d<=8){
            this.damage(b,d<2.05?300:Math.round(200-150*(d-2)/6),'meteor')
            b.v.subVectors(b.p,this.p).normalize().multiplyScalar(5).setY(6)
          }
        }
      }
    }else if(this.state==='slam'){
      const t=Math.min(1,this.age/this.duration)
      this.p.lerpVectors(this.start,this.dest,t);this.p.y+=4*t*(1-t)*(this.start.y>.5?.34:1)
      if(this.collide(this.p,.38)){this.dest.z=this.p.z;this.dest.x=this.p.x}
      if(t>=1){
        this.lastSlamDamage=this.slamDamage
        this.change('walk');this.cool('slam');this.lock=.12;this.ground=onDeck(this.p)
        this.emit('slam',this.p.clone(),f,this.lastSlamDamage)
        for(const b of this.active){
          const d=b.p.clone().sub(this.p),l=d.dot(f)
          if(Math.abs(d.y)<2.3&&l>=-1.15&&l<8&&Math.abs(d.dot(this.f.cross(up)))<1.6+.62*l&&this.clear(b)){
            this.damage(b,this.lastSlamDamage,'slam')
            b.v.copy(d).multiplyScalar(-1.8).addScaledVector(f,3).setY(4.7);b.bonus=0
          }
        }
      }
    }else if(this.state==='punch'){
      this.p.addScaledVector(this.dir,45*Math.min(dt,this.duration-this.age+dt))
      const blocked=this.collide(this.p,.42)
      const b=this.active.find(b=>Math.abs(b.p.y-this.p.y)<1.8&&b.p.clone().sub(this.p).setY(0).length()<1.17&&this.clear(b))
      if(b){
        this.damage(b,Math.round(50+50*this.strength),'punch')
        this.follow=.115
        b.v.copy(this.dir).multiplyScalar(17+22*this.strength).setY(4.7)
        b.bonus=Math.round(50+100*this.strength);b.wait=0
        this.endDash()
      }else if(blocked||this.age>=this.duration){
        this.endDash()
        if(!blocked)this.jumpWindow=.11
        else this.emit('wall',this.p.clone().addScaledVector(this.dir,.46).setY(this.p.y+1))
      }
    }else{
      if(this.quickShot){this.quickShot=false;this.shoot()}
      if(this.quickMelee){
        this.quickMelee=false
        for(const b of this.active)if(b.p.distanceTo(this.p)<3&&b.p.clone().sub(this.p).dot(f)>0&&this.clear(b))
          this.damage(b,30,'melee')
        this.emit('melee');this.lock=.39;this.follow=0
      }
      if(this.state==='walk'&&!this.lock&&k('LMB'))this.shoot()
      const speed=this.state==='charge'?1.85:k('ControlLeft')?3:5.5
      const a=this.ground?1:Math.min(1,dt*(this.carry?1.45:this.hover?3:6))
      for(const n of ['x','z'])this.v[n]+=(move[n]*speed-this.v[n])*a
      const prev=this.p.y
      this.v.y-=(this.hover&&this.v.y<1?6:25)*dt
      this.p.addScaledVector(this.v,dt)
      this.collide(this.p,.4)
      this.ground=this.p.y<=0&&prev>=0&&onDeck(this.p)
      if(this.ground){
        if(this.v.y< -6)this.emit('land',this.v.y)
        this.p.y=this.v.y=0;this.carry=0
        this.stride+=move.length()*speed*dt
        if(this.stride>2.2){this.stride=0;this.emit('step')}
      }
      if(this.state==='charge'&&this.age>=2)this.dash()
    }
    if(this.p.y< -12&&!this.aiming){this.reset();return}
    if(this.targets)this.bots.forEach((b,i)=>{
      if(!b.hp){if((b.dead-=dt)<=0)this.bots[i]=bot(spawns[i]);return}
      b.flash=Math.max(0,b.flash-dt);b.wait=Math.max(0,b.wait-dt)
      b.v.y-=dt*(b.wait&&b.v.y<1?6:25)
      const prev=b.p.y
      b.p.addScaledVector(b.v,dt)
      if(this.collide(b.p,.45)){
        if(b.bonus){this.damage(b,b.bonus,'wall');this.emit('wall',b.p.clone().add(up))}
        b.v.x=b.v.z=b.bonus=0
      }
      if(b.p.y<=0&&prev>=0&&onDeck(b.p)){
        b.v.setScalar(0);b.p.y=b.bonus=0
      }
      if(b.p.y< -4)this.damage(b,b.hp,'out')
    })
    this.shots=this.shots.filter(s=>{
      const parts=Math.ceil(dt*80/.22)
      for(let i=0;i<parts;i++){
        s.t+=dt/parts;s.p.addScaledVector(s.v,80*dt/parts)
        if(s.t>.8||s.p.y<0||this.collide(s.p,.02))return false
        for(const b of this.active){
          const h=s.p.y-b.p.y
          if(h>0&&h<2.1&&Math.hypot(s.p.x-b.p.x,s.p.z-b.p.z)<(h>1.56?.36:.54)){
            this.damage(b,(h>1.56?12:6)*clamp(1-(s.t*80-15)*.045,.3,1),'shot')
            return false
          }
        }
      }
      return true
    })
  }
}
