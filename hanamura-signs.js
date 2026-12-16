// Sign artwork is rasterised once, locally, then reused by the map's texture cache.
const kai='"Yuji Boku","KaiTi","STKaiti","Kaiti SC","UD Digi Kyokasho N-B","Yu Mincho",serif'
const mincho='"Yu Mincho","STKaiti","SimSun",serif'
const gothic='"Noto Sans JP","Yu Gothic","Microsoft YaHei",sans-serif'
const heavy='Impact,"Arial Black",sans-serif'

export function lettering(text,aspect,bg='#a92522',fg='#fff4c9',vertical=false){
  const out=document.createElement('canvas')
  const n=aspect>5?1024:768
  const w=out.width=Math.max(40,Math.round(n*Math.min(aspect,1)))
  const h=out.height=Math.max(40,Math.round(n*Math.min(1/aspect,1)))
  const p=out.getContext('2d'),unit=Math.min(w,h)
  let seed=131
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const rect=(c,x,y,d,l)=>{p.fillStyle=c;p.fillRect(x,y,d,l)}
  const circle=(c,x,y,r)=>{p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill()}
  const gradient=(...stops)=>{
    const g=p.createLinearGradient(0,0,0,h)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
    return g
  }
  function outline(c,d,r){
    p.strokeStyle=c;p.lineWidth=r
    p.strokeRect(d,d,w-d*2,h-d*2)
  }
  function type(s,x,y,width,height,font,color,bold=700,skew=0){
    p.save()
    // Impact is already heavy. Synthetic bold closes the counters of R/A.
    p.font=(font===heavy||font===kai?400:bold)+' 120px '+font
    if(font===heavy)p.letterSpacing='3.5px'
    p.textAlign='center';p.textBaseline='middle'
    const bounds=p.measureText(s)
    const natural=bounds?.width||120*Array.from(s).length
    const asc=bounds?.actualBoundingBoxAscent??52,desc=bounds?.actualBoundingBoxDescent??53
    p.translate(x,y);p.transform(1,0,skew,1,0,0)
    p.scale(width/natural,height/Math.max(50,asc+desc))
    p.fillStyle=color;p.fillText(s,0,(asc-desc)/2)
    p.restore()
  }
  function fibre(amount){
    for(let i=0;i<Math.round(w*h/94);i++){
      p.globalAlpha=rnd()*amount
      rect(i%3?'#532b19':'#fff7cc',rnd()*w,rnd()*h,rnd()*5+1,.6+rnd()*1.6)
    }
    p.globalAlpha=1
  }
  function seal(x,y,size){
    rect('#ac2d20',x-size/2,y-size/2,size,size)
    p.strokeStyle='#f8c58e';p.lineWidth=size*.043
    p.strokeRect(x-size*.419,y-size*.419,size*.838,size*.838)
    type('花',x,y,size*.72,size*.64,mincho,'#ffdab2')
  }
  function blossom(x,y,r,color){
    p.save();p.translate(x,y)
    for(let i=0;i<5;i++){
      p.rotate(Math.PI*.4)
      p.fillStyle=color;p.beginPath();p.ellipse(0,-r*.57,r*.28,r*.43,0,0,Math.PI*2);p.fill()
    }
    circle(bg,0,0,r*.23)
    p.restore()
  }
  if(bg)rect(bg,0,0,w,h)
  if(vertical){
    const wallScroll=/^(雲外蒼天|明鏡止水|花鳥風月|一期一会)$/.test(text)
    const dojo=bg==='#ab3727',hotel=text==='ホテル',sushi=text==='寿司レストラン'
    if(bg){
      rect(gradient('#2f070638','#ffc97e0d','#fff3de26','#44120838'),0,0,w,h)
      fibre(wallScroll?.2:.12)
    }
    if(wallScroll){
      for(const t of [0,.973])rect('#884120',t*w,0,w*.027,h)
      outline('#945224',w*.045,w*.008)
      outline('#ebb16b',w*.063,w*.01)
      for(let j=0;j<4;j++){
        const x=j%2?w*.93:w*.07,y=j<2?w*.07:h-w*.07
        rect('#ab692c',x-w*.024,y-w*.024,w*.048,w*.048)
      }
    }else if(!dojo){
      outline(fg,w*.044,w*.018)
      if(!sushi){
        blossom(w*.5,h*.1,w*.104,fg)
        for(const y of [.88,.902])rect(fg,w*.25,y*h,w*.5,w*.022)
      }
    }else{
      for(const x of [.05,.95])rect('#60291d8f',x*w,0,w*.008,h)
    }
    const letters=Array.from(text),span=wallScroll?.855:sushi?.9:dojo?.93:.68
    const advance=h*span/letters.length,d=Math.min(w*.74,advance*.93)
    for(let i=0;i<letters.length;i++){
      p.save()
      const lively=wallScroll||dojo
      p.translate(w*.5+(lively?d*(rnd()-.5)*.054:0),h*.5+advance*(i-(letters.length-1)/2))
      if(lively)p.rotate((rnd()-.53)*.132)
      const glyph=letters[i]==='ー'?'丨':letters[i]
      const isShop=hotel||sushi
      if(hotel){p.shadowColor='#fd3c6c';p.shadowBlur=d*.13}
      type(glyph,0,0,d*1.02,d*.93,isShop?gothic:kai,fg,isShop?900:600,lively?-.093:0)
      p.restore()
    }
    if(wallScroll)seal(w*.782,h*.886,w*.123)
    return out
  }

  if(text.startsWith('RIKIMARU')){
    rect(gradient('#d9481f','#bf2f14','#e54910'),0,0,w,h)
    for(let i=1;i<11;i++)rect('#631c1433',i*w/11,0,2,h)
    for(const y of [.042,.943])rect('#ffb348',0,h*y,w,.019*h)
    for(let i=4;i>=0;i--){
      const c=['#ffeb7c','#eba445','#733427','#532a20','#352123'][i]
      type('RIKIMARU',w*.302+i*h*.011,h*.45+i*h*.019,w*.542,h*.652,heavy,c,900,-.119)
    }
    type('RAMEN',w*.836,h*.465,w*.264,h*.47,heavy,'#fff0af',700,-.176)
    for(let i=0;i<3;i++)rect('#ffc756',w*(.7+.009*i),h*(.772+i*.042),w*.242-h*.255*i,h*.015)
    p.save();p.translate(w*.651,h*.508);p.scale(h,h)
    circle('#ffe199',0,0,.316);circle('#8e2418',0,0,.284)
    p.fillStyle='#ffe8ae';p.beginPath();p.arc(0,.01,.206,0,Math.PI);p.fill()
    rect('#ffe8ae',-.23,-.034,.46,.037);rect('#ffe8ae',-.108,.196,.216,.038)
    p.strokeStyle='#ffe8ae';p.lineWidth=.019
    for(const x of [-.097,0,.097]){
      p.beginPath();p.moveTo(x,-.065);p.bezierCurveTo(x+.075,-.15,x-.077,-.133,x,-.207);p.stroke()
    }
    p.restore();return out
  }
  if(text.includes('600')){
    rect('#ae301d',w*.56,h*.115,w*.41,h*.77)
    type('ラーメン',w*.29,h*.5,w*.481,h*.51,gothic,fg,900,-.083)
    type('600',w*.729,h*.48,w*.26,h*.53,heavy,'#ffe677',800,-.061)
    type('円',w*.909,h*.567,w*.088,h*.293,gothic,'#fff4c8')
    return out
  }
  if(text==='12 - 34'){
    outline(fg,h*.048,h*.019)
    for(const x of [.12,.88])circle('#74776b',w*x,h*.157,h*.034)
    type('花村  500',w*.5,h*.198,w*.443,h*.144,gothic,fg)
    type('12-34',w*.5,h*.606,w*.82,h*.51,heavy,fg,700)
    return out
  }
  if(text.includes('→')||text.startsWith('出口')){
    outline(fg,h*.048,h*.024)
    type(text,w*.5,h*.5,w*.805,h*.611,gothic,fg,800)
    return out
  }
  const studio=text==='辻桜写真館',road=text==='花村商店街'
  if(bg){
    rect(gradient('#fff6b018','#ffffff05','#1606044d'),0,0,w,h)
    fibre(.103);outline(fg,unit*.053,unit*.013)
  }
  if(studio||road){
    const big=aspect>4.3
    for(const t of [.092,.908]){
      if(road)blossom(w*t,h*.5,h*.204,fg)
      else for(const k of [-1,1])rect(fg,w*t-h*.13,h*(.49+k*.037),h*.26,.021*h)
    }
    type(text,w*.5,h*.5,w*(big?.664:.695),h*(big?.63:.504),studio?mincho:kai,fg,700)
  }else{
    const lines=text.split('\n'),bw=w*(aspect<1.25?.77:.846)
    for(const [i,s] of lines.entries()){
      type(s,w*.5,h*(i+.5)/lines.length,bw,
        h*(lines.length>1?.291:aspect<1.25?.423:.6),kai,fg,700,-.04)
    }
  }
  return out
}
