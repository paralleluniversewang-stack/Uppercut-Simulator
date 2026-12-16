import * as T from 'three'

// Static skylight field, shared by all surface shaders. Coordinates are in
// world metres, including the rotated keep. We scan roofs from above and
// diffuse light laterally through open voxels, preserving dark inner corners.
export function bakeLight(group,solids){
  const cell=.625,x0=-32,y0=-2.5,z0=-45
  const w=200,h=40,d=224,slice=w*h,count=slice*d
  const solid=new Uint8Array(count),rgba=new Uint8Array(4*count)
  const sky=new Float32Array(count),warm=new Float32Array(count)
  const limit=(v,n)=>Math.min(n-1,Math.max(0,Math.floor(v)))
  for(const b of solids){
    const c=b.cos??1,s=b.sin??0,a=b.w*.5+.11,r=b.d*.5+.11
    const rx=Math.abs(c)*a+Math.abs(s)*r,rz=Math.abs(c)*r+Math.abs(s)*a
    const first=limit(((b.base??0)-y0+.06)/cell,h),last=limit((b.h-y0-.08)/cell,h)
    if(b.h<y0||b.base>=y0+h*cell)continue
    const right=limit((b.x-x0+rx)/cell,w),back=limit((b.z-z0+rz)/cell,d)
    for(let z=limit((b.z-z0-rz)/cell,d);z<=back;z++){
      const v=z0+(z+.5)*cell-b.z
      for(let x=limit((b.x-x0-rx)/cell,w);x<=right;x++){
        const u=x0+(x+.5)*cell-b.x
        if(Math.abs(u*c-v*s)>a||Math.abs(u*s+v*c)>r)continue
        for(let y=first;y<=last;y++)solid[z*slice+y*w+x]=1
      }
    }
  }
  for(let z=0;z<d;z++)for(let x=0;x<w;x++){
    for(let y=h-1;y>=0;y--){
      const i=z*slice+y*w+x
      if(solid[i])break
      sky[i]=1
    }
  }
  // Inject the actual fixture positions, not a tint by district. A small
  // source radius keeps the warm bounce soft even at sub-voxel scales.
  const p=new T.Vector3()
  function emit(power,radius){
    const u=(p.x-x0)/cell-.5,v=(p.y-y0)/cell-.5,t=(p.z-z0)/cell-.5
    const r=radius/cell
    for(let z=limit(t-r,d);z<=Math.min(d-1,t+r);z++)
      for(let y=limit(v-r,h);y<=Math.min(h-1,v+r);y++)
        for(let x=limit(u-r,w);x<=Math.min(w-1,u+r);x++){
          const i=x+y*w+z*slice
          const q=((u-x)**2+(v-y)**2+(t-z)**2)/(r*r)
          if(q<1&&!solid[i])warm[i]+=power*(1-q)**2/(1+7*q)
        }
  }
  group.updateMatrixWorld(true)
  group.traverse(o=>{
    if(o.userData.paperLights)for(const [x,y,z,height] of o.userData.paperLights){
      p.set(x,y,z).applyMatrix4(o.matrixWorld)
      emit(height*1.85,2.65+height)
    }
    if(o.isSprite&&o.material.color.r>o.material.color.b){
      p.setFromMatrixPosition(o.matrixWorld)
      emit(o.material.opacity*1.38,Math.min(3.5,1.7+o.scale.x*.54))
    }
  })
  let a=sky.slice(),b=new Float32Array(count)
  for(let pass=0;pass<12;pass++){
    b.set(a)
    for(let z=1;z<d-1;z++)for(let y=1;y<h-1;y++){
      const end=z*slice+y*w+w-1
      for(let i=end-w+2;i<end;i++){
        if(solid[i])continue
        const sum=a[i-1]+a[i+1]+a[i-w]+a[i+w]+a[i-slice]+a[i+slice]
        b[i]=Math.max(sky[i]*.94,a[i]*.32+sum*.111)
      }
    }
    const tmp=a;a=b;b=tmp
  }
  for(let i=0;i<count;i++){
    rgba[i*4]=Math.round(255*Math.min(1,a[i]))
    rgba[i*4+1]=Math.round(255*Math.min(1,Math.sqrt(warm[i]*.68)))
    rgba[i*4+2]=solid[i]*255
    rgba[i*4+3]=255
  }
  const texture=new T.Data3DTexture(rgba,w,h,d)
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return {texture,origin:new T.Vector3(x0,y0,z0),scale:new T.Vector3(1/(cell*w),1/(cell*h),1/(cell*d))}
}
