import {naturalStone} from './hanamura-carving.js'
import * as T from 'three'
import {galleryHeight as y,galleryJoin} from './hanamura-layout.js'
import {pineTree} from './hanamura-statue.js'

// +Z is right when facing B. Two parallel stone flights come up from the
// garden. The arched span and the cross-passage through the footings lead
// to the same lower strip of lawn, well below the fish court.
export function gardenGallery(t,solid,{rnd,pendant,stones}){
  const {face,box,slab,post,beam,curve,add,roof,band,masonry,plaster,timber,basic,metal,rail}=t
  const oak=0x633628,pine=0x8c5134,brown=0x4f322d,cedar=0xb7714c,red=0xad3b2d,
    ivory=0xf9e0c6,grey=0x9a8981,bronze=0xc59455
  const pi=Math.PI,half=pi/2,low=.86,front=12.41,rear=17.45,mid=(front+rear)/2
  const left=29.5,right=34.6,door=43.15,end=46.93,cap=y+3.46,join=galleryJoin
  const wall=(x,z,w,d,h,b=0)=>solid(x,z,w,d,h,b,false)
  const stone=[0xc5b6ac,0xbaa69b,0xd9cac1,0xccc2bd]
  function flight(x,width){
    const n=21,step=(y-low)/n,run=5.488/n,base=front-run*n
    face(0,0)
    for(let i=0;i<n;i++){
      const h=y-i*step,z=front-(i+.5)*run
      solid(x,z,width,run,h,0,true)
      slab(x,h/2-.063,z,width,h-.13,run,grey)
      for(let k=-1;k<=1;k++)box(stone[(i+k+1)%4],x+width*k/3,h-.071,z-.009,
        width/3-.009,.142,run+.019,plaster,0,0,true)
      for(const a of [-1,1]){
        const u=x+(width/2+.13)*a
        wall(u,z,.267,run,h+.218)
        slab(u,h/2+.039,z,.269,h+.078,run,0x9d8c88)
      }
    }
    for(const a of [-1,1]){
      const u=x+(width/2+.13)*a
      box(0xb6a59e,u,(y+low)/2+.16,(front+base)/2,.338,.22,Math.hypot(run,step)*n+.14,
        plaster,-Math.atan2(step,run),0,true)
      box(grey,u,low+.094,base,.332,.35,.3,plaster,0,0,true)
    }
  }
  function plinth(a,b){
    const x=(a+b)/2,W=b-a
    face(0,0)
    slab(x,(y-.26)/2,mid,W,y-.26,rear-front,0x897978)
    solid(x,mid,W,rear-front,y,0,true)
    for(const side of [-1,1]){
      face(x,side>0?rear:front,side>0?0:pi)
      masonry(0,.054,W,y-.198)
      box(0xbda894,0,y-.17,.077,W+.02,.232,.348,plaster,0,0,true)
    }
  }

  // The A-end landing is stone. The wall directly ahead forces a left
  // turn onto the little bridge. Its outside edge opens to the lawn.
  plinth(22.46,left)
  face(0,0)
  slab(25.98,y-.153,mid,7.04,.219,rear-front,0x84805b)
  stones(22.46,left,front,rear,y)
  flight(26.62,3.51)
  flight(41.04,3.52)
  for(const [x,z,a,w,H] of [[22.61,11.81,half,10.82,8.54],[25.27,17.49,pi,5.74,9.16]]){
    face(x,z,a)
    slab(0,H/2,0,w,H,.453,ivory)
    for(const h of [1.19,4.58,H-1.17,H-.16])band(0,h,w+.1,a===half?red:0xa58067,.199)
    for(const k of [-1,0,1]){
      const u=(w-.27)*k*.5
      post(u,.217,low,H,a===half?red:0xb78e69,.26)
      if(a===pi)for(let i=-1;i<=1;i++)box(0x543c34,u+i*.59,H-.675,.233,.164,.362,.03)
    }
    wall(x,z,a===half?.62:w,a===half?w:.62,H)
    roof(x,z,a===half?1.27:w/2+.33,a===half?w/2+.27:1.04,H+.116,.812,oak,cedar,false)
  }
  face(0,0)
  slab(28.015,4.78,17.936,1.148,9.56,1.44,0xf3dece)
  wall(28.015,17.936,1.148,1.44,9.56)
  for(const h of [4.31,8.92,9.34])slab(28.015,h,17.936,1.254,.205,1.538,0xab9692)
  roof(28.015,17.936,1.018,1.161,9.623,.682,oak,cedar,false)
  rail(28.976,17.297,1.086,y)
  rail(23.492,front,1.67,y)
  face(0,0)
  // A wood band under the rail follows the curvature on both sides.
  // Make the floor out of the same profile so the arch is walkable.
  const span=right-left,az=mid,w=rear-front,crown=u=>y+.415*4*u*(1-u)
  const n=18
  for(let i=0;i<n;i++){
    const u=(i+.5)/n,h=crown(u),x=left+span*u,dx=span/n
    const slope=Math.atan2(crown((i+1)/n)-crown(i/n),dx)
    box(i%3?0xc98b5b:0xb8794e,x,h-.056,az,dx/Math.cos(slope)-.006,.115,w,timber,0,slope)
    box(oak,x,h-.223,az,dx+.009,.237,w-.071,timber,0,slope)
    solid(x,az,dx,w,h,h-.343,true)
    for(const z of [front+.073,rear-.073]){
      box(0x9a493b,x,h-.271,z,dx+.02,.48,.182,timber,0,slope)
      wall(x,z,dx,.167,h+.953,h-.316)
    }
  }
  for(const z of [front+.104,rear-.104]){
    const line=h=>Array.from({length:13},(_,i)=>[left+span*i/12,crown(i/12)+h,z])
    for(const h of [-.43,.13,.494,.877])curve(h<0?oak:brown,line(h),h===.877?.081:.063,timber,28)
    for(let i=0;i<=6;i++){
      const u=i/6,x=left+u*span,h=crown(u)
      box(brown,x,h+.47,z,.116,.97,.123)
      if(i%3)continue
      beam(0xb5865a,[x,h-.12,z],[x,h+1.07,z],.151,timber,12)
      for(const off of [.927,1.045,1.123])beam(brown,[x,h+off,z],[x,h+off+.062,z],.159,metal,12)
      add(new T.SphereGeometry(.122,20,14).translate(x,h+1.235,z),bronze,metal)
    }
  }

  // A single long roof, low parapets and open windows. The near parapet
  // breaks only at the garden stair. The far one ends in a full wall
  // over the mitre into the rotated wing, closing the old exterior gap.
  plinth(right,door)
  plinth(end,join)
  face(0,0)
  const reach=join-right,centre=right+reach/2
  solid(centre,mid,reach,rear-front,y,y-.294,true)
  box(brown,centre,y-.188,mid,reach,.215,rear-front)
  for(let i=0;i<60;i++)box(i%3?0x9e5937:0xaa6844,right+(i+.5)*reach/60,y-.043,mid,
    reach/60-.006,.094,w-.005,timber,0,0,false,i<20?.96:.84,.62)
  for(const s of [-1,1]){
    const z=s===1?rear:front
    const bays=s===1?[right,37.7,41.22,44.53,46.95,join]:[right,36.95,39.16,42.92,45.15,join-2.84]
    for(const [i,x] of bays.entries()){
      face(0,0)
      post(x,z,y,cap,pine,.226)
      wall(x,z,.234,.234,cap,y)
      box(oak,x,cap-.237,z,.95,.198,.319)
      if(i===bays.length-1)break
      const W=bays[i+1]-x,u=x+W/2,closed=s>0&&x>=46.95
      if(x!==39.16){
        const height=closed?cap-y:1.04
        box(ivory,u,y+height/2,z,W,height,.189,plaster,0,0,false,.79,1)
        wall(u,z,W,.195,y+height,y)
        for(const h of [.102,1.041])box(h<1?oak:pine,u,y+h,z,W,.13,.24)
      }
      box(oak,u,cap-.121,z,W+.043,.274,.322)
      box(cedar,u,cap-.252,z,W+.043,.048,.35)
      box(pine,u,cap-.423,z,W+.039,.157,.206)
      if(x!==39.16)wall(u,z,W,.24,cap,cap-.484)
    }
  }
  face(0,0)
  for(const x of [right,37.72,41.15,44.54,46.97,join-.18]){
    box(oak,x,cap-.117,mid,.221,.232,w+.91)
    for(const side of [-1,1]){
      const z=mid+side*(w/2-.018)
      beam(pine,[x,cap-.88,z],[x,cap-.196,z-side*.716],.091)
      box(bronze,x-.121,cap-.176,z,.037,.143,.168,metal)
    }
  }
  for(let i=0;i<57;i++)box(pine,right+(i+.5)*reach/57,cap+.014,mid,.103,.155,w+1.424)
  box(0x75462e,centre,cap+.159,mid,reach+.08,.16,w+.89)
  solid(centre,mid,reach+.08,w+.89,cap+.29,cap-.165,true)
  roof(centre-.115,mid,reach/2+.997,w/2+1.073,cap+.325,1.79,oak,cedar,true)
  for(const x of [35.75,39.84,44.11,48.42])pendant(x,cap-.752,mid)
  // Pitched gable and exposed timbers above the open end.
  face(right-.257,mid,-half)
  for(const k of [-1,1]){
    beam(cedar,[k*3.07,cap+.34,.19],[0,cap+1.834,.19],.148,timber,6)
    beam(oak,[k*3.07,cap+.49,.19],[0,cap+1.984,.19],.118,timber,6)
    for(let i=0;i<17;i++){
      const h=(17-i)*.079
      box(pine,k*(i+.5)*.167,cap+.247+h*.5,.085,.17,h,.119)
    }
  }
  box(oak,0,cap+.235,.137,6.01,.228,.257)
  box(cedar,0,cap+.927,.23,.177,1.49,.179)
  // Two low tunnels. Only the second has a lintel and a flat ceiling.
  for(const x of [left,right,door,end]){
    face(x,mid,x===left||x===door?half:-half)
    masonry(0,.039,w,y-.31)
    band(0,y-.352,w+.19,oak,.023)
    for(const v of [front,rear]){
      face(0,0)
      post(x,v,low,y-.21,brown,.253)
      wall(x,v,.31,.31,y-.21)
    }
  }
  face(0,0)
  for(const z of [front,mid,rear]){
    box(brown,(door+end)/2,y-.452,z,end-door+.22,.329,.296)
    wall((door+end)/2,z,end-door,.296,y-.263,y-.622)
    for(const a of [-1,1])beam(pine,[(door+end)/2+a*1.856,y-1.232,z],[(door+end)/2+a*1.282,y-.484,z],.12)
  }
  for(let i=0;i<13;i++)box(oak,(door+end)/2,y-.332,front+.231+i*.381,end-door,.095,.129)
  stones(door,end,front,rear)
  for(const [x,z] of [[36.17,16.991],[37.49,16.991],[46.27,12.797]]){
    box(cedar,x,y+.376,z,1.306,.122,.509,timber,0,0,true)
    for(const k of [-.44,.44])box(oak,x+k,y+.155,z,.106,.31,.366)
    wall(x,z,1.31,.498,y+.439,y)
  }
  t.batch('边庭 · 石阶、拱桥和窗廊')

  // The outer lawn follows the diagonal base of the fish court. Keep
  // the moss below the top paving, without a ramp onto the plinth.
  face(0,0)
  const border=24.35,zm=(border+rear)/2
  slab(42.75,-5.17,zm,26.5,12.06,border-rear,0x84924c)
  solid(42.75,zm,26.5,border-rear,low,0,true)
  for(const [x,z,w,d,h] of [[29.48,zm,.53,border-rear,7.95],[42.86,border,27.28,.49,3.87],
    [56.046,23.74,.72,1.31,4.42],[join+.413,17.77,1.009,1.06,y]]){
    slab(x,h/2,z,w,h,d,ivory)
    wall(x,z,w,d,h)
    slab(x,1.014,z,w+.1,.365,d+.073,grey)
    box(oak,x,h-.082,z,w+.15,.172,d+.133)
    if(x!==join+.413)roof(x,z,w*.5+.345,d*.5+.366,h+.091,.464,oak,cedar,false)
    face(0,0)
  }
  for(const [x,z,H] of [[29.61,23.57,7.61],[43.15,24.17,5.14],[53.54,24.13,6.12]]){
    face(0,0)
    slab(x,H/2,z,1.166,H,1.055,0xf6e4d0)
    for(const h of [1.17,H-.31])slab(x,h,z,1.264,.227,1.162,grey)
    wall(x,z,1.17,1.07,H)
    for(let i=0;i<2;i++)roof(x,z,1.027-.33*i,.961-.3*i,H+i*.535,.576,oak,cedar,false)
  }
  face(0,0)
  for(const [x,z,R] of [[37.43,21.66,.54],[41,22.17,-.54],[47.7,21.63,.437],[50.1,22.34,1.784]]){
    pineTree(t,rnd,x,z,low-.07,R)
    wall(x,z,.417,.412,4.31)
  }
  for(const [x,z,r] of [[38.46,21.3,1.05],[39.41,21.72,1.62],[40.66,21.39,.59],[47.06,21.747,1.12],
    [47.59,20.66,.46],[49.49,21.14,.63],[51.97,22.25,.462],[35.03,18.06,.406]]){
    add(naturalStone(r).rotateY(x).scale(1,1.181,.951)
      .translate(x,low+r*.26,z),r>1?0x827884:0x857679,basic,1.34,.49)
    solid(x,z,r*1.51,r*1.526,low+1.411*r,0,true)
  }
  // Low stands for spare roof tiles against the outer wall.
  for(const x of [33.34,35.73,44.82,47.46,49.69]){
    const z=23.442
    for(const a of [-.736,.736]){
      for(const side of [-1,1])beam(brown,[x+a,low,z+side*.419],[x+a,low+1.16,z-side*.334],.059)
      box(pine,x+a,low+.413,z,.132,.134,.853)
    }
    for(let j=0;j<4;j++){
      const a=x-.703+.348*j
      beam(0x535265,[a,low+.697,z],[a+.336,low+.697,z],.302,basic,12)
      beam(0x393849,[a,low+.697,z],[a+.049,low+.697,z],.316,basic,12)
    }
    wall(x,z,1.59,.827,low+1.131)
  }
  for(let j=0;j<2;j++){
    const p=[]
    for(let i=0;i<1760;i++){
      const x=29.56+rnd()*24.51,z=17.47+rnd()*6.78,a=rnd()*pi,r=.028+.044*rnd()
      const h=low+.009+rnd()*.009,dx=r*Math.cos(a),dz=r*Math.sin(a)
      p.push(x-dx,h,z-dz,x+dz*.68,h+.003,z-dx*.68,x+dx,h,z+dz)
    }
    const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.computeVertexNormals()
    add(g,j?0xffb5c2:0xdc7e9b,basic)
  }
  t.batch('边庭 · 石基外的松林')
}
