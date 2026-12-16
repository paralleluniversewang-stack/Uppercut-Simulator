import {naturalStone} from './hanamura-carving.js'
import * as T from 'three'
import {gardenGallery} from './hanamura-gallery.js'
import {galleryFloor,innerLanding,gravel,shiftPart,galleryJoin,gardenEdge,windowBay,lane} from './hanamura-layout.js'
import {windowHouse} from './hanamura-window.js'
import {statueCourt} from './hanamura-statue.js'

// World +X points towards the keep. The low road meets the trench at
// +.86, the bridge at +3.66 and the upper beam at +7.26.
const pi=Math.PI,half=pi/2,low=.86,deck=3.66,high=7.26
const pine=0x744330,teak=0xa56b3e,umber=0x4a2926,red=0xbc422e,
      cream=0xf9dfc0,gold=0xffc876,slate=0x43485f,stone=0xa39895
export const pavilion={x:33.74,z:3.29,r:2.69}
const trees=[[27.121,-1.179,.77,.11],[29.21,10.161,1.075,2.45],
    [37.387,-3.355,.74,1.13],[36.776,8.851,.948,2.7],[29.83,6.49,1.34,.15],[39.188,-4.256,.841,1.8],[43.13,10.44,.776,1.3],[41.796,-3.891,.866,2.42],[46.891,10.344,.974,.08],[29.53,-1.722,.642,.24]]
export const gardenTrees=trees.map(t=>[...t,true])

