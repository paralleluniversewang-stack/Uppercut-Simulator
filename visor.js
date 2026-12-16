import atlas from './ult-frame.txt'
// In-game HUD atlas sampled from the user's second clip, at 00:40.333.
// The opaque parts are composited under the live counters and cooldowns.
const sheet=new Image()
sheet.src=atlas.trim()
const make=(w,h)=>{
  const out=document.createElement('canvas')
  out.width=w;out.height=h
  return out
}
const icon=make(103,115),ult=make(96,96),skills=make(171,46),gun=make(76,40)
sheet.onload=()=>{
  const a=icon.getContext('2d')
  a.beginPath()
  const path=[[77,603],[89,591],[119,575],[132,575],[162,591],[172,607],[170,632],[164,651],[170,652],[156,668],[122,684],[90,666],[79,653],[86,652],[76,638]]
  path.forEach(([x,y],i)=>i?a.lineTo(x-73,y-571):a.moveTo(x-73,y-571))
  a.closePath();a.clip();a.drawImage(sheet,-73,-571)
  const b=ult.getContext('2d')
  b.beginPath();b.arc(48,48,48,0,Math.PI*2);b.clip();b.drawImage(sheet,-592,-558)
  const d=skills.getContext('2d')
  for(let i=0;i<3;i++){
    d.save();d.translate(i*57,0)
    d.beginPath();d.moveTo(17,1);d.lineTo(56,4);d.lineTo(40,44);d.lineTo(0,41);d.closePath();d.clip()
    d.drawImage(sheet, -(974+i*49),-605-i*3);d.restore()
  }
  const e=gun.getContext('2d')
  e.drawImage(sheet,-1137,-618)
  const px=e.getImageData(0,0,76,40)
  for(let i=0;i<px.data.length;i+=4){
    px.data[i+3]=Math.max(0,Math.min(255,(px.data[i]-120)*2.6))
    px.data[i]=px.data[i+1]=px.data[i+2]=255
  }
  e.putImageData(px,0,0)
}
const tau=Math.PI*2
export function visor(c,w,h,g,t){
  const s=Math.min(h/720,w/1100)
  const draw=(str,x,y,size,col='white',align='left')=>{
    c.fillStyle=col;c.textAlign=align
    c.font='italic 600 '+size+'px "Barlow Condensed",Bahnschrift, Arial,sans-serif'
    c.fillText(str,x,y)
  }
  c.save()
  c.translate(0,h-720*s)
  c.scale(s,s)
  c.shadowColor='#000b';c.shadowBlur=5*s;c.shadowOffsetY=s
  c.translate(.055*w/s-73,0)
  c.drawImage(icon,73,571)
  c.transform(1,-.07,-.25,1,179,635)
  draw(250+Math.ceil(g.shield),-3,-9,31)
  draw('/',48,-9,15,'#71e3ff')
  draw(250+Math.ceil(g.shield),58,-9,14)
  const full=10+Math.ceil(g.shield/25),len=142/full
  for(let i=0;i<full;i++){
    c.fillStyle=i<10?'#fff':'#299bff';c.fillRect(i*len,0,len-1.2,16)
  }
  c.fillStyle='#10213eaa';c.fillRect(1,24,140,3)
  c.fillStyle='#b5cde6';c.beginPath();c.moveTo(116,22);c.lineTo(120,28);c.lineTo(112,28);c.fill()
  c.restore()
  c.save()
  c.translate(w/2,h-114*s);c.scale(s,s)
  c.shadowBlur=13;c.shadowColor='#035bff'
  c.strokeStyle='rgba(200,242,255,.82)';c.lineWidth=1.5
  c.beginPath();c.arc(0,0,62,0,tau);c.stroke()
  c.globalAlpha=.44+.1*Math.sin(t*4)
  c.fillStyle='#1248ff';c.beginPath();c.arc(0,0,60,0,tau);c.fill();c.globalAlpha=1
  c.drawImage(ult,-48,-48)
  c.shadowColor='#0045ff';c.shadowBlur=6
  c.strokeStyle='#57edff';c.lineWidth=3
  c.beginPath();c.arc(0,0,47,t*4,t*4+1.32);c.stroke()
  c.beginPath();c.ellipse(0,65,16,13,0,0,tau);c.fillStyle='#fff';c.fill()
  c.shadowBlur=0;draw('Q',0,71,17,'#11243a','center')
  c.restore()
  c.save()
  c.translate(w-310*s,h-117*s);c.scale(s,s)
  c.shadowBlur=5;c.shadowColor='#000c';c.shadowOffsetY=2
  for(const [i,name] of ['upper','slam','punch'].entries()){
    c.save();c.translate(6+i*49,3*i)
    const cd=g.cd[name]
    c.globalAlpha=cd>0?.28:1
    c.drawImage(skills,57*i,0,57,46,0,0,57,46)
    c.globalAlpha=1
    if(cd>0)draw(cd>=1?Math.ceil(cd):cd.toFixed(1),28,33,26,'white','center')
    c.transform(1,.055,-.32,1,0,48)
    c.fillStyle='#ffffffda'
    if(i<2){
      c.fillRect(-3,0,i===0?42:26,17)
      c.shadowBlur=0;c.shadowOffsetY=0
      draw(i?'E':'左 SHIFT',i?10:18,13,i?13:10,'#14212c','center')
    }else{
      c.beginPath();c.roundRect(8,0,10,17,5);c.fill()
      c.fillStyle='#ff9226';c.fillRect(13,0,5,8)
    }
    c.restore()
  }
  c.drawImage(gun,165,14)
  draw(g.ammo,213,11,23);draw('/ 4',226,12,13)
  c.strokeStyle='#15ddec';c.lineWidth=3
  c.beginPath();c.moveTo(245,57);c.lineTo(260,19);c.stroke()
  c.restore()
}
