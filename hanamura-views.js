// Fixed viewpoints for comparing the same game geometry, materials,
// shadow map and post-processing after a layout change. No in-game hooks.
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {toGarden,keepAngle} from './hanamura-layout.js'
import assert from 'node:assert/strict'

function keep(x,y,z,az,el,fov=62){
  const [X,Z]=toGarden([x,z])
  return [X,y,Z,az+keepAngle,el,fov]
}
// Plan cuts use the same meshes as the walk-through. An orthographic
// near plane removes the floors above the chosen level, even on file://.
const section=(top,width,yaw=0,u=65.7,v=-2.87)=>
  [...keep(u,40,v,-Math.PI/2+yaw,-Math.PI/2),top,width]
const shots={
  挂轴近景:keep(69.61,5.42,2,-Math.PI/2,.033,49),
  挂轴斜视:keep(69.64,5.18,3.55,-1.13,.084,53),
  街机厅正厅:[-1,2.44,76.88,-.14,.19,67],
  街机招牌:[-1,4.12,56.62,Math.PI,.52,79],
  街机门头:[-4.92,9.372,56.822,-2.555,-.086,73],
  街机门口:[-.4,2.669,56.997,3.045,.576,76],
  抓娃娃机:[-6.857,5.46,67.814,1.026,-.083,58],
  机台演示:[-.11,2.12,74,-1.31,-.04,66],
  机台近景:[-.11,2.12,74,-1.31,-.04,66],
  街机厅楼上:[-4.7,5.66,69.76,Math.PI-.32,-.115,66],
  两楼平面:[29.34,40,-5.2,-Math.PI/2+keepAngle,-Math.PI/2,62,3.79,55.2,'lane'],
  天守阁下层:section(2.65,44,0,58.85,-2.32),
  天守阁平面:section(5.15,55),
  天守阁高台:section(7.84,55),
  殿内俯视:section(5.32,65.9,.498,64.5,.54),
  街机人物海报:[6.692,7.416,72.56,0,0,50],
  街机人物机台:[-1.55,2.44,74.97,Math.PI/2,-.044,53],
  街机厅全景:[-1.66,5.93,80.224,-.095,.045,66],
  街机厅东墙:[3.761,3.343,81.342,-.471,.195,73],
  玻璃柜台:[-10.408,5.432,67.573,.128,-.069,58],
  挑台中庭:[-2.75,5.89,77.64,-.157,-.145,68],
  半层俯视:[-2.8,9.24,78.15,-.298,-.39,68],
  侧门街口:[-2.4,2.54,61.32,.811,.166,63],
  商街屋顶:[-13.36,18,61.8,-.57,-.36,65],
  钟楼背面:[-2.7,3.5,-24,Math.PI,.103,51],
  鱼庭:keep(52.3,7.426,22.05,.493,-.06,68),
  四号口看鱼像:keep(54.64,7.8472,14.512,1.82,-.077,72),
  鱼庭望四号:keep(46.91,7.242,14.274,-1.8,.014,77),
  石院尽头:[20.54,2.54,-12.64,-1.766,.221,74],
  临崖两楼:keep(44.46,32.11,-12.677,-1.637,-1.334,59),
  两楼俯视:[30.41,32.87,-7.936,-Math.PI/2+keepAngle,-Math.PI/2,57],
  茶室对窗:[21.23,6.13,-4.558,-1.487,-.083,71],
  夹道回望:[24.675,3.716,-1.517,-.022,.135,74],
  木台收口:keep(57.936,4.789,-12.216,1.58,-.121,76),
  茶室上阶:[17.201,2.54,-7.888,-1.397,.194,72],
  窗楼望殿:[29.325,5.96,-3.119,-1.997,.092,74],
  窗楼西门:[27.55,4.66,-6.944,1.594,.014,73],
  窗楼望亭:[29.74,5.96,-3.557,-2.706,-.198,73],
  窄巷屋檐:[24.5,8.839,-16.55,Math.PI,-.392,70],
  殿外挑台:keep(60,7.176,-25,-2.68,.04,57),
  侧墙:keep(66.391,6.78,-3.987,-2.932,.065,67),
  右廊正面:keep(65.316,6.915,-3.717,-3.079,.067,63),
  高台望侧门:keep(64.428,8.452,7.905,.022,-.045,70),
  右廊内门:keep(63.309,8.452,7.525,Math.PI+.075,-.062,72),
  侧室门下:keep(63.003,4.974,10.312,-1.499,.033,74),
  短墙侧门:keep(62.51,3.634,7.237,-2.339,.136,75),
  小间望梯:keep(67.745,4.974,10.327,1.485,-.119,73),
  守方转身:keep(75.735,6.184,7.619,2.557,.026,71),
  高台内侧:keep(67.448,8.452,10.611,1.169,-.038,76),
  守方梯顶:keep(69.336,8.176,10.596,1.49,.035,74),
  高台转角:keep(63.372,8.452,14.689,.042,-.081,71),
  楼梯小间:keep(64.181,8.452,14.47,1.55,-.141,71),
  正桥望殿:keep(58.68,5.999,2,-Math.PI/2,.095,56),
  殿内回望:keep(71.3,5.026,3,1.52,.18,61),
  守方门厅:keep(78.61,6.184,7.28,2.39,.026,68),
  横廊:keep(61.5,9.816,-3.86,1.25,-.248,64),
  木架露台:keep(60.201,7.242,-11.683,1.397,-.228,67),
  庭院侧面:[24.45,2.54,4.05,-1.88,.03,62],
  高廊接缝:[51.8,8.208,22,.50,-.2,65],
  鱼庭门廊:keep(50.93,7.242,14.17,2.452,-.05,68),
  街区天桥:[-5,15,28,Math.PI-.57,-.82,75],
  拉面街口:[.43,2.54,63.064,-.072,.187,76],
  桥下主街:[-6.77,2.54,45.52,.033,.12,68],
  穿街小巷:[-9.2,2.54,32.994,1.57,.04,63],
  后巷上桥:[-21.772,2.54,26.644,-1.57,.37,63],
  天桥东段:[6.379,6.87,37.81,-1.57,-.105,68],
  面馆东门:[9.486,2.54,35.521,.458,.05,65],
  面馆堂内:[4.266,2.54,45.06,1.14,.015,75],
  右侧后街:[18.923,3.93,43.74,3.04,-.033,65],
  城门左门:[5.29,6.59,22.64,Math.PI-.46,.073,67],
  城门双层:[.914,2.754,20.404,Math.PI,.245,73],
  一楼右门:[-2.585,2.54,23.637,Math.PI,.118,72],
  厨房望街:[-1.683,3.44,32.71,.114,-.126,70],
  街楼内望:[-1.514,6.87,34.636,-.512,-.094,69],
  城门前街:[-7.93,6.8,36.61,-.516,-.264,66],
  厨房外侧:[-5.73,7.38,51.316,1.37,-.316,76],
  二层小巷:[-6.03,6.87,37.358,-1.50,-.071,68],
  钟楼后石院:[5.108,1.73,-11.554,-2.131,.223,68],
  瓦门望崖:[7.392,1.713,-11.845,-1.56,.091,66],
  临崖夹道:[24.341,4.66,-9.883,Math.PI,.102,73],
  窗楼入口:[32.79,2.54,-.624,.023,.051,74],
  小楼楼梯:[32.817,2.54,-2.927,.546,.025,76],
  小楼上层:[30.576,5.96,-3.774,1.39,-.093,76],
  小楼转角:[33.203,3.504,-7.326,1.661,.108,71],
  石院俯览:[15.091,16.01,-22.677,Math.PI+.172,-.658,72],
  临崖断面:[31.048,9.662,-23.772,Math.PI+.139,-.348,69],
  木台贴楼:[33.186,13.31,-26.252,Math.PI+.307,-.479,65],
  木台端墙:keep(54.921,8.447,-22.24,Math.PI,-.23,68),
  木板尽头:keep(54.994,4.79,-11.954,1.55,.05,68),
  樱庭右阶:[24.659,2.54,3.468,-2.74,.113,68],
  右阶上桥:[26.831,7.242,13.666,-1.77,.073,67],
  长廊内侧:[35.722,7.242,14.59,-1.61,.02,70],
  拱桥下方:[31.753,2.54,10.75,-3.113,.08,67],
  松庭小路:[31.676,2.54,19.879,-1.637,.11,63],
  石基通道:[43.833,2.54,21.252,-.51,.044,66],
  右廊全景:[33.77,13.86,-.676,-2.78,-.66,71],
  由廊入殿:keep(48.504,7.242,14.52,-1.572,.025,64),
  入殿转阶:keep(57.12,7.848,15.931,-.081,.05,66),
  右台俯瞰:keep(59.23,7.896,4.25,-2.376,-.66,66),
  右坑全貌:keep(58.018,1.9,4.268,-2.34,.143,79),
  梯顶看小间:keep(60.127,5.596,4.363,-2.276,-.141,72),
  右坑折梯:keep(57.823,1.9,5.493,-2.139,.182,72),
  右坑下门:keep(58.032,1.9,7.41,-2.984,.088,71),
  储物间:keep(58.29,1.9,11.859,-3.056,.006,76),
  储物间上楼:keep(60.81,1.9,15.01,1.517,.199,69),
  纸窗夹廊:keep(54.294,4.135,13.172,-.007,.086,70),
  横廊看木台:keep(57.37,8.61,-1.926,-.094,.021,68),
  木台小间:keep(67.878,5.915,-7.178,1.652,-.035,70),
  阁内向左:keep(64.12,8.452,7.743,-.204,-.168,69),
  门厅回望:keep(54.36,5.426,6.19,-.253,.045,70),
  正桥下方:keep(58.8,1.90,-4.512,3.09,.08,68),
  左坑出口:keep(57.899,1.9,-2.2,.01,.072,63),
  藏柜小间:keep(66.899,5.915,-8.644,2.16,.011,74),
  侧梯转身:keep(62.478,7.242,-9.863,1.33,.014,73),
  六角亭侧门:[33.482,2.54,9.651,-.027,.124,71],
  亭内横穿:[33.711,2.68,.979,Math.PI,-.049,75],
  小亭背面:[32.356,2.54,-1.535,Math.PI+.401,.031,74],
  小祠望殿:[36.995,2.54,5.775,-1.2,.129,71],
  正门石阶:keep(44.76,2.54,1.91,-1.548,.27,65),
  储物间望下门:keep(58.909,1.9,15.744,.201,.04,74),
  临崖出梯:keep(57.899,4.786,-11.649,-1.016,.087,66),
  木架外梯:keep(59.671,4.79,-13.719,-1.54,.11,65),
  木架分层:keep(60.532,9.015,-19.322,-2.98,-.46,70),
  木架望小间:keep(67.022,5.915,-10.34,2.774,-.02,74),
  木架回梯:keep(65.534,5.915,-9.738,1.596,.186,67),
  上层门槛:keep(57.884,8.452,-5.21,.005,-.209,70),
  下层门槛:keep(57.899,1.9,-3.52,.013,.123,69),
  木架入殿:keep(67.907,5.915,-13.526,3.128,.008,70),
  侧门入点:keep(70.073,5.915,-10.973,3.128,-.162,64),
  点内望门:keep(69.374,4.974,-1.158,-.029,.055,69),
  上廊木阶:keep(66.365,5.915,-9.733,1.585,.099,62),
  横廊短阶:keep(57.43,8.452,8.381,.006,.073,68),
  横梁入口:keep(57.846,7.242,-12.184,3.084,.173,67),
  右梯看门:keep(73.494,6.019,7.638,-1.556,.028,75),
  从门厅回望:keep(75.71,6.184,8.018,1.041,.015,74),
  侧看台阶:keep(69.759,4.974,3.986,-2.179,.021,73),
  左梯看门:keep(72.973,5.809,-4.099,-1.548,.038,75),
  占点后梯:keep(68.664,4.974,5.357,-1.842,.115,68),
  守方上廊:keep(76.116,6.184,10.592,1.579,.295,68),
  天守阁侧门:keep(44.835,2.54,7.827,-1.365,.11,70),
  廊桥出口:keep(57.73,8.446,6.55,2.6,-.056,62),
}
// Compose the cutaway only in this inspection page. The coloured caps
// are cross sections of the real oriented collision boxes, in the same
// projection as the floors. The game never draws the caps or the labels.
function drawCut(T,plan,field,cut,span,pointB,toGarden,site,lane,keepAngle){
  const page=document.createElement('canvas')
  page.id='section'
  const W=page.width=1600,H=page.height=900,k=W/span
  page.style='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:500'
  const p=page.getContext('2d'),ink='#191b24',cream='#f7eddd',accent='#68ead9'
  const screen=(x,z)=>{
    const v=new T.Vector3(x,0,z).project(plan)
    return [(1+v.x)*W/2,(1-v.y)*H/2]
  }
  const at=(u,v)=>screen(...toGarden([u,v]))
  const path=(set,points)=>{
    set.moveTo(...points[0])
    for(const a of points.slice(1))set.lineTo(...a)
    set.closePath()
  }
  const slab=(set,{x,z,w,d,sin:s=0,cos:c=1})=>path(set,[[-1,-1],[1,-1],[1,1],[-1,1]]
    .map(([u,v])=>screen(x+(w*c*u+d*s*v)/2,z+(d*c*v-w*s*u)/2)))
  const walls=new Path2D(),floors=new Path2D(),upper=new Path2D()
  const wide=span>60,low=cut<3,high=cut>6
  for(const a of field.solids){
    if((a.base??0)>=cut||Math.hypot(a.x-plan.position.x,a.z-plan.position.z)>span/1.6+Math.max(a.w,a.d))continue
    if(a.h>=cut)slab(walls,a)
    else if(a.h>0&&a.land!==false){
      slab(floors,a)
      if(high&&a.h>4.65)slab(upper,a)
    }
  }
  p.fillStyle=ink;p.fillRect(0,0,W,H)
  p.save()
  p.clip(floors)
  p.drawImage(document.getElementById('screen'),0,0,W,H)
  if(high){
    p.fillStyle='#12182ac7';p.fillRect(0,0,W,H)
    p.clip(upper)
    p.drawImage(document.getElementById('screen'),0,0,W,H)
  }
  p.restore()
  p.save();p.clip(floors)
  p.strokeStyle='#d6b891';p.lineWidth=2.2;p.stroke(walls)
  p.fillStyle=ink;p.fill(walls);p.restore()
  const text=(s,x,y,h,col=cream,align='left')=>{
    p.font='bold '+h+'px "Microsoft YaHei UI","Microsoft YaHei",sans-serif'
    p.fillStyle=col;p.textAlign=align;p.textBaseline='middle';p.fillText(s,x,y)
  }
  const circle=(x,y,r,fill,stroke)=>{
    p.beginPath();p.arc(x,y,r,0,2*Math.PI);p.fillStyle=fill;p.fill()
    p.strokeStyle=stroke;p.lineWidth=2;p.stroke()
  }
  if(site==='lane'){
    // Draw the surveyed route and dimension in the same projection as
    // the floor. Mark the wall centres, not the outer tips of the eaves.
    const {west,east,exit,teaDoor}=lane
    const mid=(west+east)/2
    const points=[[32.944,-.875],[32.944,-7.624],[27.548,-7.624],[27.548,exit],
      [mid,exit],[mid,teaDoor],[17.1,teaDoor]]
    const route=new Path2D()
    points.forEach(([x,z],i)=>route[i?'lineTo':'moveTo'](...screen(x,z)))
    p.lineCap='round';p.lineJoin='round';p.strokeStyle='#112129da';p.lineWidth=7;p.stroke(route)
    p.strokeStyle=accent;p.lineWidth=3;p.stroke(route)
    const gap=(east-west).toFixed(2),degrees=Math.round(keepAngle*180/Math.PI)
    const [a,b]=screen(west,-4.46),[u,v]=screen(east,-4.46)
    p.save();p.translate(a,b);p.rotate(Math.atan2(v-b,u-a))
    const length=Math.hypot(u-a,v-b)
    p.strokeStyle=cream;p.lineWidth=2
    p.beginPath();p.moveTo(0,0);p.lineTo(length,0)
    for(const m of [0,length]){p.moveTo(m,-11);p.lineTo(m,11)}
    p.stroke()
    p.fillStyle='#171d25';p.fillRect(length*.5-35,-15,70,30)
    text(gap+' m',length*.5,1,17,cream,'center');p.restore()
    p.fillStyle='#10121afa';p.fillRect(0,0,276,H)
    p.fillStyle=accent;p.fillRect(32,49,24,4)
    text('樱花庭院    /    临崖侧',32,87,18,accent)
    text('两楼夹道',30,143,37)
    const places=[[32.944,-2.55,'窗楼庭院门'],[32.944,-7.624,'左转上石阶'],
      [east,exit,'窗楼侧门'],[west,teaDoor,'茶室侧门'],[17.1,teaDoor,'茶室'],
      [...toGarden([54.819,-12.014]),'木台尽头'],[...toGarden([50.186,2]),'B 点正阶']]
    places.forEach(([x,z,label],i)=>{
      const n=String(i+1),[u,v]=screen(x,z),row=229+59*i
      circle(u,v,15,'#1b2430',i<5?accent:cream);text(n,u,v+1,17,cream,'center')
      circle(45,row,13,i<5?accent:cream,i<5?accent:cream);text(n,45,row+1,17,ink,'center')
      text(label,74,row,19)
    })
    p.fillStyle='#615856';p.fillRect(32,658,202,1)
    text('模型尺寸',32,697,16,'#e7c9a8')
    text('两墙轴线间距',32,746,16);text(gap+' m',238,746,18,accent,'right')
    text('窗楼与主殿夹角',32,792,16);text(degrees+'°',238,792,18,accent,'right')
    text('青线为实测步行路线',32,847,16,'#e7c9a8')
    document.body.appendChild(page)
    return
  }
  if(!low){
    const {x:u,z:v,side}=pointB,b=side/2,area=new Path2D()
    path(area,[at(u-b,v-b),at(u-b,v+b),at(u+b,v+b),at(u+b,v-b)])
    p.strokeStyle='#16282cbd';p.lineWidth=4.2;p.stroke(area)
    p.setLineDash([10,5]);p.strokeStyle=accent;p.lineWidth=2.3;p.stroke(area);p.setLineDash([])
    const [x,y]=at(u,v)
    circle(x,y,24,'#131924d9',accent)
    text('B',x,y+2,31,cream,'center')
  }
  const places=low?[
    [59.08,-5.1,'木架下口'],[59.08,2,'正桥下方'],[60.22,5.37,'折梯上据点'],
    [58.29,11.53,'储物间门'],[59.4,14.64,'石室'],[54.24,14.8,'转上纸窗廊']
  ]:high?[
    [57.25,-8.3,'临崖侧梯'],[57.29,2,'门上横梁'],[57.36,12.14,'短阶下厅'],
    [53.99,14.5,'鱼像庭院出口'],[63.5,11.85,'高台内门'],[64.55,9.22,'右高台'],[70.8,10.58,'守方长梯'],[49.016,16.397,'鱼像']
  ]:[
    [53.43,2,'正门'],[58.995,2,'正桥'],[62.53,6.41,'下层折梯'],
    [66.02,10.95,'右侧小间'],[70.09,-8.05,'木架侧门'],[72.32,-3.976,'左后梯'],[72.32,7.51,'右后梯'],[76.655,2,'守方回廊']
  ]
  // The oblique view is unnumbered so its geometry is easy to compare.
  if(!wide){
    p.fillStyle='#10121af5';p.fillRect(0,0,241,H)
    p.fillStyle=accent;p.fillRect(32,49,24,4)
    text('天守阁    /    '+(low?'01':high?'03':'02'),32,87,18,accent)
    text(low?'正桥下层':high?'二层高台':'据点层',30,143,36)
    for(const [i,[u,v,label]] of places.entries()){
      const n=String(i+1),row=236+60*i
      circle(...at(u,v),14,'#1d232e',cream);text(n,at(u,v)[0],at(u,v)[1]+1,17,cream,'center')
      circle(45,row,13,cream,cream);text(n,45,row+1,17,ink,'center')
      text(label,74,row,19)
    }
    p.fillStyle='#615856';p.fillRect(32,771,161,1)
    text('上方通往守方重生室',32,808,16,'#e7c9a8')
    text('下方通往樱花庭院',32,842,16,'#e7c9a8')
  }
  document.body.appendChild(page)
}
import {stageDefines} from './stage-assets.js'
const js=readFileSync('main.js','utf8')+`
import {toGarden as toPlan,pointB as surveyPoint,lane as alley,keepAngle as bearing} from './hanamura-layout.js'
${drawCut.toString()}
window.survey=([x,y,z,yaw,pitch,fov=67,cut,span,site],time=1)=>{
  document.getElementById('section')?.remove()
  if(!g.field)chooseMap(true)
  document.body.classList.add('play','scenic')
  g.targets=false
  camera.position.set(x,y,z)
  camera.rotation.set(pitch,yaw,0,'YXZ')
  camera.fov=fov
  camera.updateProjectionMatrix()
  range.update(0,0)
  background(time,0,camera)
  renderer.clear()
  if(cut){
    const w=span*.5,h=w*9/16
    const plan=new T.OrthographicCamera(-w,w,h,-h,y-cut,y+1)
    plan.position.copy(camera.position)
    plan.rotation.copy(camera.rotation)
    renderer.render(scene,plan)
    drawCut(T,plan,g.field,cut,span,surveyPoint,toPlan,site,alley,bearing)
  }else renderCourtyard(scene,camera)
}`
const b=await build({stdin:{contents:js,resolveDir:process.cwd()},define:stageDefines(),bundle:true,write:false,minify:true,loader:{'.glb':'binary','.gz':'binary'},target:'es2020',legalComments:'inline'})
const html=readFileSync('ui.html','utf8').replace('<!--script-->',()=>'<script>window.requestAnimationFrame=()=>1;'+b.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>')
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1600,height:900}})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  await page.setContent(html,{timeout:100000})
  await page.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:140,timeout:100000})
  await page.evaluate(()=>window.survey([0,3,11,0,0]))
  await page.waitForTimeout(550)
  for(const [name,cam] of Object.entries(shots)){
    if(process.argv.length>2&&!process.argv.includes(name))continue
    await page.evaluate(([c,t])=>window.survey(c,t),[cam,name==='机台演示'?7.5:1])
    await page.screenshot({type:'jpeg',path:'花村'+name+'.jpg',quality:94,timeout:60000})
    console.log(name)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
