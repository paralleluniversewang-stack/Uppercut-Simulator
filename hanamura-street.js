// All spans meet this same open lane. +Z faces the arcade and -Z the gate.
// The side entrances are one storey BELOW the lane, at different heights.
export const shop={left:-4.7,split:1.35,right:6.5,rear:27.4,north:36,south:39.65,front:53.91,loft:5.19}
const {left,split,right,rear,north,south,front,loft}=shop
const half=Math.PI/2,pi=Math.PI,ground=.86,landing=2.25,dining=1.76
const cream=0xf4dec2,ash=0x67402e,oak=0x492c25,teak=0xad7041,ink=0x222032,pearl=0xfff3df
const brown=0x81563e,grey=0xa69b98,brass=0xbb865b

export function street(tools,parts){
  const {face,box,beam,curve,slab,timber,basic,plaster,metal,sign,glow}=tools
  const {wall,walk,house,gable,frontage,kerb,skywalk,edge,lit,vending,van,pine,signal,flush}=parts
  // Extents are used for all shop partitions and enclosed stair flights.
  function panel(a,b,c,d,lo,hi,col=cream,mat=plaster,floor=false){
    const x=(a+b)/2,z=(c+d)/2
    box(col,x,(lo+hi)/2,z,b-a,hi-lo,d-c,mat)
    const collider=floor?walk:wall
    collider(x,z,b-a,d-c,hi,lo)
  }
  function flight(start,end,across,w,lo,hi,count,alongZ=false,wood=false){
    const t=(end-start)/count,rise=(hi-lo)/count
    for(let i=0;i<count;i++){
      const u=start+(i+.5)*t,h=lo+rise*(i+1)
      const [x,z,W,D]=alongZ?[across,u,w,Math.abs(t)]:[u,across,Math.abs(t),w]
      walk(x,z,W,D,h,ground)
      box(wood?oak:0x897c7a,x,(ground+h)/2,z,W,h-ground,D,wood?timber:plaster)
      box(wood?0xc8824b:0xd9c9b8,x,h-.046,z,W+.006,.092,D+.006,wood?timber:plaster,0,0,true)
    }
    face(alongZ?across:start,alongZ?start:across,alongZ?(t<0?pi:0):Math.sign(t)*half)
    for(const s of [-1,1]){
      const x=s*(w/2-.056)
      beam(wood?teak:grey,[x,lo+.114,0],[x,hi+.114,Math.abs(end-start)],.094,wood?timber:plaster,6)
    }
    face(0,0)
  }
  function cones(points){
    for(const [x,z] of points){
      box(ink,x,.917,z,.445,.104,.445,basic)
      for(let i=0;i<5;i++)beam(i===2?pearl:0xff6216,[x,.957+i*.126,z],[x,1.087+i*.126,z],.183-i*.036,metal,8)
    }
  }
  function mirror(x,z,a){
    face(x,z,a)
    beam(0xe6823f,[0,ground,0],[0,4.05,0],.067,metal)
    beam(0xee7331,[0,3.71,.05],[0,3.71,.189],.49,metal,24)
    beam(0x526278,[0,3.71,.187],[0,3.71,.228],.437,metal,24)
    curve(0xdbe4ea,[[-.35,3.66,.231],[-.3,3.87,.231],[-.16,4,.231]],.023,metal)
    edge(pearl,0,2.573,.09,.241,.89,.045)
    face(0,0)
    sign('注意',x+.119*Math.sin(a),2.57,z+.119*Math.cos(a),.223,.81,a,'#f9f3de','#442724',true)
    wall(x,z,.158,.158,4.05)
  }
  function scooter(x,z,y,c){
    for(const s of [-1,1]){
      beam(ink,[x-.113,y+.233,z+.518*s],[x+.103,y+.233,z+.518*s],.242,metal)
      beam(0x748392,[x-.122,y+.233,z+.518*s],[x+.115,y+.233,z+.518*s],.12,metal)
    }
    edge(c,x,y+.536,z,.578,.475,1.271,metal)
    edge(ink,x,y+.817,z-.138,.525,.134,.766,metal)
    edge(c,x,y+.873,z+.559,.408,.648,.164,metal,.155)
    beam(ink,[x-.426,y+1.207,z+.524],[x+.426,y+1.207,z+.524],.047,metal)
    beam(0xffefaa,[x,y+1.106,z+.682],[x,y+1.106,z+.719],.117,lit)
    wall(x,z,.6,1.431,y+1.208,y)
  }
  function menu(x,y,z,a,w){
    const k=w/4
    face(x,z,a)
    box(ink,0,y,0,w+.182,1.148,.116,metal)
    for(let j=0;j<4;j++){
      const u=k*(j-1.5),c=[0xeb8438,0xc43033,0x3e817e,0xcc5b2a][j]
      box(0xfff5cc,u,y,.072,k-.048,1.01,.046,lit)
      box(c,u,y+.365,.109,k-.068,.242,.054,basic)
      for(const [v,r,col] of [[.101,.299,0x7f3325],[.122,.256,0xfbb04f]]){
        beam(col,[u,y-.09,v],[u,y-.09,v+.025],r,basic,16)
      }
      for(let i=0;i<4;i++){
        const p=u+.136*Math.cos(i*2.4),q=y-.08+.137*Math.sin(i*2.4)
        beam([0x39612f,pearl,0xa14225,0x50823b][i],[p,q,.15],[p,q,.172],.077,basic,10)
      }
    }
    face(0,0)
  }

  // One interior joins the lower bar on the west to the elevated dining
  // room on the east. The kitchen fills the blind corner under the lane.
  function restaurant(){
    const ceiling=4.66,barEnd=51.88
    box(0x92634a,.9,4.331,45.762,11.158,.095,12.241)
    for(const z of [40.38,43.485,46.587,49.777,51.717])box(ash,.9,4.25,z,11.136,.142,.159)
    for(const z of [29,31.4,33.8,35.87])box(brown,.9,4.58,z,11.12,.158,.153)
    panel(left,right,rear,south,ceiling,loft,0xd4c7b9,plaster,true)
    panel(left,right,rear,north,ground,dining,brown,timber,true)
    panel(left,2.61,north,south,ground,dining,0xbda288,plaster,true)
    panel(left,left+.216,north,south,dining,ceiling,cream)
    panel(2.39,2.61,north,south,dining,ceiling,0x70362c,timber)
    panel(-1.03,2.39,north,north+.19,dining,ceiling,0x773a30,timber)
    panel(left+.216,2.39,south-.28,south,dining,ceiling,ash,timber)
    for(const x of [-3.37,-2.21,-1.05,.11,1.27]){
      box(grey,x,2.21,38.84,1.132,.876,.833,metal)
      box(pearl,x,2.647,38.84,1.161,.06,.849,metal)
      beam(ink,[x,2.67,38.8],[x,2.73,38.8],.267,metal)
    }
    wall(-1.05,38.84,5.8,.85,2.73,dining)
    box(0xffe1a4,-1.06,4.62,37.54,3.716,.093,.29,lit)
    panel(5.93,right,north,south,ground,ceiling,0x70362c,timber)
    // The dining floor is five steps above the street on both facades.
    flight(39.6,37.66,4.27,3.32,ground,dining,5,true,true)
    panel(2.61,5.93,north,37.66,ground,dining,brown,timber,true)
    // Looking back from A, -X is the RIGHT bay on the ground floor.
    // Both the street stair and its threshold meet the kitchen level.
    const gateX=-2.54,gateWidth=2.41
    const a=gateX-gateWidth/2,b=gateX+gateWidth/2
    panel(left,a,rear,rear+.23,dining,ceiling,cream)
    panel(b,right,rear,rear+.23,dining,ceiling,cream)
    panel(a,b,rear,rear+.23,4.297,ceiling,ash,timber)
    flight(25.59,rear,gateX,gateWidth,ground,dining,5,true)
    for(const x of [a,b]){
      box(ash,x,3.094,rear+.094,.164,2.725,.426)
      box(0x765142,x,1.874,rear+.092,.189,.253,.474)
    }
    box(oak,gateX,4.304,rear+.075,gateWidth+.46,.208,.54)
    box(0xfff0d5,gateX,4.679,rear-.155,1.574,.366,.12,basic)
    sign('キッチン',gateX,4.676,rear-.22,1.377,.286,pi,'#ffefcf','#422a27')
    box(ink,b+.189,2.799,rear-.055,.155,.278,.095,metal)
    box(0xd19a61,b+.189,2.842,rear-.109,.079,.054,.019,lit)
    panel(left,left+.216,rear+.23,north,dining,ceiling,0xcea579)
    panel(right-.214,right,rear+.23,29.96,ground,ceiling)
    panel(right-.214,right,33.34,north,ground,ceiling)
    panel(right-.214,right,29.96,33.34,4.351,ceiling,ash,timber)
    flight(8.29,right,31.65,3.38,ground,dining,5)
    for(const z of [29.96,33.34])box(oak,right,3.134,z,.29,2.92,.179)
    for(let i=-1;i<=1;i++)box(0x354267,6.57,4.163,31.65+i*1.071,.079,.629,1.044,basic)
    sign('入口',6.523,2.94,29.56,.323,.678,half,'#fff8cf','#1e3b47',true)
    sign('いらっしゃいませ',2.91,4.052,rear+.245,4.18,.66,0,'#933624','#ffd6aa')
    menu(left+.276,3.22,31.94,half,5.19)
    for(let i=0;i<5;i++){
      const x=1.08+i*.938
      box(oak,x,2.168,rear+.62,.921,.846,.647)
      box(teak,x,2.633,rear+.62,.939,.117,.703)
      box(0x952a22,x,2.245,rear+1.391,.466,.152,.466,basic)
      beam(brass,[x,dining,rear+1.391],[x,2.192,rear+1.391],.063,metal)
    }
    // Dark stone skirt, glazed shop windows and a cream plaster gable.
    for(const s of [-1,1]){
      const x=s<0?left:right
      face(x,(rear+north)/2,s*half)
      for(const h of [1.201,4.592,5.094])box(ash,0,h,.074,north-rear,.244,.216)
      for(const u of [-4.14,4.14])box(oak,u,2.981,.063,.217,4.228,.231)
      face(0,0)
    }
    // Timber trim and the stone skirt stop at the reveals. The plaster
    // bay and the counter on the other side are continuous.
    for(const x of [left+.117,.291,4.093,right-.126])box(ash,x,2.961,rear-.046,.176,4.194,.216)
    box(ash,.9,4.763,rear-.01,11.22,.342,.219)
    for(const [l,r] of [[left,a],[b,right]]){
      box(0x92847a,(l+r)/2,1.267,rear-.044,r-l,.829,.176,plaster)
      box(ash,(l+r)/2,1.714,rear-.079,r-l,.138,.194)
    }
    face(0,0)
    // The front wrap is solid for its last two metres only.
    panel(left,left+.23,south,44.71,ground,4.376,cream)
    panel(left,left+.23,48.22,barEnd,ground,4.376,cream)
    panel(left,left+.23,44.71,48.22,3.895,4.376,oak,timber)
    panel(right-.23,right,south,barEnd,ground,4.376,cream)
    for(let i=0;i<5;i++)box(0xebe2d1,left+.061,3.728,45.08+.693*i,.058,.637,.672,basic)
    for(const z of [44.71,48.22])box(oak,left,2.427,z,.353,3.157,.179)
    sign('出口',left+.251,2.461,44.26,.323,.701,half,'#fff8cf','#26543a',true)
    sign('本日のおすすめ',right-.252,3.787,45.46,5.48,.729,-half,'#9a2922','#fff8bd')
    menu(right-.302,2.792,45.46,-half,5.41)
    box(brown,6.03,1.727,45.44,.593,.135,6.237)
    for(let j=0;j<5;j++)stool(5.24,43.09+j*1.182)
    for(const [x,y,z,w,d,h] of [[.9,.86,45.77,10.97,12.24,4.368],[.9,dining,31.73,10.91,8.34,ceiling]]){
      const n=Math.ceil(d/.37)
      for(let j=0;j<n;j++)box(j%3===1?0x985b3d:0x935437,x,y-.008,z+(j+.5)*d/n-d/2,w,.049,d/n-.006)
      for(let i=-1;i<=1;i++)for(const s of [-1,1]){
        const X=x+i*3.68,Z=z+s*d*.24
        box(oak,X,h-.08,Z,1.37,.14,.818)
        box(0xffe5bf,X,h-.16,Z,1.186,.054,.656,lit)
        for(let k=-1;k<=1;k++)box(brown,X+k*.294,h-.19,Z,.052,.032,.697)
        glow(X,h-.224,Z,2.472,0xffb45d,.19)
      }
    }
    // A recessed serving hatch in the divider and the lower bar.
    box(oak,-.882,2.97,39.71,6.109,2.297,.139)
    box(0xb38e64,-.882,2.819,39.816,5.772,1.891,.089,plaster)
    edge(0x352f34,-.88,3.371,40.013,4.328,.361,.836)
    box(0xffc985,-.88,3.184,40.052,3.807,.043,.315,lit)
    edge(teak,-.85,1.821,40.68,6.012,.174,.893,timber)
    box(ash,-.85,1.324,40.68,5.91,.931,.757)
    walk(-.85,40.68,6.012,.893,1.908)
    for(let i=0;i<5;i++){
      const x=-3.22+i*1.184
      beam(pearl,[x,1.914,40.663],[x,2.058,40.663],.209,basic,14)
      beam(0xde8b2e,[x,2.058,40.663],[x,2.069,40.663],.178,basic,14)
      for(const s of [-1,1])beam(ink,[x-.226,2.08,40.70+s*.024],[x+.21,2.08,40.562+s*.024],.011,timber,6)
      stool(x,41.741)
    }
    box(ash,.94,1.47,51.74,10.798,1.141,.291)
    box(teak,.94,2.057,51.69,10.799,.114,.425)
    for(const x of [-.38,1.654])for(const z of [49.56,34.307]){
      const h=z<36?dining:ground
      box(ash,x,h+.436,z,1.79,.849,.754)
      box(teak,x,h+.885,z,1.92,.115,.833)
      wall(x,z,1.905,.849,h+.947,h)
    }
    function stool(x,z){
      box(0xb43b25,x,1.452,z,.491,.127,.495,basic,0,0,true)
      for(const s of [-1,1])box(teak,x+.173*s,1.131,z,.092,.573,.344)
      walk(x,z,.491,.495,1.516)
    }
  }

  // The pale tower and the narrower workshop bay meet at a party wall.
  // This canopy stops above the shopfront and never spans the street.
  function shopBay(){
    const X=(right+split)/2,W=right-split,M=(south+front)/2,D=front-south
    panel(split,right,51.88,front,ground,4.376,0xffe1ae)
    panel(split,right,south,front,4.376,9.78,0xdec49e,plaster,true)
    gable(X,M,W,D,9.78,ash,false,.246)
    for(const s of [-1,1]){
      const x=X+s*W*.475
      box(ash,x,7.363,front+.031,.164,4.678,.167)
      box(ash,x,7.363,south-.031,.164,4.678,.167)
    }
    for(let j=1;j<=10;j++)box(0xd3ae88,split+j*W/11,6.93,front+.024,.023,3.346,.037,plaster)
    for(const v of [south-.07,front+.07])for(const y of [5.136,8.674,9.587])box(brown,X,y,v,W,.158,.235)
    face(right,M,half)
    for(const v of [1.01,4.138,5.34,8.86])box(ash,0,v,.032,D,.208,.173)
    for(let i=-2;i<=2;i++){
      const u=i*2.675
      box(ink,u,2.552,.077,2.52,2.209,.098,basic)
      box(0x624d4a,u,2.451,.14,2.29,1.877,.048,metal)
      box(ash,u,2.452,.157,.105,2.179,.09)
      box(brown,u,3.019,.147,2.462,.096,.083)
      box(brown,u,7.114,.081,2.34,1.943,.144)
      box(0x474052,u,7.112,.176,2.085,1.686,.076,metal)
      box(ash,u,7.121,.227,.073,1.69,.086)
    }
    face(0,0)
    box(0x453136,X,2.361,front+.014,3.658,2.913,.078)
    for(let i=-1;i<=1;i++){
      box(0x514555,X+i*1.126,2.35,front+.088,1.068,2.645,.083,metal)
      box(0x987769,X+i*1.126,2.25,front+.144,1.072,.102,.089,metal)
    }
    box(brass,X,4.49,front+.04,W-.121,.973,.198)
    sign('ようこそ　花村へ！',X,4.501,front+.152,W-.31,.853,0,'#d8b384','#ba482a')
    edge(0xb4a49a,X,5.269,front+.842,W+.072,.438,1.891)
    walk(X,front+.89,W+.072,1.794,5.488,5.05)
    for(let j=-2;j<=2;j++)box(pearl,X+j*.865,5.23,front+.884,.097,.523,1.969,metal)
    // Compact delivery crane with splayed legs, parked under the canopy.
    const x=X-.472,z=55.19
    for(const s of [-1,1])for(const k of [-1,1]){
      beam(ink,[x+s*.29,1.65,z+k*.22],[x+s*.928,1.056,z+k*.613],.16,metal,6)
      beam(pearl,[x+s*.41,1.576,z+k*.29],[x+s*.928,1.12,z+k*.613],.135,metal,6)
      edge(pearl,x+s*.928,1.02,z+k*.613,.468,.297,.396)
    }
    edge(ink,x,1.679,z,1.226,.601,1.122)
    edge(0xbd3024,x,1.983,z,1.36,.365,1.194)
    edge(pearl,x,2.311,z,1.159,.359,1.129)
    beam(ink,[x,2.381,z],[x-.682,3.365,z],.18,metal)
    beam(pearl,[x-.681,3.361,z],[x-.474,4.291,z],.153,metal,6)
    for(const [a,b] of [[x,2.473],[x-.682,3.365],[x-.473,4.291]])
      beam(0xf45020,[a,b,z-.24],[a,b,z+.237],.241,metal)
    wall(x,z,1.602,1.233,2.471)
    cones([[1.403,55.89],[5.32,55.52]])
  }
  function overhead(){
    skywalk(-13.4,left,north,south,loft)
    skywalk(-13.4,-10.41,25,north,loft,true)
    skywalk(right,11.6,north,south,loft)
    // Median, traffic signals and two piers framing the tunnel, never a
    // second bridge to the gate. The raised utility lane has both ends open.
    for(const [x,z] of [[-8.19,37.826],[-10.973,35.572],[-10.973,30.221]]){
      const h=loft-.49
      beam(0xcebba9,[x,.894,z],[x,h,z],.463,plaster,18)
      beam(0xa19389,[x,.872,z],[x,1.189,z],.535,plaster,16)
      beam(0x807782,[x,h-.17,z],[x,h+.016,z],.604,metal,16)
      wall(x,z,.939,.939,h)
    }
    edge(0xa0918b,-8.19,.92,37.128,1.792,.16,5.116,plaster)
    edge(0xc7b9ac,-8.19,.964,37.128,1.586,.13,4.869,plaster)
    walk(-8.19,37.128,1.792,5.116,1.029)
    scooter(-7.697,36.322,1.029,0x639c2d)
    for(const x of [-7.174,-9.776]){
      edge(ink,x,4.192,39.422,1.224,.395,.467)
      for(let i=-1;i<=1;i++){
        const col=[0x77f9a5,0xffc453,0xe54921][i+1]
        beam(col,[x+.358*i,4.185,39.644],[x+.358*i,4.185,39.71],.131,lit)
      }
    }
    for(const z of [36.27,36.93]){
      edge(0xa33922,-4.43,5.381,z,.676,.376,.652)
      for(let i=-1;i<=1;i++)beam(0x3a5740,[-4.425+i*.197,5.56,z],[-4.425+i*.197,5.726,z],.068,metal)
      wall(-4.43,z,.651,.65,5.701,loft)
    }
    // Lane surface between two independent roof lines.
    for(let i=0;i<14;i++)box(0xcab59c,left+(i+.5)*.8,loft-.024,37.827,.792,.057,3.645,plaster)
  }
  function west(){
    house(-18.7,22.5,10.6,5,9.93,cream,brown,[half])
    house(-16.775,29.55,6.75,2.7,9.21,0xdbb789,ash,[half],true)
    for(const z of [25,28.2]){
      for(let i=0;i<32;i++)box(i%6?0xae7958:0x966047,-20.04+.211*i,4.465,z,.205,7.21,.046)
      for(const y of [1.83,4.47,7.894])box(ash,-16.775,y,z,6.756,.14,.146)
    }
    house(-18.7,41.65,10.6,13.4,9.84,0xecd2b0,brown,[half,pi])
    house(-19.655,51.715,8.69,6.73,9.88,0xf0ded6,ash,[half])
    // Short projection facing the west restaurant door leaves the main
    // carriageway clear and turns into the alley by the loading bay.
    house(-12.38,44.03,2.04,8.64,8.54,0xffe6c9,ash,[half,0],false)
    kerb(-10.878,44.03,.956,8.64,1)
    sign('かわいい雑貨',-10.852,4.859,45.098,3.814,.799,half,'#a14065','#fffbdb')
    sign('カラオケ',-10.84,4.859,41.664,2.723,.799,half,'#445490','#ffebbb')
    // Enclosed west cross-street. The stair runs back east, one shop away.
    panel(-20.15,-13.4,30.9,34.95,4.384,9.29,0xe1cdb8,plaster,true)
    gable(-16.775,32.925,6.75,4.05,9.29,oak,true)
    frontage(-13.4,32.925,half,4.05,9.29,brown,4.384)
    for(const z of [30.9,34.95]){
      const s=z<32?1:-1
      for(const x of [-19.52,-16.78,-13.97]){
        box(ash,x,2.63,z,.175,3.49,.283)
        box(ink,x,2.412,z+s*.131,2.218,2.543,.093,basic)
        box(0x504242,x,2.329,z+s*.203,2.049,2.168,.088,metal)
        box(brown,x,2.329,z+s*.279,.08,2.166,.096)
        box(oak,x,4.224,32.93,.189,.283,4.061)
        if(s>0){
          edge(ink,x,3.663,z+.221,1.058,.714,.34)
          sign('茶々',x,3.663,z+.41,.984,.627,0,'#e9d0bd','#55322e')
        }
      }
      kerb(-16.775,z+s*.25,6.75,.506,s)
    }
    sign('カラオケ ♫',-16.39,3.607,34.597,4.76,.715,pi,'#cc3c84','#ffffdc')
    for(const x of [-19.44,-16.79,-14.15])box(0xffe8b9,x,4.076,32.933,.723,.062,.383,lit)
    panel(-24,-23.51,25,34.95,ground,8.36,0xead2b0)
    frontage(-23.51,29.94,half,9.95,8.36,brown)
    vending(-20.934,34.36,pi,0xbd2b36)
    vending(-22.38,34.36,pi,0x284468)
    for(const r of [.886,.995,1.054])curve(0x675f63,Array.from({length:25},(_,i)=>[-21.68+r*Math.cos(i*pi/12),.877,31.925+r*Math.sin(i*pi/12)]),.026,metal,24)
    flight(-20.15,-13.4,26.6,3.2,ground,loft,22)
    kerb(-12.122,32.33,2.555,13.74,1)
    // Hardware is attached to the shop wall above the upper walk.
    for(const z of [29.32,32.8,37.37]){
      beam(0x72635d,[-13.242,5.23,z],[-13.242,8.391,z],.071,metal)
      curve(ink,[[-13.24,8.178,z],[-12.83,7.61,z+2.33],[-13.22,8.14,z+4.44]],.021,metal)
    }
  }

  function east(){
    // The alley continues north to the right of the gate, behind a
    // narrow row of houses. Three flights share its raised landing.
    const lots=[
      [16,24,20,27.84,9.06],[11.6,16,20,27.84,10.82],
      [11.6,17.1,31.13,north,10.67],[11.6,17.1,south,47.9,9.072],
      [11.6,17.1,51.2,56.4,8.135],[17.1,24,51.2,56.4,9.28],
      [11.14,24,56.4,59.98,8.028],[10.42,24,59.98,63.43,9.421],
      [21.45,24,27.84,39.91,8.74],[21.45,24,39.91,51.2,10.389]
    ]
    for(const [i,[a,b,c,d,h]] of lots.entries()){
      const sides= i===0||i===5?[i===0?0:pi]:i===1?[-half,0]:i===2?[-half,0,half,pi]:i===3?[-half,half]:[-half]
      house((a+b)/2,(c+d)/2,b-a,d-c,h,i%2?cream:0xe3c09d,i%2?brown:ash,sides,undefined,false)
      if(a===11.6||a===11.14)kerb(a-.391,(c+d)/2,.782,d-c,-1)
    }
    panel(17.1,21.45,27.84,51.2,ground,landing,grey,plaster,true)
    panel(14.46,17.1,27.84,31.13,ground,landing,grey,plaster,true)
    flight(11.6,14.46,29.485,3.29,ground,landing,8)
    flight(17.1,11.6,37.825,3.65,landing,loft,17)
    flight(11.6,17.1,49.55,3.3,ground,landing,10)
    for(let j=0;j<18;j++)box(0xc1b4ae,19.283,landing-.014,28.494+j*1.297,4.323,.041,1.283,plaster)
    sign('レコード',11.233,3.789,41.716,3.699,.836,-half,'#853977','#ffdffd')
    sign('たばこ',17.435,5.089,43.041,1.322,.717,half,'#af3030','#fff1de')
    mirror(11.04,31.291,-2.27)
    mirror(20.515,50.72,-2.84)
    scooter(17.843,45.93,landing,0x99ac32)
    for(const s of [-1,1]){
      const z=39.49+s*5.05
      beam(0x584f53,[21.07,landing,z],[21.07,8.527,z],.086,metal)
      wall(21.07,z,.177,.177,8.527,landing)
      curve(ink,[[21.07,8.27,z],[19.14,7.404,z-.198],[17.078,8.282,z+.033]],.023,metal)
    }
    for(let i=0;i<3;i++){
      const z=37.8+i*1.36
      curve(ink,[[6.52,8.731,z],[8.68,7.633,z+.66],[11.61,8.248,z+.76]],.025,metal)
    }
    // Small flatbed facing up the service lane. Its tailgate faces spawn.
    const x=9.56,z=55.62
    face(x,z)
    edge(ink,0,1.248,0,2.073,.346,4.101)
    edge(0xe74328,0,1.551,0,2.121,.398,4.093)
    edge(pearl,0,1.983,-1.142,2.15,.672,1.864)
    edge(0x344253,0,2.474,-1.122,1.969,.903,1.603)
    edge(0xfff2d9,0,2.952,-1.131,2.128,.165,1.771)
    edge(grey,0,1.752,.862,2.076,.082,2.264)
    for(const s of [-1,1]){
      for(const a of [-1,1]){
        beam(ink,[s*.803,1.261,a*1.338],[s*1.128,1.261,a*1.338],.394,metal,12)
        beam(0xb1b5bf,[s*1.127,1.261,a*1.338],[s*1.15,1.261,a*1.338],.247,metal,12)
        edge(pearl,s*.991,2.535,-1.122+a*.746,.125,.996,.133)
      }
      edge(pearl,s*.997,1.893,.958,.123,.492,2.219)
      edge(0xea4a1a,s*.821,1.362,2.091,.323,.164,.095)
    }
    edge(pearl,0,1.898,2.027,2.107,.468,.129)
    face(0,0)
    walk(x,z-1.14,2.145,1.865,3.034)
    walk(x,z+.965,2.134,2.236,2.139)
    sign('12 - 38',x,1.361,z+2.077,.535,.212,0,'#e5dfcb','#365048')
    pine(10.705,53.281,5.517)
    signal(10.142,52.33,-1)
  }
  function court(){
    house(-11.79,22.5,3.22,5,8.21,cream,ash,[0,half])
    house(-17.1,18.2,4.011,3.6,6.951,cream,ash,[0,half])
    house(14.61,18.2,3.55,3.6,7.26,cream,oak,[0,-half])
    kerb(-7.376,17.664,14.132,1.971,1)
    kerb(-4.278,26.919,.901,.962,-1)
    kerb(2.62,26.919,7.748,.962,-1)
    kerb(-5.156,39.642,.91,24.47,-1)
    kerb(6.917,42.364,.832,17.73,1)
    kerb(8.755,18.224,8.058,2.071,1)
    van(9.08,22.767,-half)
    vending(10.825,19.517,0,0xd55b89)
    pine(8.38,19.322,5.038)
    pine(-3.973,19.621,4.514)
    for(let i=0;i<8;i++)box(pearl,-9.37+i*.671,.877,25.398,.391,.02,1.603,plaster)
    cones([[6.58,23.93],[10.17,24.45],[-4.968,28.24]])
    for(let i=0;i<3;i++)curve(ink,[[-10.68,7.32-.21*i,55.63],[-7.85,6.337-.21*i,53.44],[-4.7,7.125-.17*i,52.417]],.023,metal)
  }
  face(0,0)
  restaurant()
  shopBay()
  overhead()
  flush('拉面店 · 三处出入口与二楼夹巷')
  west()
  east()
  court()
  flush('城下町 · 回折天桥与两翼后街')
}
