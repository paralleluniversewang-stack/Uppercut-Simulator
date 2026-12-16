import {stageImage} from './stage.js'
import * as T from 'three'
import {shop,street} from './hanamura-street.js'
import {arcade} from './hanamura-arcade.js'
import {arcadeFront} from './hanamura-arcade-front.js'
import {arcadePrints,arcadeLettering} from './hanamura-arcade-art.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pi=Math.PI, half=pi/2, ground=.86, arcadeCap=13.51
const amber=0xffbb4a, brass=0xc89854, ink=0x201b30, gunmetal=0x484559, pearl=0xf1e8d9
const oak=0x683c2b, teak=0xaa6d42, ash=0x714735, cream=0xf1dcbf, tile=0x424762, black=0x331e25

// The street starts at the outside face of the castle door. One clear
// route on either side of the noodle shop reconnects in the gate court.
export function town(tools,solid){
  const {group,face,box,slab,beam,curve,timber,plaster,metal,basic,band,glow,sign}=tools
  const lit=new T.MeshBasicMaterial({vertexColors:true})
  const edge=(c,x,y,z,w,h,d,m=metal,r=0)=>box(c,x,y,z,w,h,d,m,r,0,true)
  const wall=(x,z,w,d,top,base=ground)=>solid(x,z,w,d,top,base,false)
  const walk=(x,z,w,d,y,base=0)=>solid(x,z,w,d,y,base,true)
  const flush=name=>{face(0,0);tools.batch(name)}
  const place=(x,z,a,u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z+Math.cos(a)*v-Math.sin(a)*u]
  // Street seed immediately after the retired arcade screen painter.
  let seed=457133118
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)

  // Small bespoke texture sheets for cabinet displays, concert posters and
  // the block-paved street. These are generated locally, even when offline.
  function paint(w,h,draw,emissive=true){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    draw(canvas.getContext('2d'),w,h)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return emissive?new T.MeshBasicMaterial({map}):new T.MeshStandardMaterial({map,roughness:.86})
  }
  const panels=new Map()
  function panel(mat,x,y,z,w,h,a=0,tilt=0){
    const g=new T.PlaneGeometry(w,h).rotateX(tilt).rotateY(a).translate(x,y,z)
    if(!panels.has(mat))panels.set(mat,[])
    panels.get(mat).push(g)
  }
  function panelsDone(){
    for(const [m,list] of panels){
      const mesh=new T.Mesh(mergeGeometries(list),m)
      mesh.receiveShadow=true
      mesh.name='街区灯箱与铺地'
      group.add(mesh)
      for(const g of list)g.dispose()
    }
    panels.clear()
  }
  function paving(x,z,w,d){
    const mat=paint(512,512,(c,W,H)=>{
      c.fillStyle='#746f75';c.fillRect(0,0,W,H)
      for(let j=0;j<12;j++)for(let i=-1;i<6;i++){
        const X=(i+.5*(j%2))*W/6,Y=j*H/12
        c.fillStyle=['#b3a8a2','#b8b0ae','#b9afa9','#baafaa','#afa7a4'][Math.floor(5*rnd())]
        c.fillRect(X+.55,Y+.45,W/6-1.04,H/12-1.05)
        c.fillStyle='#ffe8cb7a';c.fillRect(X+.6,Y+.7,W/6-1.2,1.06)
      }
      for(let i=0;i<24000;i++){
        c.fillStyle=i%2?'#381a4212':'#fff2df22'
        c.fillRect(rnd()*W,rnd()*H,rnd()*2.73+.32,rnd()*2.38+.3)
      }
    },false)
    mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping
    mat.map.repeat.set(w/6,d/6)
    panel(mat,x,ground,z,w,d,0,-half)
    walk(x,z,w,d,ground)
    slab(x,.372,z,w,.95,d,0x8b7777)
  }
  const {posters,displays}=arcadePrints(paint,tools.arcadeTime)
  const kana=arcadeLettering(paint,'arcade-kana')
  const title=arcadeLettering(paint,'arcade-name')

  // A continuous gable above each plot. Tile shading runs down each pitch,
  // while ridge caps and verge boards follow that same curved surface.
  const kawara=paint(512,512,(c,W,H)=>{
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*64,y=j*64
      const g=c.createLinearGradient(x,y,x+64,y)
      for(const [k,t] of [[0,'#aab7cb'],[.055,'#798399'],[.139,'#35415c'],[.215,'#576279'],[.49,'#6e7992'],[.844,'#495369'],[.92,'#353e53'],[.97,'#8b9ab1'],[1,'#aab7cb']])g.addColorStop(k,t)
      c.fillStyle=g;c.fillRect(x,y,64,64)
      c.fillStyle=j%3===1?'#fff6dc12':'#312f3912';c.fillRect(x,y,64,64)
      c.fillStyle='#21263baa';c.fillRect(x,y,64,4)
      c.fillStyle='#e0e4f150';c.fillRect(x,y+60,64,2)
    }
  },false)
  kawara.map.wrapS=kawara.map.wrapT=T.RepeatWrapping
  kawara.vertexColors=true;kawara.side=T.DoubleSide;kawara.roughness=.51
  function gable(x,z,w,d,H,wood=oak,alongX=w>d,over=.42,collide=true){
    face(x,z,alongX?0:half)
    const U=(alongX?w:d)/2+.24,V=(alongX?d:w)/2+over
    const rise=Math.min(2.33,V*.481),cols=Math.max(5,Math.round(U/.208)),rows=Math.ceil(V/.369)
    const Y=(u,t)=>H+.064+rise*(.72*t+.28*t*t)+.163*Math.pow(u/U,6)*(1-t)
    for(const s of [-1,1]){
      const points=[],uv=[],idx=[]
      for(let i=0;i<=10;i++){
        const u=(i/5-1)*U
        for(let j=0;j<=4;j++){
          const t=j*.25,k=5*i+j
          points.push(u,Y(u,t),s*V*(1-t));uv.push(cols*i/80,rows*t/8)
          if(j&&i)idx.push(k-6,k-1,k,k-6,k,k-5)
        }
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(s<0?idx.reverse():idx)
      tools.add(geo,0xc5d2ed,kawara,1,.77)
      const lip=Array.from({length:9},(_,i)=>[(i/4-1)*U,Y((i/4-1)*U,0)-.081,V*s])
      curve(wood,lip,.119,timber,9)
      curve(tile,lip.map(([u,y,v])=>[u,y+.116,v]),.071,basic,9)
      for(let i=0;i<=cols;i++){
        const u=U*(2*i/cols-1)
        box(wood,u,Y(u,0)-.181,s*(V-over*.5),.083,.115,over+.12,timber,.194*s)
      }
      // Close the triangular gable, including the area below the eaves.
      const plate=[],tris=[]
      for(let i=-4;i<=4;i++){
        const t=1-Math.abs(i)/4,u=s*(U-.227),v=i*(V-over)/4,k=(i+4)*2
        plate.push(u,H-.193,v,u,Y(u,t)-.019,v)
        if(i>-4)tris.push(k-2,k-1,k,k-1,k+1,k)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(plate,3))
      g.setIndex(tris);tools.add(g,0xe6d2b6,basic)
      for(const a of [-1,1]){
        const edge=Array.from({length:5},(_,j)=>[U*s,Y(U,j*.25),a*V*(1-j*.25)])
        curve(wood,edge.map(([u,y,v])=>[u,y-.126,v]),.144,timber,6)
        curve(0x555671,edge,.111,basic,6)
      }
      for(let k=-1;k<2;k++){
        const h=rise*(k?.43:.946)
        box(wood,s*(U-.133),H+h/2,k*V*.47,.176,h,.115)
      }
    }
    beam(tile,[-U-.08,H+rise+.133,0],[U+.08,H+rise+.133,0],.146,basic,8)
    for(const s of [-1,1]){
      curve(tile,[[s*(U-.43),H+rise+.15,0],[s*U,H+rise+.21,0],[s*(U+.073),H+rise+.39,0]],.107,basic,5)
    }
    face(0,0)
    // Collision follows stepped cross-sections up to the ridge, leaving
    // the covered streets below completely clear.
    if(!collide)return
    const n=Math.max(3,Math.ceil(rise/.36))
    for(let i=0;i<n;i++){
      const t=i/n,span=V*2*(1-t)
      walk(x,z,alongX?2*U:span,alongX?span:2*U,Y(0,t+.48/n),H-.18)
    }
  }
  // Access hatches, fan housings, vent stacks and conduit runs all sit on
  // the same parapet slab as their respective colliders.
  function plant(x,z,w,d,H,large=false){
    const steel=0x686d7a,alum=0xb6b2ad
    face(0,0)
    for(const s of [-1,1])for(const [a,b,u,v] of [[0,s*(d/2-.124),w,.21],[s*(w/2-.124),0,.21,d-.45]]){
      box(steel,x+a,H+.233,z+b,u,.472,v,basic)
      box(alum,x+a,H+.469,z+b,u+.047,.078,v+.047,metal)
      walk(x+a,z+b,u,v,H+.508,H-.08)
    }
    for(let t=1.46;t<d-.45;t+=1.57)box(0x655d69,x,H+.013,z-d/2+t,w-.5,.02,.047,metal)
    for(const s of [-1,1])box(0x51495a,x+s*w*.209,H+.018,z,.05,.025,d-.528,metal)
    function fan(a,b){
      const X=x+a,Z=z+b
      walk(X,Z,2.05,1.56,H+1.27,H)
      box(gunmetal,X,H+.139,Z,2.16,.22,1.68,metal)
      edge(0xb8b7b4,X,H+.73,Z,2.05,1.04,1.56,basic)
      beam(0x353445,[X,H+1.25,Z],[X,H+1.29,Z],.656,metal,16)
      for(let i=0;i<11;i++)box(steel,X-.51+i*.102,H+1.324,Z,.042,.045,2*Math.sqrt(.39-(-.51+i*.102)**2),metal)
      for(let j=0;j<6;j++)box(steel,X,H+.42+.116*j,Z-.792,1.736,.049,.047,metal)
      curve(steel,[[X,H+.43,Z+.807],[X,H+.19,Z+1.13],[x,H+.114,Z+1.29],[x,H+.114,z+d*.241]],.074,metal,8)
    }
    fan(-w*.243,-d*.236)
    if(large){
      fan(-w*.243,-d*.036)
      fan(w*.238,d*.226)
      for(const s of [-1,1]){
        const X=x+s*4.366,Z=z+5.652
        box(0x505260,X,H+.17,Z,5.26,.346,3.743,metal)
        for(let i=-2;i<=2;i++)box(0x596c88,X+i*.989,H+.4,Z,.947,.183,3.472,metal)
        walk(X,Z,5.26,3.743,H+.493,H)
      }
    }
    const X=x+w*.179,Z=z+d*.019,h=large?2.714:1.547
    slab(X,H+h/2,Z,3.147,h,2.664,0xc0b5a9)
    box(steel,X,H+h,Z,3.453,.211,2.885,metal)
    walk(X,Z,3.39,2.873,H+h+.106,H)
    for(let i=0;i<6;i++)box(steel,X,H+.387+i*.149,Z-1.366,2.452,.072,.085,metal)
    beam(gunmetal,[X,H+h,Z],[X,H+h+1.31,Z],.215,metal,12)
    beam(steel,[X,H+h+1.24,Z],[X,H+h+1.4,Z],.332,metal,12)
    if(large){
      const X=x+7.951,Z=z-7.235
      for(const s of [-1,1])for(const t of [-1,1])box(steel,X+s*.794,H+.694,Z+t*.794,.136,1.421,.136,metal)
      beam(0xb7977d,[X,H+1.314,Z],[X,H+4.209,Z],1.479,metal,18)
      for(const y of [1.349,2.31,3.161,4.143])beam(steel,[X,H+y,Z],[X,H+y+.109,Z],1.524,metal,18)
      tools.add(new T.ConeGeometry(1.624,.641,18).translate(X,H+4.554,Z),0x5d6677,metal)
      wall(X,Z,2.614,2.614,H+4.74,H)
    }
  }

  function frontage(x,z,a,w,H,hue=oak,base=ground,shade=true,openBay=-1){
    face(x,z,a)
    const n=Math.max(1,Math.round(w/3.36)),dx=w/n
    for(let i=0;i<n;i++){
      const u=(i+.5)*dx-w/2
      if(base===ground&&i!==openBay){
        box(black,u,2.37,.055,dx-.24,2.92,.11)
        box(i%2===0?0x654540:0x423033,u,2.47,.119,dx-.49,2.39,.04)
        for(let k=-4;k<=4;k++)box(hue,u+k*(dx-.4)/8,2.52,.18,.057,2.71,.078)
        for(const y of [1.27,3.31,3.82])box(teak,u,y,.21,dx-.22,.086,.124)
        box(0x967d74,u,1.02,.21,dx-.09,.31,.41,plaster)
        if(i%2===0)box(0xc39761,u+.26,2.02,.265,.066,.352,.061,metal)
        if(shade&&i%3===1){
          beam(ash,[u-dx*.474,3.669,.448],[u+dx*.474,3.669,.448],.045,timber,6)
          for(let j=-1;j<=1;j++){
            const X=u+j*dx*.279
            box(i%2?0x264466:0xa7342b,X,3.218,.454,dx*.268,.842,.046,basic)
            box(cream,X,2.929,.483,dx*.253,.043,.033,basic)
            beam(0xf3e8c9,[X,3.292,.456],[X,3.292,.49],.185,basic,10)
            beam(hue,[X,3.292,.49],[X,3.292,.506],.131,basic,10)
          }
        }
      }
      const h=Math.min(H-5.22,2.28),y=H-1.05-h*.5
      box(ink,u,y,.036,dx-.5,h,.08,basic)
      for(let j=-2;j<=2;j++)box(hue,u+j*(dx-.5)/4,y,.104,.071,h,.097)
      for(const f of [-.5,0,.5])box(ash,u,y+h*f,.116,dx-.4,.093,.107)
      box(hue,u,y-h*.5-.08,.121,dx-.31,.138,.29)
      if(H>8.4)box(teak,u,4.96,.07,dx-.34,.079,.11)
    }
    for(let i=0;i<=n;i++)box(hue,i*dx-w/2,(H+base)/2,.08,.23,H-base,.249)
    if(base===ground&&shade){
      band(0,4.02,w-.15,hue)
      box(tile,0,4.23,.45,w-.13,.137,.965,metal,.239)
      for(let i=.15;i<w-.08;i+=.31)box(0x5b596b,i-w/2,4.302,.45,.067,.092,1.01,metal,.239)
    }
    band(0,H-.34,w-.051,hue)
    face(0,0)
  }
  function house(x,z,w,d,H,color,wood,sides,alongX=w>d,shade=true){
    wall(x,z,w,d,H)
    slab(x,(H+ground)/2+.036,z,w,H-ground+.072,d,color)
    for(const a of sides)frontage(x+Math.sin(a)*w*.5,z+Math.cos(a)*d*.5,a,Math.abs(Math.sin(a))>.5?d:w,H,wood,ground,shade)
    gable(x,z,w,d,H,wood,alongX)
  }
  // A narrow, raised sidewalk runs along each changing shop line. The
  // dark strip is the storm drain, with slotted covers every few metres.
  function kerb(x,z,w,d,side=1){
    const along=d>w,L=along?d:w
    const X=x+(along?side*w*.5:0),Z=z+(!along?side*d*.5:0)
    walk(x,z,w,d,.967,.853)
    slab(x,.908,z,w,.118,d,0xb9a595)
    face(X,Z,along?-half:0)
    const s=along?-side:side
    box(0x877e83,0,.865,s*.132,L,.014,.237,metal)
    for(let i=0,n=Math.ceil(L/.819);i<n;i++)box(0xc7b8a5,(i+.5)*L/n-L/2,.931,-s*.074,L/n-.014,.109,.153,plaster)
    for(let i=1.13;i<L-.531;i+=3.49){
      const u=i-L/2
      box(ink,u,.879,s*.133,.606,.011,.21,metal)
      for(let j=0;j<8;j++)box(0x797580,u-.256+j*.073,.888,s*.133,.033,.015,.183,metal)
    }
    face(0,0)
  }
  function planter(x,z,h){
    pine(x,z,h)
    box(0x857372,x,1.16,z,1.186,.437,1.283,plaster)
    box(0x46372d,x,1.387,z,1.04,.033,1.13,timber)
    walk(x,z,1.186,1.283,1.397)
  }
  function vending(x,z,a,c){
    face(x,z,a)
    edge(c,0,1.942,0,1.28,2.14,.876)
    box(0xe6f9ff,0,2.37,.447,1.126,1.09,.032,lit)
    for(let i=0;i<3;i++){
      const y=2.06+i*.346
      for(let j=0;j<7;j++)box([0x346acc,0xffad00,0xf64528,0x5bc52a][(i+j)%4],j*.149-.447,y,.492,.102,.211,.06,metal)
      box(ink,0,y-.136,.51,1.126,.059,.05,metal)
    }
    edge(ink,.127,1.195,.457,.764,.305,.099)
    edge(gunmetal,.371,1.646,.466,.31,.221,.076)
    box(0x6affc0,.365,1.66,.52,.19,.073,.05,lit)
    face(0,0)
    const side=Math.abs(Math.sin(a))>.5
    wall(x,z,side?.957:1.3,side?1.3:.957,3.02)
  }
  // Bent trunks with fan-shaped, dark to chartreuse needle clusters.
  function pine(x,z,h){
    const stem=[[x,.86,z],[x+.07,h*.39,z],[x-.24,h*.73,z+.11],[x+.19,h,z+.11]]
    curve(ash,stem,.135,timber,9)
    for(let i=0;i<8;i++){
      const a=i*2.64,l=1.55-1.12*i/8,X=x+Math.sin(a)*l,Z=z+Math.cos(a)*l,Y=h*(.46+.08*i)
      curve(ash,[[x,Y-.493,z],[(X+x)*.5,Y-.24,(z+Z)*.5],[X,Y,Z]],.069,timber,4)
      for(let k=0;k<12;k++){
        const v=k*2.39,len=.54+.24*rnd()
        beam([0x68872f,0x495d27,0x95ad44][k%3],[X,Y,Z],[X+len*Math.cos(v),Y+.14+.36*rnd(),Z+len*Math.sin(v)],.074,basic,4)
      }
    }
    wall(x,z,.438,.438,h)
  }
  function van(x,z,a){
    face(x,z,a)
    edge(0xb6afaa,0,1.311,0,2.13,.422,4.16)
    edge(pearl,0,1.765,0,2.213,.894,4.219)
    edge(pearl,0,2.615,-.39,2.165,1.082,3.412)
    edge(0x243046,0,2.583,1.546,1.965,1.11,.222,metal,-.397)
    edge(pearl,0,3.165,-.251,2.21,.128,3.742)
    edge(ink,0,1.312,2.151,1.91,.229,.177)
    edge(gunmetal,0,1.301,-2.155,2.062,.268,.223)
    edge(0x353445,0,2.603,-2.113,1.877,.736,.107)
    box(pearl,0,2.284,-2.181,.074,1.691,.109,metal)
    box(0x333442,.176,2.025,-2.21,.253,.063,.125,metal)
    box(0xc73e1b,0,1.57,-2.163,2.029,.207,.054,basic)
    box(gunmetal,0,2.462,1.788,.126,.049,.096,metal)
    for(let j=0;j<3;j++)box(gunmetal,0,1.694+j*.113,2.137,.831,.046,.074,metal)
    for(const s of [-1,1]){
      edge(0x283649,1.09*s,2.615,.585,.076,.839,1.436,basic)
      box(0x526079,1.132*s,2.921,.587,.013,.106,1.394,basic)
      box(0x9f9a97,1.113*s,2.533,-.28,.023,1.511,.041,metal)
      edge(0xa9a29a,1.109*s,2.582,-1.166,.083,.903,1.369,basic)
      edge(0xdcd4d0,1.148*s,2.606,-1.164,.046,.806,1.294,basic)
      box(0x5f5d65,1.131*s,2.011,-.163,.049,.067,.214,metal)
      box(0x74cbef,1.13*s,2.071,-1.127,.042,.029,.278,lit)
      box(0xbb3120,1.112*s,1.591,-.3,.061,.29,3.41,metal)
      edge(0x545366,1.224*s,2.32,1.292,.293,.313,.192)
      box(0xfeffd9,.752*s,1.823,2.125,.492,.252,.105,lit)
      box(0xbf1325,.826*s,1.844,-2.12,.28,.302,.096,lit)
      for(const v of [-1.326,1.326]){
        const u=.942*s
        beam(0xbcae9e,[u,1.263,v],[u,1.433,v],.454,metal,12)
        beam(gunmetal,[u,1.041,v],[u,1.162,v],.45,metal,12)
        const [wx,wz]=place(x,z,a,u,v)
        glow(wx,1.067,wz,1.37,0x62d6ff,.41)
        beam(ink,[u,1.053,v],[u,1.44,v],.438,metal,10)
        beam(0x71e2ff,[u,1,v],[u,1.081,v],.405,lit,10)
      }
    }
    face(0,0)
    const side=Math.abs(Math.sin(a))>.5
    walk(x,z,side?4.26:2.24,side?2.24:4.26,3.23)
    const [u,v]=place(x,z,a,0,2.257)
    sign('12 - 34',u,1.405,v,.53,.217,a,'#dbd9c3','#213d35')
    const [ux,vz]=place(x,z,a,0,-2.287)
    sign('12 - 34',ux,1.366,vz,.53,.217,a+pi,'#dbd9c3','#213d35')
  }
  function signal(x,z,s){
    beam(gunmetal,[x,.88,z],[x,7.47,z],.131,metal)
    beam(ink,[x,.88,z],[x,1.67,z],.202,metal)
    wall(x,z,.34,.34,7.43)
    curve(gunmetal,[[x,3.27,z],[x,4.13,z],[x+s*.36,4.522,z],[x+s*1.35,4.522,z]],.084,metal,7)
    edge(0x25232b,x+s*1.605,4.52,z,1.653,.588,.454)
    for(let j=0;j<3;j++){
      let u=x+s*1.605+(j-1)*.492,c=[0x63fff4,0xffdd58,0xff5537][j]
      beam(ink,[u,4.52,z+.12],[u,4.52,z+.364],.212,metal)
      beam(c,[u,4.52,z+.359],[u,4.52,z+.378],.164,lit,14)
      glow(u,4.52,z+.41,.78,c,.36)
    }
    sign('花村駅  →',x+s*.44,3.2,z+.148,1.264,.367,0,'#346393','#fffaec')
  }



  function market(){
    paving(0,42,48,44)
    paving(-1.075,18.2,28.15,3.60)
    tools.detail(252,()=>arcadeFront(tools,{lit,edge,wall,panel,title,kana,posters}))
    plant(-1,75.5,24,23,arcadeCap,true)
    street(tools,{wall,walk,house,gable,frontage,kerb,skywalk,edge,lit,vending,van,pine,signal,flush})
    const {left,right,rear,north,south,loft}=shop
    upperStreet(left,right,rear,north,south,9.192,loft)
    ramen()
    westLane()
    // Keep even the curved ridge finials outside the arcade's x=11.18 shell.
    // Close the return below the shortened eave, clear of the front wall.
    slab(15.21,5.47,63.715,9.58,9.22,.57,ash)
    wall(15.21,63.715,9.58,.57,10.08)
    house(14.84,67.25,6.44,6.5,8.32,cream,ash,[pi],true)
    slab(11.4,4.59,67.25,.46,7.46,6.5,ash)
    wall(11.4,67.25,.46,6.5,8.32)
    // Roof-level views can see over the arcade wings. The back lanes
    // below them are decorative, beyond the playable +/-12 m interior.
    for(const [x,w,z,d,height] of [[-18.49,10.92,75.648,23.618,7.261],[16.064,9.947,75.656,23.604,8.211]]){
      slab(x,-.288,z,w,1.479,d,0x6b6061)
      const back=x<0?72.92:71.01
      const X=x+(x<0?.31:-.28)
      for(const [a,b,h] of [[back,79.427,height],[79.961,86.91,height+1.064]]){
        slab(X,(h+.443)/2,(a+b)/2,w-1.223,h-.38,b-a,0xc39772)
        gable(X,(a+b)/2,w-1.223,b-a,h,ash,true,.253,false)
      }
    }
    panelsDone()
    flush('花村商店街 · 鱼旗街角')
  }
  // An L-shaped service street connects the western arcade door to the
  // main junction, with a shorter blind alley along the delivery route.
  function westLane(){
    paving(-18.5,68,11,8)
    house(-21.75,66.17,4.5,11.66,9.29,cream,ash,[half,pi],false)
    house(-13.36,62.45,3.17,3.1,8.62,pearl,teak,[pi,-half,half])
    house(-22.97,57.71,2.06,5.26,8.36,cream,oak,[half])
    house(-16.23,72.31,6.45,.62,8.96,cream,ash,[pi])
    frontage(-13.04,65.01,-half,1.89,8.49,ash)
    frontage(-13.04,70.84,-half,2.31,8.49,ash)
    face(-13.05,67.9,-half)
    for(let j=-1;j<=1;j+=2){
      box(ink,1.76*j,2.53,.11,.23,3.4,.42,metal)
      box(0x36dcff,1.76*j,2.52,.327,.084,3.05,.049,lit)
    }
    edge(0xab2534,0,4.43,.13,4.18,.94,.58)
    panel(kana,-13.516,4.43,67.9,3.375,.835,-half)
    for(let j=0;j<3;j++)edge(gunmetal,0,5.04+j*1.46,.036,3.49,.087,.128)
    face(0,0)
    kerb(-18.98,66.15,1.03,11.7,1)
    kerb(-13.76,67.96,1.387,7.85,-1)
    kerb(-15.45,62.36,.997,2.97,-1)
    kerb(-16.89,55.482,9.377,.81,1)
    frontage(-18.64,55.08,0,6.56,9.88,ash)
    for(let j=0;j<5;j++)box(pearl,-16.93+j*.36,.871,61.5,.184,.018,1.32,plaster)
    for(const z of [66.03,70.06]){
      beam(gunmetal,[-19.18,3.14,z],[-19.18,4.08,z],.188,metal)
      beam(0xffbf6f,[-19.18,3.2,z],[-19.18,4,z],.212,lit)
      glow(-19.06,3.57,z,2.65,0xff9442)
    }
    vending(-18.91,63.23,half,0xc64244)
    planter(-18.61,69.69,6.22)
    sign('喫茶',-18.86,4.054,67.91,1.774,.738,half,'#305643','#ffefdb')
    // The corner kitchen sits just below the white shop behind it. The
    // loading door faces the raised lane and sits three steps off the road.
    const l=-15.31,r=-11.36,z=51.715,y=8.54,X=(l+r)/2
    walk(X,z,r-l,6.73,y,4.36)
    slab(X,(y+4.36)/2,z,r-l,y-4.36,6.73,0xffe8d0)
    gable(X,z,r-l,6.73,y,ash,false,.48)
    const room=(a,b,c,d)=>{
      wall((a+b)/2,(c+d)/2,b-a,d-c,4.36)
      slab((a+b)/2,2.61,(c+d)/2,b-a,3.505,d-c,0xf0d8be)
    }
    room(l,l+.23,48.35,55.08)
    room(l+.23,r,48.35,48.974)
    room(l+.23,r,50.753,55.08)
    // Inset stock bay, with a small stack of crates behind the opening.
    walk(X,49.863,r-l,1.79,1.403)
    edge(0xb1a094,X,1.13,49.863,r-l,.555,1.79,plaster)
    for(let i=0;i<3;i++){
      const x=r+.158+.316*i,h=1.403-i*.175
      edge(0xb9aea4,x,(.84+h)/2,49.863,.318,h-.84,1.842,plaster)
      walk(x,49.863,.316,1.842,h)
    }
    for(let i=0;i<3;i++){
      const x=l+.73,z=49.469+(i%2)*.809,h=1.734+(i>1?.661:0)
      edge(i===1?0x795842:0xb38652,x,h,z,.86,.664,.769,timber)
      box(0xffdf9c,x+.441,h,z,.039,.633,.13,basic)
    }
    wall(l+.73,49.87,.86,1.6,2.725)
    box(0xffd082,r-1.52,4.344,49.87,.428,.048,.896,lit)
    glow(r-1.52,4.25,49.87,1.2,0xffb368)
    face(X,55.08)
    for(let i=-8;i<=8;i++)box(i%3?0xb98763:0xb07a54,i*.23,3.08,.028,.224,4.372,.069)
    for(const b of [1.1,2.52,5.31,8.34])band(0,b,r-l+.18,ash)
    for(const s of [-1,1])box(ash,s*((r-l)/2-.045),(y+.86)/2,.08,.21,y-.86,.215)
    face(r,z,half)
    for(let i=-14;i<=14;i++)box(i%3?0xc2997a:0xc49172,i*.23,6.46,.019,.228,3.748,.072)
    for(const u of [-3.303,.437,2.717,3.288])box(ash,u,4.661,.064,.139,7.625,.221)
    for(const h of [4.47,8.332])band(0,h,6.813,ash)
    box(ash,-1.47,6.455,.119,3.55,2.637,.245)
    box(ink,-1.47,6.455,.251,3.327,2.415,.036,basic)
    for(const q of [-1,1]){
      edge(0x454356,-1.47+q*.809,6.473,.298,1.524,2.329,.067)
      box(0x88807a,-1.47+q*.808,7.21,.353,1.533,.055,.062,metal)
    }
    box(teak,-1.47,5.155,.253,3.67,.116,.421)
    for(const s of [-1,1])box(oak,1.852+s*.945,2.562,.107,.176,2.633,.239)
    box(ash,1.852,4.114,.063,1.83,.715,.173)
    edge(0xe1d6c3,1.852,4.076,.184,1.659,.435,.108)
    sign('キッチン',r+.249,4.077,49.863,1.593,.407,half,'#f4e8d7','#34252a')
    edge(ink,.643,2.441,.249,.137,.381,.083)
    box(amber,.643,2.403,.296,.031,.063,.023,lit)
    face(0,0)
    kerb(r+.367,z,.734,6.73,1)
    pine(-14.78,55.81,6.32)
    for(const s of [-1,1]){
      box(0x9b8e83,-14.78+s*.28,1.21,55.81,.071,.86,.073,metal)
      box(0x9b8e83,-14.78,1.21,55.81+s*.28,.071,.86,.073,metal)
    }
    signal(-10.68,55.63,1)
    for(let i=0;i<2;i++){
      const z=48.603+i*.13
      beam(ink,[-11.137,1.16,z],[-11.137,8.312,z],.051,metal)
      curve(ink,[[-11.137,7.42-i*.21,z],[-10.776,6.98-i*.161,52.37],[-10.68,7.34-i*.18,55.63]],.026,metal)
      for(const h of [1.66,4.34,7.67])beam(0x89888b,[-11.137,h,z],[-11.137,h+.119,z],.063,metal)
    }
    for(const s of [-1,1]){
      const x=-10.68+s*.281
      beam(0xb3adaa,[x,6.04,55.63],[x,6.98,55.63],.252,metal,14)
      for(const h of [6.01,6.92])beam(0x686471,[x,h,55.63],[x,h+.092,55.63],.268,metal,14)
    }
    beam(ink,[-16.5,.89,55.53],[-16.5,6.85,55.53],.109,metal)
    wall(-16.5,55.53,.23,.23,6.85)
    curve(gunmetal,[[-16.51,4.78,55.53],[-16.51,5.04,55.57],[-16.53,5.18,57.02]],.056,metal)
    edge(ink,-16.53,5.18,57.06,.4,.14,.71)
    box(0xffefbc,-16.53,5.11,57.06,.29,.034,.61,lit)
    for(let j=0;j<3;j++)curve(ink,[[-16.49,6.73-j*.17,55.53],[-14.4,6.16-j*.17,55.011],[-10.68,6.94-j*.17,55.63]],.02,metal)
    van(-19.48,58.18,half)
    van(-5.09,56.78,-half)
    // Decal and embossed ridge on the side of the first delivery van.
    edge(0x295c2f,-5.31,1.962,57.894,1.76,.396,.066)
    sign('できたて',-5.31,1.959,57.931,1.727,.363,0,'#368538','#fff496')
    for(let j=0;j<2;j++){
      const x=-3.85+j*.69,z=58.056,c=j?0x2e9680:0x993423
      box(c,x,1.082,z,.61,.423,.488,basic)
      box(ink,x,1.313,z,.486,.036,.37,basic)
      for(const s of [-1,1])for(const t of [-1,1])box(c,x+s*.277,1.15,z+t*.214,.07,.568,.071,metal)
      wall(x,z,.61,.49,1.332)
    }
    // A small electric scooter tucked under the gable.
    for(const x of [-13.63,-12.76]){
      beam(ink,[x,1.119,55.94],[x,1.263,55.94],.215,metal)
      beam(0x66ecff,[x,1.142,55.94],[x,1.166,55.94],.225,lit)
    }
    edge(0xc43c60,-13,1.474,55.94,.984,.431,.478)
    edge(ink,-13.02,1.744,55.94,.655,.125,.354)
    beam(ash,[-13.59,1.18,55.94],[-13.69,1.944,55.94],.088,metal)
    edge(0xdd4773,-13.622,1.742,55.94,.144,.625,.314)
    beam(ink,[-13.68,1.981,55.61],[-13.68,1.981,56.27],.044,metal)
    wall(-13.136,55.94,1.29,.5,1.82)
  }
  // Panel joints follow the direction of travel, including the seam
  // around the exposed corner of the west arm. The supports are clear
  // of the lower shop doors, so the streets remain open underneath.
  function skywalk(x0,x1,z0,z1,h,turn=false){
    const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
    const len=turn?d:w,B=turn?w:d,n=Math.ceil(len/.783)
    walk(x,z,w,d,h,h-.495)
    face(x,z,turn?half:0)
    edge(0x848696,0,h-.327,0,len,.356,B)
    for(let j=0;j<n;j++){
      const u=len*((j+.5)/n-.5)
      box(j%3===2?0xc3bbba:0xd1cac3,u,h-.075,0,len/n-.008,.15,B,metal)
      if(j%2===1)box(0xafaead,u-len/(2*n),h-.264,0,.093,.521,B+.095,metal)
    }
    for(const s of [-1,1]){
      box(0x626374,0,h-.318,s*(B/2-.013),len,.316,.057,metal)
      beam(0x625f69,[-len/2,h-.539,s*.86],[len/2,h-.539,s*.86],.072,metal)
    }
    curve(ink,[[-len/2,h-.518,.06],[0,h-.961,.129],[len/2,h-.524,.06]],.041,metal)
    box(gunmetal,0,h-.564,.492,.774,.159,.308,metal)
    box(0xffffd7,0,h-.651,.492,.636,.026,.255,lit)
    face(0,0)
  }
  function upperStreet(left,right,rear,Z,front,H,loft){
    const W=right-left,D=Z-rear,X=(right+left)/2,M=(Z+rear)/2
    // Only the room facing the castle is roofed. The opposite half of
    // the floor is a sunlit alley against the back of the noodle shop.
    box(oak,X,H-.073,M,W,.171,D)
    wall(X,M,W,D,H,H-.161)
    gable(X,M,W,D,H,oak,true,.326)
    function part(a,b,z,lo,hi,c){
      wall((a+b)/2,z,b-a,.172,hi,lo)
      box(c,(a+b)/2,(lo+hi)/2,z,b-a,hi-lo,.172,plaster)
    }
    for(const s of [-1,1]){
      const x=s<0?left:right
      wall(x,M,.195,D,H,loft)
      slab(x,(loft+H)/2,M,.195,H-loft,D,0xd3aa85)
      face(x,M,s*half)
      for(const u of [-D/2,D/2])box(oak,u,(H+loft)/2,.081,.149,H-loft,.266)
      for(const y of [loft+.062,H-.161])box(ash,0,y,.143,D,.193,.265)
      box(ash,0,6.908,.128,D*.778,1.885,.14)
      box(ink,0,6.9,.213,D*.718,1.732,.033,basic)
      for(let k=-4;k<=4;k++)box(teak,k*D*.09,6.9,.271,.058,1.746,.089)
      face(0,0)
    }
    // Seen from the A gate, screen left is +X. This is a walk-out door
    // at board level. The bay to its right is plaster on both sides.
    const jambL=4.177,jambR=.613,head=loft+2.69
    part(left,jambR,rear,loft,H,cream)
    part(jambL,right,rear,loft,H,cream)
    part(jambR,jambL,rear,head,H,cream)
    for(const x of [left,-2.933,-1.165,jambR,jambL,right]){
      const w=x===jambL||x===jambR?.211:.132
      box(ash,x,(loft+H)/2,rear,w,H-loft,.274)
      wall(x,rear,w,.274,H,loft)
    }
    for(const y of [head,H-.137])box(oak,X,y,rear,W+.206,.176,.321)
    for(const [a,b] of [[left,jambR],[jambL,right]])
      box(ash,(a+b)/2,loft+.116,rear,b-a,.227,.241)
    box(ash,(jambL+jambR)/2,head-.094,rear,jambL-jambR+.559,.187,.416)
    box(teak,(jambL+jambR)/2,loft-.059,rear-.043,jambL-jambR,.136,.303)
    for(const x of [jambR,jambL]){
      box(ash,x,head-.198,rear,.29,.172,.382)
      box(0x987455,x,loft+.138,rear,.232,.25,.295,metal)
    }
    const doorA=-4.13,doorB=-1.58
    part(left,doorA,Z,loft,H,ash)
    part(doorB,right,Z,loft,H,ash)
    part(doorA,doorB,Z,7.942,H,oak)
    for(const [a,b] of [[left,doorA],[doorB,right]]){
      const n=Math.ceil((b-a)/.182)
      for(let i=0;i<n;i++)box(i%4===0?0xa26b43:0xb3794c,a+(b-a)*(i+.5)/n,(loft+H)/2,Z+.104,(b-a)/n-.008,H-loft,.062)
    }
    for(const x of [left+.035,doorA,doorB,1.034,right-.035]){
      box(ash,x,(loft+H)/2,Z,.161,H-loft,.359)
      box(oak,x,H-.223,M,.172,.181,D)
    }
    box(ash,X,H-.126,Z,W,.192,.395)
    box(teak,(doorA+doorB)/2,7.939,Z,2.621,.116,.302)
    box(0xffefd0,-2.844,H-.179,M,.864,.047,.379,lit)
    box(ink,-4.139,6.273,Z+.193,.083,.251,.042,metal)
    // Recessed meters and paired power conduits on the opposite wall.
    const mx=-2.46,mz=front-.124,width=shop.split-left,cx=left+width/2
    slab(cx,8.987,front-.066,width-.121,7.528,.092,0xfff9eb)
    for(let i=1;i<5;i++)box(0xafa29a,left+i*width/5,9.04,front-.114,.015,7.469,.019,metal)
    for(const y of [5.42,8.74,12.26])box(0xc6b9af,cx,y,front-.121,width-.137,.027,.026,metal)
    edge(0xb3a491,mx,6.637,mz,2.08,1.263,.163)
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const x=mx-.73+i*.462,h=6.409+j*.516
      for(const [r,d,c] of [[.198,.091,0x494950],[.158,.156,0x85868c],[.13,.208,0x383443]])
        beam(c,[x,h,mz-.073],[x,h,mz-.073-d],r,metal,12)
      box(0x849cbb,x,h,mz-.294,.183,.093,.027,metal)
      box(0x45668a,x,h,mz-.31,.151,.063,.009,lit)
      for(let j=-2;j<=2;j++)box(0xbfdded,x+j*.026,h,mz-.319,.014,.033,.006,lit)
      box(0x1d1724,x,h-.179,mz-.216,.112,.084,.087,metal)
      beam(ink,[x,h-.092,mz-.175],[x,h-.245,mz-.175],.047,metal)
    }
    for(const y of [6.37,6.891]){
      box(ink,mx+.841,y,mz-.105,.146,.113,.076,metal)
      box(0x9fff70,mx+.841,y,mz-.158,.081,.061,.039,lit)
      glow(mx+.841,y,mz-.185,.221,0x6fff67,.48)
    }
    for(const x of [mx-.75,mx+.75]){
      beam(gunmetal,[x,7.156,mz],[x,8.932,mz],.051,metal)
      box(gunmetal,x,8.869,mz,.174,.263,.3,metal)
      curve(ink,[[x,8.941,mz],[x-.45,8.648,Z+1.82],[x-.92,9.447,Z-.88]],.03,metal)
    }
    for(let i=0;i<15;i++)box(i%2?0xab754e:0x966541,X+(i-7)*W/15,loft-.053,M,W/15-.009,.118,D)
  }
  function ramen(){
    const {left:L,split:R,south:z,front}=shop
    const x=(L+R)/2,w=R-L,r=1.63,H=13.24
    const l=L+r,b=R-r,F=front-r
    function belt(c,a,h,out=0,mat=basic,top=1,bottom=.85,start=z){
      const contour=new T.Shape()
      contour.moveTo(L-out,-start)
      contour.lineTo(R+out,-start)
      contour.lineTo(R+out,-F)
      contour.absarc(b,-F,r+out,0,-half,true)
      contour.lineTo(l,-front-out)
      contour.absarc(l,-F,r+out,-half,-pi,true)
      contour.closePath()
      const geo=new T.ExtrudeGeometry(contour,{depth:h-a,bevelEnabled:false,curveSegments:8})
      tools.add(geo.rotateX(-half).translate(0,a,0),c,mat,top,bottom)
    }
    face(0,0)
    // Approximate the rounded footprint in strips. Keep the upper-storey
    // ledge and the pavement on the same edge as the visible shell.
    walk(x,(z+F)/2,w,F-z,H,4.376)
    walk(x,(51.88+F)/2,w,F-51.88,4.376,ground)
    for(let i=0;i<6;i++){
      const dz=r*(i+.5)/6
      walk(x,F+dz,b-l+2*Math.sqrt(r*r-dz*dz),r/6,H,ground)
    }
    belt(0xffefd4,.84,4.376,0,basic,1,.85,51.88)
    belt(0xd0bfa8,.86,1.124,.114,basic,1,.85,51.88)
    belt(0xb1a39e,3.742,3.951,.19,metal,1,.85,51.88)
    belt(0xe94016,3.914,4.376,.177,basic,1.15,.71,51.88)
    belt(0xe94016,4.376,5.141,.177,basic,1.15,.71)
    belt(0xbeb5af,5.109,5.26,.24,metal)
    for(let j=0;j<6;j++)box(0xac9790,l+j*(b-l)/5,2.444,front+.003,.014,2.569,.019,basic)
    shopBadges(x,l,b,F)
    box(0xe94016,L-.129,4.51,(z+F)/2,.135,1.16,F-z,basic)
    sign('RIKIMARU  RAMEN',L-.208,4.501,(z+F)/2,F-z-.039,1.133,-half,'#e44018','#fff299')
    edge(0x38303b,L-.523,6.883,z+.306,.916,3.256,.224)
    for(const s of [-1,1])sign('レストラン',L-.523,6.883,z+.306+s*.12,.856,3.153,s<0?pi:0,'#ffefd8','#324582',true)
    for(let j=0;j<3;j++){
      const y=5.26+2.51*j
      belt(0xfff4e2,y,y+.743,.056,basic,1,.78)
      belt(0xa69591,y+.709,y+.841,.134,metal)
      belt(0x665f63,y+.835,y+2.173,.012,basic,.51,1.18)
      belt(0x9e928c,y+2.16,y+2.284,.14,metal)
      belt(0xfff4e2,y+2.264,y+2.513,.056)
      for(const u of [l,x-1.162,x+1.162,b])
        box(0x807574,u,y+1.507,front+.031,.085,1.362,.093,metal)
      for(const s of [-1,1]){
        const xx=s<0?L:R
        for(const v of [z+.333,z+2.484,z+5.16,z+7.53,z+9.978,F])
          box(0x887e7d,xx+.031*s,y+1.507,v,.087,1.362,.084,metal)
        // Corner glazing divided at 45 degrees, with a ceramic rear pier.
        const q=(r+.029)*Math.SQRT1_2
        box(0x766d6c,(s<0?l:b)+q*s,y+1.507,F+q,.079,1.371,.079,metal)
        box(0xfff4e2,xx,y+1.541,z+.24,.144,1.538,.557,basic)
      }
    }
    belt(0x9c9196,12.78,12.973,.347,metal)
    belt(0xeee1d7,12.969,H,.114)
    // A sloping band of matching grey kawara curls around the front.
    const ring=(d)=>{
      const list=[[L-d,z]]
      for(const s of [-1,1])for(let i=0;i<=12;i++){
        const t=half*(s<0?i:12-i)/12
        list.push([(s<0?l:b)+s*(r+d)*Math.cos(t),F+(r+d)*Math.sin(t)])
      }
      return [...list,[R+d,z]]
    }
    const lower=ring(.466),upper=ring(.056),pts=[],tris=[],uv=[]
    let run=0
    for(let i=0;i<lower.length;i++){
      if(i){
        run+=Math.hypot(lower[i][0]-lower[i-1][0],lower[i][1]-lower[i-1][1])
        const k=2*i
        tris.push(k-2,k-1,k,k-1,k+1,k)
      }
      pts.push(lower[i][0],12.847,lower[i][1],upper[i][0],H+.008,upper[i][1])
      uv.push(run/2.44,0,run/2.44,.253)
    }
    const trim=new T.BufferGeometry()
    trim.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    trim.setAttribute('uv',new T.Float32BufferAttribute(uv,2));trim.setIndex(tris)
    tools.add(trim,0xd6d7e4,kawara)
    // Pole, ballast housings and windsock.
    const px=-1.34,pz=49.976
    edge(gunmetal,px,H+.314,pz,2.268,.636,2.755)
    for(const s of [-1,1]){
      const u=px+s*.574
      edge(0x9da5b5,u,H+.451,pz+.13,1.054,.915,2.484)
      for(let j=0;j<7;j++)box(ink,u,H+.91,pz-.411+j*.221,.589,.022,.112,metal)
      beam(0xf27231,[u,H+.888,pz+.59],[px,H+1.21,pz-.428],.074,metal)
    }
    walk(px,pz,2.268,2.755,H+.919,H)
    windFish(px,pz-.64,H+.631)
    vending(L-.617,50.131,-half,0x3272aa)
    for(let j=0;j<3;j++){
      const u=-2.871+j*.317
      box(gunmetal,u,1.821,front+.087,.315,.439,.154,metal)
      beam(ink,[u,1.824,front+.158],[u,1.824,front+.214],.113,metal)
      beam(brass,[u,1.824,front+.211],[u,1.824,front+.228],.069,metal)
    }
    mascot(L+.977,front+.193)
  }
  // One continuous enamel plate. The corner badges also appear on the
  // delivery van so the vehicle is visually tied to this storefront.
  function shopBadges(x,l,b,f){
    const badge=paint(320,320,c=>{
      c.save();c.translate(160,158);c.rotate(-.16)
      const dot=(x,y,r,color)=>{
        c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle=color;c.fill()
      }
      const pen=(s,color,w)=>{
        c.lineJoin=c.lineCap='round';c.strokeStyle=color;c.lineWidth=w
        c.beginPath();s.forEach(([u,v])=>c.lineTo(u,v));c.stroke()
      }
      for(const s of [-1,1]){
        const arm=s<0?[[-66,2],[-93,24],[-142,36]]:[[57,3],[114,-56],[127,-97]]
        const foot=s<0?[[-15,38],[-41,95],[-125,137]]:[[3,33],[61,75],[4,110]]
        for(const [color,w] of [['#3a1f22',24],['#92be23',13]]){
          pen(arm,color,w);pen(foot,color,w)
          pen([[s*26,-69],[s*47,-126]],color,w*.69)
        }
        dot(s*47,-130,16,'#342335');dot(s*47,-130,11,'#f4bb4c')
      }
      const grad=c.createLinearGradient(0,-105,0,61)
      grad.addColorStop(0,'#ffe365');grad.addColorStop(1,'#8fb516')
      dot(0,-19,88,'#3c2633');dot(0,-19,83,grad)
      for(const s of [-1,1]){
        dot(s*62,-49,31,'#1f2637');dot(s*62,-49,26,'#fff5ca')
        dot(s*62+6,-52,15,'#272439');dot(s*62+13,-58,5,'#fff5de')
      }
      c.fillStyle='#661331';c.beginPath();c.arc(0,-22,47,0,pi);c.fill()
      c.fillStyle='#ff5445';c.beginPath();c.ellipse(0,6,25,12,0,0,2*pi);c.fill()
      c.fillStyle='#fff1d3';c.fillRect(-34,-21,12,12);c.fillRect(22,-21,12,12)
      c.restore()
    })
    badge.transparent=true;badge.alphaTest=.04
    for(const s of [-1,1]){
      const d=1.834*Math.SQRT1_2
      panel(badge,(s<0?l:b)+s*d,4.534,f+d,1.138,1.138,s*pi/4)
    }
    panel(badge,-6.101,1.991,57.957,.603,.603)
    const fascia=paint(1536,288,(ctx,W,H)=>{
      ctx.fillStyle='#e63e18';ctx.fillRect(0,0,W,H)
      const grade=ctx.createLinearGradient(0,0,0,H)
      grade.addColorStop(0,'#801f1088');grade.addColorStop(.63,'#ffbb6b00');grade.addColorStop(1,'#fc700c88')
      ctx.fillStyle=grade;ctx.fillRect(0,0,W,H)
      for(let j=0;j<5;j++){
        ctx.fillStyle='#ffaf7144';ctx.fillRect(j*W/5,0,4,H)
        ctx.fillStyle='#5e1e1644';ctx.fillRect(j*W/5-4,0,4,H)
      }
      // The supplied street frame has light already baked into its red
      // enamel. Use just the photographed ink, so the sun can move again.
      const plate=stageImage('ramen')
      if(plate){
        const mask=document.createElement('canvas')
        mask.width=plate.width;mask.height=plate.height
        const c=mask.getContext('2d')
        c.drawImage(plate,0,0)
        const layer=c.getImageData(0,0,mask.width,mask.height)
        for(let i=0;i<layer.data.length;i+=4){
          const a=1-T.MathUtils.smoothstep(layer.data[i],52,129)
          layer.data[i]=36;layer.data[i+1]=27;layer.data[i+2]=31;layer.data[i+3]=Math.round(255*a)
        }
        c.putImageData(layer,0,0)
        ctx.save();ctx.translate(0,H*.035);ctx.transform(1,-.023,0,1,0,0)
        ctx.imageSmoothingQuality='high'
        ctx.shadowColor='#461207ba';ctx.shadowBlur=6;ctx.shadowOffsetY=10
        ctx.drawImage(mask,3,35,248,74,W*.073,H*.045,W*.854,H*.946)
        ctx.restore()
        return
      }
      ctx.font='900 196px "Yu Gothic","Microsoft YaHei",sans-serif'
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
      for(let j=0;j<5;j++)for(const i of [6,0]){
        const char='ラーメン屋'[j],u=(j+.5)*W/5+i,v=H*.506+i
        ctx.fillStyle=ctx.strokeStyle=i?'#842e1b':'#241c22';ctx.lineWidth=7
        ctx.strokeText(char,u,v);ctx.fillText(char,u,v)
      }
    },false)
    fascia.name='ramen-enamel';fascia.roughness=.37;fascia.metalness=.12
    panel(fascia,x,4.527,f+1.818,b-l,1.201)
  }
  function windFish(X,Z,y){
    face(X,Z,-.63)
    const x=0,z=0
    const h=y+4.17
    beam(gunmetal,[x,y,z],[x,h+.082,z],.072,metal)
    for(const s of [-1,1])beam(pearl,[x,h,z],[x+1.198,h+.39*s,z],.019,basic)
    wall(X,Z,.128,.128,h,y)
    const shape=[[0,.375],[.21,.429],[.742,.57],[1.017,.666],[1.408,.581],[1.753,.555],
      [1.84,.609],[2.146,.481],[2.363,.532],[2.702,.381],[2.851,.406],[3.173,.248],[3.483,.194]]
    const axis=x+1.178
    for(let i=1;i<shape.length;i++){
      const [a,r0]=shape[i-1],[b,r1]=shape[i],m=(a+b)/2
      const geo=new T.CylinderGeometry(r1,r0,b-a,18,1,true).rotateZ(-half).translate(axis+m,h,z)
      tools.add(geo,i<=2?0x4dccea:i<=3?0xffcc53:0xff4b15,basic,1.42,.66)
    }
    tools.add(new T.TorusGeometry(.378,.053,6,20).rotateY(half).translate(axis,h,z),0x53ccfe,basic)
    for(const s of [-1,1]){
      for(const [r,d,c] of [[.202,.653,0x428bcd],[.136,.681,pearl],[.074,.713,ink]]){
        beam(c,[axis+1.041,h+.053,z+s*(d-.087)],[axis+1.041,h+.053,z+s*d],r,basic,16)
      }
      for(const i of [0,1])curve(0x3daacc,[[axis+1.35+i*.263,h+.289,z+.491*s],
        [axis+1.547+i*.179,h,z+.584*s],[axis+1.327+i*.078,h-.313,z+.465*s]],.037,basic)
      const fin=new T.Shape()
      fin.moveTo(3.37,-.098);fin.quadraticCurveTo(4.11,.431,5.201,.472)
      fin.quadraticCurveTo(4.37,.204,4.019,-.104);fin.lineTo(3.369,-.087)
      const tail=new T.ExtrudeGeometry(fin,{bevelEnabled:false,depth:.11})
      tail.scale(1,s,1).translate(axis,h,z-.055)
      tools.add(tail,0xfa4e26,basic)
      curve(0x33bdea,[[axis+4.041,h+.009*s,z+.061],[axis+4.526,h+.204*s,z+.061],[axis+4.945,h+.373*s,z+.061]],.036,basic)
    }
    face(0,0)
  }
  function mascot(x,z){
    // Hanging noodle-shop sculpture. Mixed polished steel, enamel and
    // internally lit strips keep its silhouette visible from both streets.
    face(x,z,-.378)
    // Tip the whole sculpture towards the street, keeping the dish,
    // noodles and hands registered to one another around the same pivot.
    const tilt=.387,co=Math.cos(tilt),si=Math.sin(tilt)
    const tipped=([u,v,w])=>[u,6.13+(v-6.13)*co-(w-.62)*si,.62+(v-6.13)*si+(w-.62)*co]
    function oval(c,x,y,z,w,h,d,m=basic,angle=0){
      const g=new T.SphereGeometry(1,20,14).scale(w,h,d).rotateZ(angle).rotateX(tilt).translate(...tipped([x,y,z]))
      tools.add(g,c,m,1.15,.56)
    }
    const lime=0x91bd19,turquoise=0x1798af,gold=0xfaae39
    for(const s of [-1,1]){
      beam(gunmetal,[s*.66,5.41,-1.3],[s*.66,5.88,.66],.14,metal)
      oval(0xffa526,s*.698,5.628,.992,.168,.187,.154,lit)
    }
    // A blue visor with a shadowed rim behind the lime mascot.
    for(const [v,r,col] of [[.243,1.81,gunmetal],[.316,1.755,0x6acfff],[.392,1.613,0x16314b]]){
      oval(col,0,7.432,v,r,r*.95,.317,basic)
    }
    oval(0x6c7a87,0,6.11,.62,2.049,.681,1.49,metal)
    oval(0xffec83,0,6.17,.62,2.081,.187,1.533,lit)
    oval(brass,0,6.29,.62,2.078,.193,1.535,metal)
    oval(turquoise,0,7.38,.466,1.384,1.365,1.09)
    oval(lime,0,7.619,.822,1.135,1.153,1.049)
    oval(0xffeaaa,0,7.18,1.52,.902,.653,.391)
    oval(0x4f3031,0,7.543,1.714,.823,.291,.279)
    for(const s of [-1,1]){
      oval(pearl,s*.531,8.252,1.578,.308,.398,.248)
      oval(ink,s*.493,8.241,1.802,.123,.206,.087)
      oval(pearl,s*.493+.038,8.323,1.874,.038,.057,.023,lit)
      oval(lime,s*.54,8.587,1.577,.33,.142,.177,basic,.369*s)
      oval(pearl,s*.511,7.664,1.914,.123,.097,.073)
      oval(0xf26a25,s*.504,8.914,.937,.204,.626,.199,basic,-s*.53)
      oval(0xb9becc,s*1.79,7.101,1.669,.396,.445,.361,metal,.28*s)
      curve(gunmetal,[[s*.989,7.192,.75],[s*1.63,6.76,1],[s*1.765,7.099,1.531]].map(tipped),.152,metal)
    }
    curve(0xe14f35,[[.08,7.46,1.95],[.438,7.362,1.98],[.885,7.534,1.792],[.999,7.949,1.577]].map(tipped),.125,basic)
    oval(turquoise,1.386,7.205,1.954,.868,.377,.599,basic,.25)
    oval(pearl,1.382,7.331,1.943,.916,.161,.62,basic,.25)
    oval(gold,1.398,7.497,1.977,.489,.117,.486)
    for(let j=0;j<2;j++)beam(oak,tipped([-2.42,7.244+j*.437,1.744]),tipped([-.748,7.994+j*.068,2.096]),.049,basic)
    for(const [i,c] of [[0,0x674932],[1,0x8a3f34],[2,0x696738]]){
      oval(c,1.114+i*.305,7.55,1.794,.161,.11,.338,basic,-.089)
    }
    oval(pearl,1.579,7.637,2.188,.349,.052,.271)
    oval(amber,1.594,7.703,2.191,.168,.094,.136,lit)
    for(let j=0;j<3;j++)curve(gold,[[-.9+j*.046,7.943,2.095],[-.638,7.939,2.183],[.256,7.217+.053*j,2.396],[.945,7.226+.067*j,2.283],[1.338,7.542,2.081]].map(tipped),.067,basic)
    glow(x-.475,6.17,z+2.156,3.6,amber,.234)
    face(0,0)
  }
  tools.detail(6410,()=>arcade(tools,solid,{lit,edge,wall,walk,flush,place,paint,panel,panelsDone,posters,displays,title}))
  market()
}
