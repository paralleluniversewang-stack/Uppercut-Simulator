import {Vector3} from 'three'
import {visor} from './visor.js'
import {smooth,fallTime,riseTime} from './motion.js'
const $=id=>document.getElementById(id)
const tau=Math.PI*2
export function overlay(g,camera){
  const canvas=$('fx'),c=canvas.getContext('2d')
  let w,h,x,y,flash=0,kill=0,shot=0,ttl=0,pop=[]
  const text=(s,v)=>{if($(s).textContent!==String(v))$(s).textContent=v}
  function resize(){
    const r=Math.min(1.5,devicePixelRatio)
    w=innerWidth;h=innerHeight;x=w/2;y=h/2
    canvas.width=w*r;canvas.height=h*r;c.setTransform(r,0,0,r,0,0)
  }
  function event(s,a,b,skill){
    if(s==='reset'){pop=[];flash=shot=ttl=kill=0}
    if(s==='option'){ttl=.85;text('toast',a)}
    if(s==='shot')shot=.115
    if(s==='kill')kill=.75
    if(s==='hit'){
      flash=.16
      const prior=pop.find(p=>p.bot===a&&p.life>.56&&p.skill===skill)
      if(prior)prior.n+=b
      else pop.push({p:a.p.clone().add(new Vector3(0,g.human?1.96:2.5,0)),bot:a,n:b,life:.72,skill})
    }
  }
  function line(a,b,d,e,col,width=2){
    c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  function label(s,a,b,size=15,col='#fff'){
    c.fillStyle=col;c.textAlign='center';c.font='bold '+size+'px "Barlow Condensed",Bahnschrift, Microsoft YaHei UI, sans-serif'
    c.shadowColor='#061939';c.shadowBlur=4;c.fillText(s,a,b);c.shadowBlur=0
  }
  function screen(v,cam=camera){
    const p=v.clone().project(cam)
    return [x+p.x*x,y-p.y*y,p.z>1||p.z< -1]
  }
  function streaks(t){
    for(let i=0;i<85;i++){
      const a=i*2.39,l=.32+((t*4+i*.713)%1)*.97
      const dx=Math.cos(a)*x,dy=Math.sin(a)*y
      line(x+l*dx,y+l*dy,x+(l+.14)*dx,y+(l+.14)*dy,'rgba(255,255,255,'+(.13+i%5*.08)+')',i%3+.3)
    }
  }
  function glow(a,b,r,col){
    const gr=c.createRadialGradient(a,b,0,a,b,r)
    gr.addColorStop(0,col);gr.addColorStop(1,col.startsWith('#')?col+'00':col.replace(/,[^,]*\)$/,',0)'))
    c.fillStyle=gr;c.fillRect(a-r,b-r,r*2,r*2)
  }
  function charge(t,right,cam){
    const [rx,ry]=screen(right.position,cam),p=g.power
    c.save();c.globalCompositeOperation='lighter'
    glow(rx,ry,h*.38,'rgba(0,65,255,'+(.36+p*.46)+')')
    c.shadowColor='#164cff';c.shadowBlur=10
    for(let i=0;i<7;i++){
      const a=i*2.47+t*1.7,len=(.115+.21*p)*h
      let px=rx+Math.cos(a)*h*.14,py=ry+Math.sin(a)*h*.14
      for(let j=1;j<=6;j++){
        const l=h*.14+len*j/6,ang=a+.18*Math.random()
        const nx=rx+l*Math.cos(ang),ny=ry+l*Math.sin(ang)
        line(px,py,nx,ny,'rgba(80,170,255,'+(1-j/7)*p+')',Math.random()*2.8+.6)
        px=nx;py=ny
      }
    }
    c.restore()
    for(let i=0;i<4;i++){
      const top=y+57-i*8,width=42-i*4
      c.beginPath();c.moveTo(x-width,top);c.lineTo(x+width,top);c.lineTo(x+width-3,top-6);c.lineTo(x-width+3,top-6);c.closePath()
      c.fillStyle=p>=(i+1)/4-.01?(p>.986?'white':'#43dfff'):'#032b56a8'
      c.shadowColor='#004dff';c.shadowBlur=8;c.fill();c.shadowBlur=0
    }
    label('左键取消',x,y+81,13)
  }
  function transition(t,ago){
    c.save()
    c.globalCompositeOperation='lighter'
    if(g.state==='lift'&&g.age<riseTime){
      const a=Math.sin(Math.PI*smooth(.08,riseTime,g.age))
      c.globalAlpha=a*.19
      glow(x,h*.86,h*.75,'#246dfc')
      for(let i=0;i<42;i++){
        const b=((t*2.6+i*.381)%1)*1.45*h,dx=(.31+.68*(i*.637%1))*x*(i%2?1:-1)
        line(x+dx,b,x+dx*.93,b-h*(.05+.021*(i%7)),'#b4eaff87',1+i%2)
      }
    }
    if(g.state==='fall'){
      c.globalAlpha=.35*Math.sin(Math.PI*smooth(0,.215,g.age))
      streaks(t)
      glow(x,h*.69,h*.58,'#2358ec')
    }
    const m=ago('meteor'),s=ago('slam'),age=Math.min(m,s)
    if(age<.33){
      const a=1-smooth(.01,.33,age),r=m<s?.47:.63
      c.globalAlpha=a
      glow(x,h*.86,h*r*.81,'rgba(255,130,36,'+.71*a+')')
      glow(x,h*.83,h*r*.56,'#a6d3ff')
      glow(x,h*.84,h*r*.28,'#fffbee')
      for(let i=0;i<15;i++){
        const theta=-Math.PI*(.04+.92*(i/14)),dx=Math.cos(theta),dy=Math.sin(theta)
        const d=h*r*(.06+age*1.48)*(1+.29*Math.sin(i*5))
        line(x+d*dx,h*.90+d*dy,x+d*1.5*dx,h*.90+d*1.5*dy,i%3?'#ffa64ec0':'#68cdff',1+i%4)
      }
    }
    c.restore()
  }
  function draw(active,dt,t,right,cam,ago){
    c.clearRect(0,0,w,h)
    if(!active)return
    flash-=dt;kill-=dt;shot-=dt;ttl-=dt
    if(ttl<=0)text('toast','')
    transition(t,ago)
    visor(c,w,h,g,t)
    for(const b of g.active){
      if(!g.aiming&&!g.clear(b))continue
      const [a,u,out]=screen(b.p.clone().add(new Vector3(0,g.human?1.83:2.33,0)))
      if(out||!g.aiming&&b.p.distanceTo(g.p)<1.3)continue
      const width=Math.max(32,Math.min(g.human?h*.088:90,h*1.04/b.p.distanceTo(camera.position)))
      c.fillStyle='#1a2639ce';c.fillRect(a-width/2-1,u-1,width+2,7)
      c.fillStyle='#ff382c';c.fillRect(a-width/2,u,width*b.hp/200,5)
      for(let j=1;j<8;j++){c.fillStyle='#1c1724a8';c.fillRect(a-width/2+width*j/8,u,1,5)}
    }
    for(const p of pop){
      p.life-=dt
      const [a,b,out]=screen(p.p)
      if(out)continue
      c.globalAlpha=Math.min(1,Math.max(0,p.life*4))
      label((p.skill==='wall'?'撞墙  ':'')+Math.round(p.n),a+26,b-(.72-p.life)*71,23,'#ffe378')
    }
    pop=pop.filter(p=>p.life>0);c.globalAlpha=1
    if(g.aiming){
      if(g.state==='lift'){
        const r=h*.044
        c.beginPath();c.arc(x,y,r,0,tau)
        c.lineWidth=2;c.strokeStyle='#ffffffdd';c.stroke()
        label(Math.ceil(4-g.age)+'s',x,y+r+22,17)
        if(g.age>=riseTime){
          label('左键 落下',x-r-47,y+5,13)
          label('右键 拉远',x+r+47,y+5,13)
        }
      }
      return
    }
    if(ago('meteor')<.4)return
    if(g.state==='punch'||g.carry>.32)streaks(t)
    if(g.state==='charge')charge(t,right,cam)
    if(shot>0){
      const a=x*.71,b=y*1.29
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha=shot/.115
      glow(a,b,h*.1,'#ffa429')
      for(let i=-2;i<=2;i++)line(a,b,x+i*13,y+Math.abs(i)*6,'#ffdc9dbb',1.3)
      c.restore()
    }
    if(g.state==='slam'||ago('slam')<.52){
      const damage=g.slamDamage
      label(String(damage),x,y+Math.max(32,h*.053),22,damage===125?'#ffda66':'#fff')
    }
    if(kill>0)label('消灭了  '+(g.human?'安娜':'训练机器人')+'    '+g.kills,x,y+108,19,'#fff3bf')
    for(let i=0;i<4;i++){
      const a=Math.PI*.5*i,dx=Math.cos(a),dy=Math.sin(a)
      for(const [width,col] of [[3,'#530a2788'],[1.5,'#ff617b']])
        line(x+dx*5,y+dy*5,x+dx*11,y+dy*11,col,width)
      if(flash>0){
        const k=a+Math.PI*.25
        line(x+Math.cos(k)*9,y+Math.sin(k)*9,x+Math.cos(k)*20,y+Math.sin(k)*20,kill>0?'#ff4325':'#fffcab',3)
      }
      if(g.state!=='charge'){
        c.save();c.translate(x,y);c.scale(h/720,h/720)
        c.fillStyle=i<g.ammo?'#25baff':'#00255180'
        c.shadowBlur=5;c.shadowColor='#0051ca'
        if(!i)line(-89,63,89,63,'#c3f8ff66',1)
        c.translate(-53+i*27,i===0||i===3?58:52)
        c.beginPath();c.moveTo(0,4);c.lineTo(5,0);c.lineTo(21,0);c.lineTo(26,4);c.lineTo(22,9);c.lineTo(4,9);c.fill();c.restore()
      }
    }
    c.fillStyle='#fff';c.fillRect(x-1,y-1,2,2)
  }
  return {event,draw,resize}
}