export function approach(t,solid,solids){
  const {face,box,slab,post,grille,band,glow,beam,curve,roof,rail,stairs,
    masonry,add,plaster,timber,basic,metal,sign,batch}=t
  let s=3273
  const rnd=()=>(s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296
  const lamp=new T.MeshBasicMaterial({vertexColors:true})
  const wall=(x,z,w,d,y,base=0)=>solid(x,z,w,d,y,base,false)
  function level(l,r,a,b,y=low,c=0xc3aea0,base=0){
    const x=(l+r)/2,z=(a+b)/2
    face(0,0)
    slab(x,(base+y)/2,z,r-l,y-base,b-a,c)
    solid(x,z,r-l,b-a,y,base,true)
  }
  function stones(x1,x2,z1,z2,y=low){
    face(0,0)
    const nx=Math.ceil((x2-x1)/1.05),nz=Math.ceil((z2-z1)/.91)
    const dx=(x2-x1)/nx,dz=(z2-z1)/nz
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const x=x1+dx*(i+.5),z=z1+dz*(j+.5)
      const shade=x1>=44&&z1>=12.4?.54:1
      box([0xd6c7b6,0xc9baa8,0xcebeae,0xe3ccb7][Math.floor(rnd()*4)],x,y-.02+rnd()*.009,z,dx-.018,.056,dz-.018,plaster,0,0,false,shade,shade*.82)
    }
  }
  // Each opening is a real break between panels, including at the tea room.
  function panel(x,z,theta,w,y,top,wood=pine,window=true){
    const side=Math.abs(Math.sin(theta))>.5
    face(x,z,theta)
    wall(x,z,side?.25:w,side?w:.25,top)
    const n=Math.ceil(w/3.18)
    if(y>low+.2)masonry(0,.15,w,y)
    else slab(0,y/2,0,w,y,.29,stone)
    box(cream,0,(y+top)/2,0,w,top-y,.22,plaster,0,0,false,.51,1)
    for(let j=0;j<=n;j++){
      const u=w*(j/n-.5)
      box(wood,u,(top+y)/2,0,.16,top-y,.33)
      if(window&&j<n&&w/n>1.32)grille(u+w/n/2,top-1.41,w/n-.56,1.42,wood)
    }
    for(const v of [y+.15,top-.18])band(0,v,w+.16,wood,0)
    if(window)box(wood,0,top-2.26,0,w+.09,.158,.35)
    for(let i=.13;i<w;i+=.29)box(wood,i-w/2,top+.02,.16,.11,.14,.89,timber,.13)
  }
  function frame(x,z,theta,width,base,height,wood=pine){
    face(x,z,theta)
    const side=Math.abs(Math.sin(theta))>.5
    wall(x,z,side?.5:width,side?width:.5,height+.32,height-.45)
    for(const i of [-1,1]){
      const u=i*width/2
      post(u,0,base,height,wood,.32)
      wall(x+Math.cos(theta)*u,z-Math.sin(theta)*u,.34,.34,height)
      for(const k of [-1,1])curve(wood,[[u,height-.97,.14],[u+k*.27,height-.75,.14],
        [u+k*.29,height-.56,.14],[u+k*.71,height-.4,.14]],.089,timber,6)
      box(gold,u,height-.37,.217,.127,.116,.018,metal)
    }
    band(0,height-.34,width+.82,wood,0)
    box(wood,0,height-.08,0,width+1.6,.18,.56)
  }
  function pendant(x,y,z){
    face(0,0)
    beam(umber,[x,y+.32,z],[x,y+1,z],.022)
    add(new T.SphereGeometry(.247,32,22).scale(1,1.58,1).translate(x,y,z),0xffce7a,lamp)
    for(const i of [-1,1]){
      beam(umber,[x,y+i*.315,z],[x,y+i*.405,z],.152)
      for(let j=1;j<=4;j++)add(new T.TorusGeometry(.247*Math.sqrt(1-(j*.174)**2),.0058,5,32)
        .rotateX(half).translate(x,y+i*j*.068,z),0xcd703a,basic)
    }
    glow(x-.22,y,z,1.9,0xff9e44,.45)
  }
  level(14.38,22.52,2,8.4,low,0x918765)
  stones(14.38,22.5,3.11,6.23)
  // Back wall of the gatehouse with a short tile-capped return.
  panel(17.68,8.47,pi,9.34,1.19,5.26,teak)
  panel(22.29,12.48,half,8.1,1.54,5.26,teak)
  panel(17.67,16.47,0,9.28,1.24,5.26,teak)
  level(13,22.26,16.47,20,low,0x8c8461)
  panel(17.69,19.91,0,9.22,low,4.85,teak,false)
  panel(22.16,18.25,half,3.52,low,4.85,teak,false)
  roof(17.65,18.49,5,2.28,5.01,1.07,pine,teak,false)
  wall(17.68,18.22,9.13,3.44,5.08)
  face(0,0)
  slab(17.62,4.59,18.27,9.08,.68,3.51,0xb38a5c)
  face(0,0)
  slab(17.69,2.6,12.45,9.1,5.2,7.88,0xdcb795)
  wall(17.69,12.45,9.1,7.88,6.69)
  roof(17.72,12.45,5.02,4.52,5.38,1.44,pine,teak,false)
  // Forward spawn. Deep wood soffits, a garden-facing shoji screen,
  // tatami mat borders, hanging paper lanterns and a small tea alcove.
  level(15,22.55,-10.26,2,low,0x856d49)
  panel(18.77,-10.08,0,7.55,low,4.73,teak,false)
  panel(20.58,1.99,0,3.91,low,4.73,teak)
  panel(15.28,1.99,0,.56,low,4.73,teak,false)
  face(0,0)
  for(let i=0;i<4;i++)for(let j=0;j<12;j++){
    const x=16.13+i*1.78,z=-9.43+j*.98
    slab(x,low-.021,z,1.771,.053,.971,j%2?0xc8af7c:0xd4bf8b)
    box(0x475142,x,low+.007,z-.46,1.767,.008,.051)
  }
  for(const z of [-8.5,-6.82,-5.14,-3.46,-1.78,-.1]){
    box(0xffd397,15.27,2.31,z,.095,2.6,1.64,lamp)
    for(let i=-3;i<=3;i++)box(teak,15.35,2.31,z+.233*i,.062,2.65,.034)
    for(let i=-4;i<=4;i++)box(teak,15.38,2.31+i*.317,z,.069,.036,1.67)
    box(pine,15.34,2.65,z-.82,.14,3.69,.14)
    box(pine,18.8,4.108,z,7.37,.19,.16)
  }
  face(0,-9.92)
  for(let j=0;j<3;j++){
    const x=16.63+j*2.14
    grille(x,2.28,1.86,2.45,teak)
  }
  frame(17.1,2,0,3.08,low,4.45,teak)
  // Warm shoji inset, turned toward the inside of the tea room.
  face(22.29,-1.61,-half)
  box(0xffdc9d,0,2.68,0,2.91,2.12,.034,lamp)
  for(let i=-6;i<=6;i++)box(teak,i*.24,2.68,.048,i%3?.023:.058,2.16,.055)
  for(let i=-4;i<=4;i++)box(teak,0,2.68+i*.263,.053,2.96,.037,.069)
  for(const y of [1.56,3.81])box(pine,0,y,.051,3.18,.11,.158)
  face(22.283,-4.489,-half)
  for(const k of [-1,1])box(pine,k*.852,2.338,0,.067,2.826,.109)
  for(let j=0;j<4;j++)box(teak,1.205*(j%2-.5),1.46+j*.671,.086,.59,.053,.342)
  for(let j=0;j<4;j++){
    const u=1.205*(j%2-.5),y=1.46+j*.671,color=[0x537166,0xccc1ac,0x334a69,0x69523b][j]
    add(new T.SphereGeometry(.171,15,9).scale(.94,1.22,.94).translate(u,y+.237,.117),color,basic)
    beam(gold,[u,y+.394,.117],[u,y+.418,.117],.111,metal)
  }
  for(const z of [-7.22,-2.47,.83])pendant(z< -7?16.94:18.87,3.6,z)
  face(0,0)
  // Keep the table beside the stair. Its end clears the first riser.
  const table=17.04,tz=-9.511
  box(0x633424,table,1.09,tz,2.866,.45,.786,timber,0,0,true)
  wall(table,tz,2.866,.786,1.31)
  for(const offset of [-.955,-.582,.582,.955]){
    const x=table+offset
    add(new T.CylinderGeometry(.094,.058,.135,14).translate(x,1.38,tz),0xebe2d6,basic)
    beam(0x503523,[x,1.442,tz],[x,1.45,tz],.084,basic)
  }
  add(new T.SphereGeometry(.255,16,10).translate(table,1.53,tz),0x38574f,metal)
  curve(0x38574f,[[table-.2,1.53,tz],[table-.34,1.54,tz],[table-.41,1.72,tz]],.05,metal)
  curve(umber,[[table-.2,1.66,tz],[table,1.98,tz],[table+.2,1.66,tz]],.027)
  sign('一期一会',table,2.96,-9.74,.83,2.19,0,'#eee0b7','#483331',true)
  windowHouse(t,solid,pendant)
  batch('前移出生点 · 茶室')

  // Break the courtyard into a moss bed, a central shrine and two
  // stone-paved branches. Irregular paving, tufts, petals and rock clusters
  // are generated once and grouped with the static meshes.
  level(22.52,34.9,windowBay.south,17.5,low,0x969459)
  level(22.52,lane.east,lane.rear,windowBay.south,low,0x82785c)
  level(34.9,gardenEdge,-4.8,17.5,low,0x8a874c)
  level(gardenEdge,galleryJoin,6.8,17.5,low,0x8a874c)
  stones(22.5,29.5,2.09,4.55)
  stones(26.14,29.5,-1.78,2.09)
  stones(26.14,29.5,4.55,8.87)
  stones(29.5,36.8,-1.78,.24)
  stones(29.5,36.8,6.55,8.87)
  stones(36.8,40,-1.78,8.87)
  stones(40,galleryJoin-2.134,3.19,8.87)
  stones(43.135,galleryJoin-1.78,8.87,11.25)
  stones(24.96,28.23,8.87,12.35)
  stones(43.135,galleryJoin-1.78,11.25,12.41)
  stones(22.55,26.36,lane.front+lane.run,2.09)
  stones(31.544,34.387,windowBay.south,-1.78)
  // A shallow sill at the red gate steps down into the lower garden.
  stairs(21.63,4.15,-half,4.88,low,1.4,3)
  level(21.63,22.92,1.71,6.59,1.4,pine)
  face(0,0)
  for(let j=0;j<5;j++)box(teak,21.76+j*.257,1.374,4.15,.245,.088,4.88)
  stairs(22.92,4.15,half,4.88,low,1.4,3)
  frame(22.97,4.15,-half,5.08,low,5.06,red)
  roof(22.97,4.15,1.46,3.99,5.18,1,red,0xe97440,false)
  for(const z of [2.18,6.12])pendant(23.22,4.13,z)

  // The cliff drops under the back of the house. Leave a gap only at
  // the ledge by the A-side gate, not between the roof and the stair.
  face(0,0)
  slab(28.61,-31.11,3.62,12.58,63.78,27.76,0x6a6269)
  slab((34.9+gardenEdge)/2,-31.11,6.35,gardenEdge-34.9,63.78,22.3,0x6a6269)
  face(26.38,-12.49,half)
  masonry(0,.062,4.46,7.97,-7.59,2.14)
  box(0xa69789,0,.477,.068,4.46,.228,.234,plaster)
  face(0,0)
  for(const [x,z,r] of [[36.394,-4.656,1.156],[35.843,-4.126,.727],[36.955,-3.746,.599],[37.407,-3.72,.393]]){
    add(naturalStone(r).scale(1.11,1.18,.859).rotateY(z).translate(x,low+r*.379,z),
      r>1?0x907c77:0xa59088,basic,1.23,.53)
    solid(x,z,r*1.636,r*1.43,low+r*1.448,0,true)
  }
  const inRoom=(x,z,pad=0)=>x>windowBay.west-pad&&x<windowBay.east+pad&&z<windowBay.south+pad
  for(const [x,z,k] of trees){
    wall(x,z,.44*k,.44*k,3.45*k)
    for(let i=0;i<7;i++){
      const r=i===0?.79:.13+rnd()*.4
      const u=x+(rnd()-.5)*1.52,v=z+(rnd()-.5)*1.03
      if(inRoom(u,v,r*1.35))continue
      add(naturalStone(r).scale(1.12,1,1.29).rotateY(i).translate(u,.77,v),
          i%3?0x8c7978:0xa79284,basic,1,.36)
    }
    for(let i=0;i<90;i++){
      const u=x+(rnd()-.5)*3.25,v=z+(rnd()-.5)*1.87,h=.12+rnd()*.295
      if(inRoom(u,v,.24))continue
      // A tuft of tapering blades instead of a solid green spike.
      const a=rnd()*2*pi,pos=[],uv=[],idx=[]
      for(let j=0;j<4;j++){
        const angle=a+j*2.4,c=Math.cos(angle),s=Math.sin(angle)
        const r=h*(.64+.21*Math.sin(i*4.6+j)),w=.006+h*.024
        for(let k=0;k<3;k++)for(const t of [-1,1]){
          const q=k*.5,reach=.024+r*.94*q**1.34,side=w*t*(1-.985*q*q)
          pos.push(u+c*reach+s*side,low-.011+r*(1.8*q-.86*q*q),v+s*reach-c*side)
          uv.push(t*.5+.5,q)
        }
        for(let k=0;k<2;k++){
          const n=j*6+k*2
          idx.push(n,n+1,n+2,n+2,n+1,n+3)
        }
      }
      const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
      add(g,i%2?0x829143:0x697b32,basic,1.48,.24)
    }
  }
  // A dark stone and a low lantern mark the fork by the stairs. Keep
  // both walks clear of the tree's roots and its collision volume.
  for(const [x,z,r] of [[29.93,6.83,.74],[29.44,6.75,.48],[30.31,6.66,.5],[29.35,6.43,.28]]){
    add(naturalStone(r).scale(.94,1.18,.82).rotateY(r*4).translate(x,low+r*.29,z),
      r>.6?0x625563:0x716772,basic,1.18,.34)
    solid(x,z,r*1.46,r*1.09,low+r*1.36,0,true)
  }
  for(let j=0;j<2;j++){
    const p=[]
    for(let i=0;i<4120;i++){
      const [x,z]=trees[i<2700?i%trees.length:4],a=2*pi*rnd(),r=.32+4*rnd()**1.5
      const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
      if(inRoom(u,v,.06)||u<22.6||u>34.89&&v<-4.74||v>12.25&&u>28.23||v>17.24)continue
      const y=.885+rnd()*.008,b=rnd()*pi*2,dx=.045*Math.cos(b),dz=.045*Math.sin(b)
      p.push(u-dx,y,v-dz,u+dz*.66,y+.004,v-dx*.66,u+dx,y,v+dz,u+dx,y,v+dz,u-dz*.66,y,v+dx*.66,u-dx,y,v-dz)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
    add(g,j?0xffbccc:0xf397b2,basic)
  }
  // Each entrance cuts just the corner shared by two neighbouring
  // faces, leaving a plaster return on both sides (garden clip 1:23).
  const {x:X,z:Z,r:R}=pavilion,bay=2*R/Math.sqrt(3)
  const jamb=1.223,head=3.289,cornerCut=jamb/Math.cos(pi/6)
  for(let i=0;i<3;i++){
    // The hexagon has a vertex (the doorway) on the Z axis.
    const a=pi/6+i*pi/3
    solid(X,Z,bay,2*R,1,low,true,a)
    solid(X,Z,4.08,7.06,4.27,3.98,true,a)
    solid(X,Z,2.77,4.8,5.02,4.23,true,a)
    solid(X,Z,1.69,2.93,5.82,4.95,true,a)
  }
  face(X,Z)
  const hex=(apothem,h,y,col,mat)=>add(new T.CylinderGeometry(
    apothem*2/Math.sqrt(3),apothem*2/Math.sqrt(3),h,6).translate(0,y,0),col,mat)
  hex(R+.088,.138,.929,stone,plaster)
  hex(R,.054,.978,0x968b87,plaster)
  hex(1.053,.092,4.642,0x85766e,plaster)
  // Keep thin inset joints inside the six edges of the paving.
  const seam=0x635e62
  for(let j=-2;j<=2;j++){
    const z=j*1.09,w=2*Math.min(R,(bay-Math.abs(z))*Math.sqrt(3))
    box(seam,0,1.006,z,w,.004,.013,plaster)
    const x=j*1.13
    box(seam,x,1.006,0,.013,.004,2*(bay-Math.abs(x)/Math.sqrt(3)),plaster)
  }
  for(let i=0;i<6;i++){
    const a=-half+i*pi/3,s=Math.sin(a),c=Math.cos(a)
    const u=X+s*R,v=Z+c*R
    face(u,v,a)
    const barrier=(offset,w,b=low,top=4.02,d=.236)=>
      solid(u+c*offset,v-s*offset,w,d,top,b,false,a)
    // A shallow coffer, meeting at a smaller hexagon over the centre.
    const f=1.05/R
    const slope=new T.BufferGeometry()
    const A=[-bay/2,3.924,0],B=[bay/2,3.924,0]
    const C=[bay*f/2,4.63,1.05-R],D=[-bay*f/2,4.63,1.05-R]
    slope.setAttribute('position',new T.Float32BufferAttribute([...A,...B,...C,...A,...C,...D],3))
    add(slope,0x907f78,basic)
    beam(pine,A,D,.078,timber,8)
    box(pine,0,4.568,1.05-R,bay*f+.066,.13,.127)
    box(0xd8b18e,0,(4.028+head)/2,0,bay+.078,4.028-head,.216,plaster)
    box(teak,0,head+.071,.036,bay+.112,.148,.346)
    box(umber,0,3.909,-.106,bay+.106,.145,.154)
    if(i===0||i===3){
      // Slatted double shutters transmit daylight. The entire bay
      // remains closed to the player, including the middle seam.
      barrier(0,bay)
      for(const k of [-1,1]){
        const x=k*bay/4
        box(pine,k*(bay/2-.048),2.514,0,.146,3.008,.289)
        for(const p of [k*.064,k*(bay/2-.207)])
          box(teak,p,2.153,0,.101,2.316,.191)
        for(const y of [1.13,2.314,3.182])
          box(teak,x,y,0,bay/2,.121,.172)
        for(let j=1;j<=6;j++)box(pine,k*(.06+j*(bay/2-.263)/7),2.159,0,.097,2.28,.102)
        for(const y of [1.167,2.315,3.157]){
          box(umber,k*(bay/2-.373),y,.096,.347,.093,.048,metal)
          beam(gold,[k*(bay/2-.436),y,.12],[k*(bay/2-.436),y,.148],.027,metal)
        }
      }
    }else{
      const sign=i===1||i===4?1:-1, W=bay-cornerCut
      const x=-sign*cornerCut/2,door=sign*W/2,postX=sign*(W-bay/2)
      barrier(x,W)
      barrier(door,cornerCut+.018,head,4.03,.319)
      barrier(postX,.202,low,head,.35)
      box(cream,x,2.158,0,W+.02,2.316,.239,plaster,0,0,false,.73,.91)
      masonry(x,.109,W-.079,1.054,.999,.844)
      face(u,v,a+pi)
      box(0xb69a88,-x,2.168,.121,W-.046,2.291,.018,plaster)
      masonry(-x,.074,W-.126,.852,1.015,.843)
      face(u,v,a)
      box(teak,x,1.078,.084,W+.039,.158,.297)
      box(teak,postX,2.162,0,.202,2.36,.35,timber,0,0,true)
      box(pine,door,1.011,0,cornerCut+.039,.052,.341)
      box(pine,door,head+.034,0,cornerCut+.304,.084,.389)
    }
    band(0,3.837,bay+.04,teak,0)
    // Each roof sector rises on the corners and flares at the eave.
    const point=(f,t,h=0)=>{
      const r=3.51-3.51*t
      return [f*r/Math.sqrt(3),4.2+1.97*t**1.76+.31*f**4*(1-t)**3+h,r-R]
    }
    for(const [height,r,col] of [[-.25,.12,pine],[-.11,.054,gold],[0,.104,slate]]){
      curve(col,Array.from({length:11},(_,j)=>point(j/5-1,0,height)),r,basic,13)
    }
    const p=[]
    for(let j=0;j<12;j++){
      const f=j/6-1
      box(teak,f*1.79+.153,3.946,.46,.119,.16,1.13,timber,-.057)
      for(let k=0;k<9;k++){
        const lo=k/9,hi=(k+1)/9,F=f+1/6
        p.push(...point(f,lo),...point(F,lo),...point(f,hi),...point(f,hi),...point(F,lo),...point(F,hi))
      }
      const path=Array.from({length:9},(_,k)=>point(f,k/8,.036))
      curve(j?0x555976:0x383b53,path,j?.048:.116,basic,10)
      if(!j)beam(slate,point(f,0),[-2.13,4.73,1.22],.117,basic)
    }
    for(let j=1;j<8;j++)curve(0x333549,[-1,-.5,0,.5,1].map(f=>point(f,j/9,.01)),.019,basic,8)
    const surface=new T.BufferGeometry()
    surface.setAttribute('position',new T.Float32BufferAttribute(p,3))
    add(surface,slate,basic)
  }
  face(X,Z)
  beam(umber,[0,5.96,0],[0,6.33,0],.22)
  for(const [y,r] of [[6.24,.35],[6.39,.188],[6.59,.12]])add(new T.SphereGeometry(r,20,14).translate(0,y,0),gold,metal)
  glow(X,1.28,Z,2.483,0x99baff,.167)
  face(X,Z,-half)
  for(const k of [-1,1]){
    const line=[[0,5.42,3.16],[.45*k,5.14,3.23],[1.2*k,4.61,3.4],[1.56*k,4.56,3.52],[1.96*k,4.62,3.59]]
    curve(slate,line,.149,basic,18)
    curve(gold,line.map(([x,y,z])=>[x,y-.145,z]),.043,metal)
    for(let j=0;j<11;j++){
      const h=.99*Math.exp(-j*.211)
      box(teak,k*(j+.5)*.143,4.311+h/2,3.07,.15,h+.21,.298)
    }
    pendant(X-3.04,3.19,Z+k*1.536)
    face(X,Z,-half)
  }
  beam(pine,[0,4.69,3.159],[0,4.69,3.279],.377,timber,32)
  add(new T.TorusGeometry(.309,.033,6,32).translate(0,4.69,3.29),gold,metal)
  for(let i=0;i<5;i++)add(new T.SphereGeometry(.12,20,12).scale(.55,1,.4).translate(0,.126,0)
    .rotateZ(i*2*pi/5).translate(0,4.69,3.3),gold,metal)
  for(const [x,z] of [[26.19,1.71],[28.81,6.19],[38.52,-2.248],[37.47,4.489],[30.86,-1.979]]){
    face(x,z)
    wall(x,z,.41,.41,2.08)
    for(const [y,w,h] of [[.94,.53,.16],[1.26,.214,.49],[1.53,.448,.11],[1.89,.61,.096],[1.97,.42,.078]] )
      box(slate,0,y,0,w,h,w,plaster,0,0,true)
    box(0xffc356,0,1.70,0,.274,.26,.274,lamp)
    for(const k of [-1,1])for(const m of [-1,1])box(umber,.142*k,1.7,.142*m,.045,.277,.045)
    // The cap is carved with a shallow hip and a stacked stone finial.
    add(new T.CylinderGeometry(.155,.427,.096,4).rotateY(pi/4).translate(0,1.989,0),0x525369,plaster)
    const crown=[[.131,2.02],[.132,2.052],[.075,2.071],[.095,2.128],[.083,2.167],[.035,2.207],[0,2.244]]
    add(new T.LatheGeometry(crown.map(([x,y])=>new T.Vector2(x,y)),20),0x5f6072,plaster)
    for(const y of [1.598,1.812])box(umber,0,y,0,.325,.017,.325)
    for(const k of [-1,1]){
      box(umber,0,1.704,k*.145,.013,.213,.017)
      box(umber,k*.145,1.704,0,.017,.213,.013)
    }
    glow(x-.19,1.7,z,.89,0xffac46,.44)
  }
  batch('御庭 · 樱与小祠')

  gardenGallery(t,solid,{rnd,pendant,stones})
}

// Seen from the shrine, the objective door recedes into the front gable.
// Keep the lanterns on the gravel, either side of the stone treads. The
// lower side door remains accessible behind the rock on the right.
function entryGate(t,solid){
  const {face,box,slab,beam,curve,add,glow,metal,plaster,timber,basic}=t
  const c=1.96,halfWidth=2.41,dark=0x41252a,brass=0xd59741,bronze=0x926339
  const paper=new T.MeshBasicMaterial({vertexColors:true})
  face(0,0)
  for(const s of [-1,1]){
    const z=c+2.594*s
    // Two recessed gate leaves. Their feet follow the stair cheeks.
    // On the right the second bay opens into the paired shoji passage.
    const jamb=s<0?53.648:53.228
    for(const x of [51.74,jamb,55.573]){
      const b=x<52?deck-.525:deck
      box(pine,x,(b+7.422)/2,z,.363,7.422-b,.419)
      box(bronze,x,7.211,z,.484,.179,.526,metal)
      solid(x,z,.363,.419,7.422,b,false)
    }
    const W=s<0?4.07:1.55,x0=51.807+W/2
    box(0x643b30,x0,5.574,z,W,3.885,.198)
    solid(x0,z,W,.198,7.516,deck,false)
    for(const x of s<0?[52.739,54.62]:[52.516]){
      box(0x301f27,x,5.643,z-.108*s,1.541,2.537,.161)
      for(let j=0;j<6;j++)box(0xa96942,x+.249*(j-2.5),5.647,z-.196*s,.052,2.568,.062)
      for(const y of [4.325,4.972,5.616,6.26,6.902])box(pine,x,y,z-.189*s,1.626,.079,.076)
    }
    box(umber,x0,3.955,z-.135*s,W+.066,.162,.196)
    box(umber,53.865,7.089,z-.135*s,4.226,.162,.196)
    // Golden shoulders under the tips of the curved fascia.
    for(let i=0;i<3;i++){
      box(i===1?bronze:umber,51.693,6.826+.172*i,z,.508+.126*i,.185,.54+.111*i)
    }
    for(let j=0;j<5;j++)box(j%2?0x996342:0x8b573f,51.794,7.762,c+s*(2.794+.29*j),.211,2.691,.292)
    for(const y of [6.348,9.046])box(umber,51.688,y,c+3.367*s,.277,.215,1.75)
    for(const x of [51.703,55.28]){
      box(umber,x,7.766,c+4.27*s,.318,3.069,.353)
      box(bronze,x,8.926,c+4.27*s,.411,.118,.417,metal)
    }
    // Tall natural stones and trimmed moss frame the two openings.
    const x=49.266,v=c+2.81*s
    solid(x,v,.77,.77,gravel+2.439,gravel,false)
    for(const [dy,r0,r1,h] of [[0,.496,.436,.168],[.168,.391,.327,.123],
        [.29,.287,.203,.942],[1.232,.298,.419,.159],[1.391,.446,.455,.111],
        [2.082,.646,.535,.072],[2.154,.546,.193,.234],[2.388,.173,.138,.094]])
      add(new T.CylinderGeometry(r1,r0,h,8).rotateY(pi/8).translate(x,gravel+dy+h/2,v),
        dy>2?0x544b50:0x8d8179,plaster,1.31,.83,true)
    add(new T.SphereGeometry(.119,9,6).translate(x,gravel+2.545,v),0x675d54,plaster)
    box(0xffc56d,x,gravel+1.806,v,.458,.612,.458,paper,0,0,false,3.31,1.566)
    for(const a of [-1,1])for(const b of [-1,1])box(dark,x+.232*a,gravel+1.814,v+b*.232,.075,.67,.075)
    for(const h of [1.554,2.048])box(pine,x,gravel+h,v,.571,.082,.569)
    glow(x-.306,gravel+1.812,v,1.598,0xffb551,.494)
  }
  // Swept central canopy below the main gable. One continuous plaster
  // field behind it prevents a view into the roof from the lower lane.
  slab(51.93,8.393,c,.34,1.593,5.32,0xd9a789)
  solid(51.93,c,.34,5.32,9.21,7.596,false)
  box(umber,53.649,7.469,c,4.521,.248,5.321)
  solid(53.655,c,4.53,5.332,7.653,7.345,false)
  const profile=q=>7.45+.84*Math.exp(-((2.47*q)**2))+.18*q**8
  for(let j=-22;j<=22;j++){
    const q=j/22,h=profile(q),v=c+q*(halfWidth+.52)
    box(0x624031,51.726,(h+7.285)/2,v,.216,h-7.18,.144)
    box(0x3e3741,51.524,h+.129,v,1.366,.184,.154)
    if(!(j%2))beam(slate,[50.802,h+.23,v],[52.132,h+.23,v],.076,basic,9)
  }
  for(const [x,h,r,col,m] of [[50.836,.16,.185,slate,basic],[50.787,.026,.126,pine,timber],
    [50.747,-.132,.121,dark,timber],[50.604,.057,.046,brass,metal],[50.651,-.201,.05,brass,metal]]){
    curve(col,Array.from({length:25},(_,i)=>[x,profile(i/12-1)+h,c+(i/12-1)*(halfWidth+.565)]),r,m,48)
  }
  for(const s of [-1,1]){
    const pts=[[0,7.862],[.35,7.759],[.914,7.47],[1.584,7.238],[2.371,7.234]]
    curve(brass,pts.map(([v,y])=>[51.127,y,c+v*s]),.051,metal,24)
  }
  beam(bronze,[51.269,7.658,c],[50.97,7.658,c],.297,metal,18)
  for(let j=0;j<5;j++){
    const a=2*pi*j/5
    beam(brass,[50.957,7.658,c],[50.957,7.658+.207*Math.sin(a),c+.207*Math.cos(a)],.052,metal,8)
  }
  for(const [x,z,r] of [[49.68,5.788,1.091],[49.105,5.701,.448],[50.473,5.746,.638],[49.674,6.544,.37]]){
    add(naturalStone(r).scale(1.03,1.323,.952).rotateX(.282).rotateY(z).translate(x,gravel+.38*r,z),
      r>1?0xab9b97:0x8d7e74,basic,1.34,.48)
    solid(x,z,1.413*r,1.398*r,gravel+1.403*r,0,true)
  }
}

// All construction below is in keep coordinates, including the return of
// the side gallery. The castle and its colliders rotate as a single unit.
export function forecourt(t,solid,solids){
  const {face,box,beam,post,slab,metal,basic,timber,plaster,masonry,rail,roof,grille,band,add,glow,batch}=t
  face(0,0)
  // The angled garden foundation finishes behind the window gable.
  // Its outer face is under the wooden porch, with no walkable apron.
  solid(54.5,-3.775,3,2.05,gravel,0,true)
  slab(54.5,gravel-.578,-3.775,3,1.109,2.05,0x827c64)
  solid(50.25,-6.4,11.5,3.2,gravel,0,true)
  slab(50.25,gravel-17.012,-6.4,11.5,33.992,3.2,0x827c64)
  for(const [a,b,c,d] of [[44.5,50.74,-4.8,17.7],[50.74,53,-4.8,6.412],[50.74,53,11.22,17.7]]){
    solid((a+b)/2,(c+d)/2,b-a,d-c,gravel,0,true)
    slab((a+b)/2,gravel-.55,(c+d)/2,b-a,1.04,d-c,0xa19a76)
  }
  for(let i=0;i<10;i++)for(let j=0;j<14;j++){
    const x=44.925+.85*i,z=-1.38+j*.933
    box([0xcebda7,0xcbb59c,0xd8c5a9][(i+2*j)%3],x,gravel-.028,z,.838,.071,.923,plaster)
  }
  solid(51.87,8.816,2.26,4.808,gravel,0,true)
  slab(51.87,gravel-.556,8.816,2.26,1.035,4.808,0x95966c)
  const n=14,dx=52.22-n*.314,step=(deck-gravel)/n
  face(0,0)
  for(let j=0;j<n;j++){
    const x=52.22-(j+.5)*.314,h=deck-step*j
    slab(x,(h-.109)/2,1.94,.314,h-.109,5.48,stone)
    for(let k=-1;k<=1;k++)box(k===j%3-1?0xd2bba7:0xdfcdb3,x-.008,h-.063,1.94+k*1.846,.334,.126,1.841,plaster,0,0,true)
    solid(x,1.94,.314,5.54,h,0,true)
    // The bottom two treads project beyond the cheeks. This leaves
    // space to turn from the gravel walk without snagging a high curb.
    if(j>=n-2)continue
    for(const z of [-1.34,5.2]){
      const c=[0xb9afa1,0x8a8091,0x918689,0x9f9298][j%4]
      slab(x,(h+.84)/2,z,.314,h-.34,1.07,c)
      box(0xc1b3a6,x,h+.298,z,.324,.172,1.17,plaster,0,0,true)
    }
  }
  for(const z of [-1.34,5.2])for(let i=2;i<n;i++){
    const x=dx+(i+.5)*.314,y=gravel+(i+1)*step
    solid(x,z,.314,1.07,y+.384,0,false)
  }
  entryGate(t,solid)
  box(teak,52.61,deck-.08,1.5,.78,.16,8.99)
  slab(52.61,1.73,1.5,.78,3.48,8.99,stone)
  solid(52.61,1.5,.78,9,deck,0,true)
  for(const z of [-2.85,5.83])rail(52.66,z,.83,deck)
  for(const z of [-3.22,6.29]){
    face(0,0)
    post(52.43,z,low,7.39,teak,.32)
    solid(52.43,z,.32,.32,7.39,0,false)
    box(pine,52.8,7.42,z,1.65,.24,.31)
  }
  // Garden rocks at the base of the blank wall below the left window.
  for(let i=0;i<9;i++){
    const x=49.557+Math.sin(i*.91)*.574,z=-2.923+Math.cos(i)*.596,r=i===0?1.13:.33+.46*Math.cos(i)**2
    add(naturalStone(r).scale(1.17,1.23,.83).rotateY(i).translate(x,gravel+.25*r,z),
      i%2?0x756576:0x807884,basic,1.23,.48)
    solid(x,z,r*1.53,r*1.36,gravel+r*1.34,0,true)
  }
  // This bay has a stone plinth and a closed shoji hall. Its only
  // ground-level entrance is from inside, via the locker room stairs.
  face(52.89,8.8,-half)
  masonry(0,.03,5.65,deck-gravel+.024,gravel-.02,1.48)
  solid(52.89,8.8,.24,5.65,deck,0,false)
  band(0,deck-.13,5.81,teak,0)
  slab(0,5.305,0,5.59,3.224,.2,cream)
  grille(0,5.298,3.927,1.556,teak)
  solid(52.89,8.8,.24,5.59,6.917,3.4,false)
  for(const i of [-1,1])box(pine,i*2.289,5.17,.066,.216,3.535,.275)
  for(const y of [3.812,6.694])band(0,y,5.555,teak,.059)
  roof(52.194,8.79,.492,2.818,3.865,.345,pine,teak,false)
  // The stair hall opens onto the stones. The covered gallery joins
  // the edge of this same court. Below the paving the low gate and its
  // passage still run underneath, independently of the upper route.
  batch('天守阁 · 门前石阶')
  shiftPart(t,solids,galleryFloor-high,()=>{
    face(0,0)
    solid(48.75,14.5,8.5,6,high,high-.39,true)
    box(pine,48.75,high-.225,14.5,8.51,.26,6.03)
    const shoulder=46.534,step=51.596
    for(let i=0;i<7;i++){
      const d=(shoulder-44.5)/7
      box(teak,44.5+(i+.5)*d,high-.071,14.5,d-.006,.12,5.98)
    }
    box(0x7a8358,(shoulder+step)/2,high-.073,14.5,step-shoulder,.104,6,plaster)
    for(let i=0;i<5;i++)for(let j=0;j<7;j++){
      const dx=(step-shoulder)/5,dz=6/7,x=shoulder+(i+.5)*dx
      slab(x,high-.022,11.5+(j+.5)*dz,dx-.017,.048,dz-.019,
        [0xcbbcaf,0xdbc8af,0xcfc4b2,0xd9c6b9][(i+j*3)%4])
    }
    // Retain only the wall BELOW the terrace. There is no second gate
    // or covered room between the stone treads and the statue.
    face(48.84,17.48,pi)
    masonry(0,.11,8.48,4.13)
    box(cream,0,5.555,0,8.51,2.955,.29,plaster)
    solid(48.84,17.48,8.51,.31,high-.216,0,false)
    for(const y of [4.21,6.93])band(0,y,8.51,teak,0)
    face(0,0)
    for(const x of [46.41,49.69,52.97]){
      box(umber,x,6.83,14.51,.209,.242,5.96)
      for(const z of [11.7,17.33]){
        post(x,z,low,high-.23,pine,.29)
        solid(x,z,.3,.3,high-.23,0,false)
        beam(pine,[x,6.2,z],[x+(x>52?-.67:.67),6.87,z],.092)
      }
    }
    rail(49.69,11.68,6.57,high)
    face(0,0)
    statueCourt(t,solid)
  },'天守阁 · 鱼像庭院')
  // Four treads at the sill of the upper exit.
  face(0,0)
  for(let i=0;i<4;i++){
    const u=53-(i+.5)*.351,h=innerLanding-(innerLanding-galleryFloor)*i/4
    solid(u,14.5,.351,5.96,h,galleryFloor-.09,true)
    slab(u,(h+galleryFloor)/2-.062,14.5,.352,h-galleryFloor+.124,5.986,0x96867a)
    for(let j=-1;j<=1;j++)box(0xc8bbb0,u-.016,h-.048,14.5+j*1.99,.368,.096,1.98,plaster,0,0,true)
  }
  box(pine,52.989,9.936,14.51,.296,1.099,5.97)
  for(const z of [12.177,16.803]){
    box(cream,52.953,8.18,z,.242,3.71,1.479,plaster)
    solid(52.953,z,.238,1.479,10.27,galleryFloor,false)
  }
  solid(52.99,14.51,.3,5.966,10.47,9.38,false)
  box(pine,52.921,10.816,14.51,.253,1.148,5.999)
  for(const z of [12.91,16.09])post(52.87,z,galleryFloor,9.46,teak,.206)
  // Carry the stone footings down past the view from the wooden stairs.
  rail(52.6,-4.72,.8,low)
  face(0,0)
  slab(66.87,-36.54,6.05,44.72,71.96,21.39,0x696371)
  slab(74.073,-36.54,-6.481,36.326,71.96,3.714,0x5c5564)
  face(74.073,-8.338,pi)
  masonry(0,.03,36.326,9.16,-9.75,2.938)
  face(55.91,-6.474,-half)
  masonry(0,.026,3.713,9.16,-9.75,2.32)
  face(0,0)
  for(let i=0;i<10;i++){
    face(55.81-.19*i,-.6,-half)
    for(let j=0;j<6;j++)slab(-6.08+j*2.45,-1.443-i*1.73,-1.59,2.429,1.71,3.21,
        [0x877e82,0x998c85,0x786f7c,0x988680][(j+i)%4])
  }
  batch('天守阁 · 门前石阶与侧廊')
}
