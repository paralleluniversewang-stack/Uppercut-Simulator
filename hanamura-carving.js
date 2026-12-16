import * as T from 'three'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// A box with 6 faces, 12 fillets and 8 clipped corners. Its radius is in
// metres, independent of the length of a beam. Broad faces stay planar.
function mould(){
  const vertices=[],directions=[],indices=[]
  for(let corner=0;corner<8;corner++){
    const sign=[0,1,2].map(i=>corner&(1<<i)?1:-1)
    for(let axis=0;axis<3;axis++){
      vertices.push(new T.Vector3(...sign))
      directions.push(new T.Vector3().setComponent(axis,sign[axis]))
    }
  }
  const point=i=>vertices[i].clone().multiplyScalar(.8).addScaledVector(directions[i],.2)
  function tri(a,b,c){
    const p=point(a)
    if(point(b).sub(p).cross(point(c).sub(p)).dot(p)<0)indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  function quad(a,b,c,d){tri(a,b,c);tri(c,d,a)}
  for(let i=0;i<8;i++)tri(3*i,3*i+1,3*i+2)
  for(let a=0;a<3;a++){
    const b=(a+1)%3,c=(a+2)%3
    for(const i of [0,1<<a]){
      const vertex=j=>3*(i|j)+a
      quad(vertex(0),vertex(1<<b),vertex((1<<b)|(1<<c)),vertex(1<<c))
    }
    for(let i=0;i<8;i++)if(!(i&(1<<a))){
      const j=i|(1<<a)
      quad(3*i+b,3*i+c,3*j+c,3*j+b)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(v=>v.toArray()),3))
  g.setAttribute('normal',new T.Float32BufferAttribute(directions.flatMap(v=>v.toArray()),3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(48),2))
  g.setIndex(indices)
  return g
}
const bevel=mould()
export function easedBox(w,h,d){
  const r=Math.min(.019,.104*Math.min(w,h,d))
  const g=bevel.clone(),{position:p,normal:n}=g.attributes
  for(let i=0;i<24;i++){
    p.setXYZ(i,p.getX(i)*(.5*w-r)+n.getX(i)*r,
      p.getY(i)*(.5*h-r)+n.getY(i)*r,p.getZ(i)*(.5*d-r)+n.getZ(i)*r)
  }
  return g
}

// Garden boulders. Cut a handful of tilted planes through the stone,
// perturb the cuts coherently and blend the normals around the shoulders.
// Small pebbles share the same silhouette function at a cheaper detail.
export function naturalStone(radius,phase=radius*97){
  const seed=new T.IcosahedronGeometry(1,radius>.78?7:radius>.39?4:2)
  seed.deleteAttribute('normal')
  seed.deleteAttribute('uv')
  const geo=mergeVertices(seed),p=geo.attributes.position
  const q=new T.Vector3(),cuts=[]
  for(let i=0;i<7;i++){
    const a=phase+i*2.4,y=Math.cos(phase+i*2.131)
    cuts.push(new T.Vector3(Math.sin(a),y*1.4,Math.cos(a)).normalize())
  }
  for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i)
    const {x,y,z}=q
    const grain=.068*Math.sin(phase+3*x+y)*Math.cos(3.6*z-y)+
      .042*Math.cos(phase+7*z-3*y+5*x)+.017*Math.sin(16*x+9*z+phase)*Math.sin(12*y)
    let extent=1
    for(const cut of cuts)extent=Math.max(extent,1.21*q.dot(cut))
    q.multiplyScalar(radius*(1/extent+grain))
    q.y=Math.min(q.y,radius*(.835+.055*x+.047*z+grain*.45))
    p.setXYZ(i,q.x,q.y,q.z)
  }
  geo.computeVertexNormals()
  geo.userData.stone=true
  return geo
}

// Keep the existing indices through batching. Unindexed geometry is rare
// (chiefly the extruded foundation stones) and gets a sequential buffer.
export function indexed(g){
  if(!g.index){
    const count=g.attributes.position.count
    const ids=count>65535?new Uint32Array(count):new Uint16Array(count)
    for(let i=0;i<count;i++)ids[i]=i
    g.setIndex(new T.BufferAttribute(ids,1))
  }
  return g
}
