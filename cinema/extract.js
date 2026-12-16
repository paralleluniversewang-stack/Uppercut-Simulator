import {Vector3,Matrix4,Color} from 'three'
import {prepareStage} from '../stage.js'
import {hanamura} from '../hanamura.js'

window.extractScene=async()=>{
  await prepareStage()
  const {group}=hanamura()
  group.updateMatrixWorld(true)
  const meshes=[],materials=[],lamps=[],emitters=[],trees=[],mapIds=new Map(),matIds=new Map()
  const drawables=[],p=new Vector3()
  group.traverseVisible(o=>{
    if(o.name==='山樱')trees.push(o.matrixWorld.toArray())
    if(o.userData.paperLights)for(const [x,y,z,height,radius] of o.userData.paperLights)
      lamps.push([...p.set(x,y,z).applyMatrix4(o.matrixWorld).toArray(),height,radius])
    if(o.isSprite)emitters.push([...p.setFromMatrixPosition(o.matrixWorld).toArray(),
      ...o.material.color.toArray(),o.scale.x,o.material.opacity])
    if(!o.isMesh||o.material.isShaderMaterial||
      ['灌木投影','Shingle contact on gravel','落樱','远岚'].includes(o.name))return
    drawables.push(o)
  })
  let length=0,used=0
  const bytes=new Uint8Array(2048*1024)
  async function flush(){
    if(!used)return
    const block=bytes.subarray(0,used)
    let result
    if(block.toBase64)result=block.toBase64()
    else{
      const s=[]
      for(let i=0;i<block.length;i+=0x8000)s.push(String.fromCharCode(...block.subarray(i,i+0x8000)))
      result=btoa(s.join(''))
    }
    if(await window.writeBlock(result)!==used)throw Error('Incomplete mesh block')
    used=0
  }
  async function write(array,size){
    if(!array)return null
    const view=new Uint8Array(array.buffer,array.byteOffset,array.byteLength)
    const range=[length,array.length,array.constructor.name,size]
    for(let i=0;i<view.length;){
      const n=Math.min(view.length-i,bytes.length-used)
      bytes.set(view.subarray(i,i+n),used);i+=n;used+=n
      if(used===bytes.length)await flush()
    }
    length+=view.length
    return range
  }
  async function map(texture){
    if(!texture?.image)return null
    if(!mapIds.has(texture)){
      const id=mapIds.size,source=texture.image
      let canvas=source
      if(!source.toDataURL){
        canvas=document.createElement('canvas')
        const {width,height}=source
        canvas.width=width;canvas.height=height
        const ctx=canvas.getContext('2d')
        if(source.data){
          const data=ctx.createImageData(width,height)
          if(source.data.length!==data.data.length)throw Error('Expected RGBA')
          data.data.set(source.data)
          ctx.putImageData(data,0,0)
        }else ctx.drawImage(source,0,0)
      }
      await window.writeMap(id,canvas.toDataURL('image/png').split(',')[1])
      mapIds.set(texture,id)
    }
    texture.updateMatrix()
    return {id:mapIds.get(texture),matrix:texture.matrix.toArray(),flip:texture.flipY,srgb:texture.colorSpace==='srgb'}
  }
  async function material(m){
    if(matIds.has(m))return matIds.get(m)
    const surface=m.userData.surface
    const id=materials.length
    materials.push({name:m.name,surface,type:m.type,rough:m.roughness,metal:m.metalness,
      base:m.color?.toArray(),emission:m.emissive?.toArray(),opacity:m.opacity,
      alphaTest:m.alphaTest,transparent:m.transparent,
      ...surface?{}:{map:await map(m.map),normal:await map(m.normalMap),alpha:await map(m.alphaMap)}})
    matIds.set(m,id)
    return id
  }
  for(const o of drawables){
    const g=o.geometry,attr=g.attributes
    const mesh={name:o.name||'看板',matrix:o.matrixWorld.toArray(),mat:await material(o.material)}
    for(const key of ['position','normal','uv','color','finishData']){
      const a=attr[key]
      if(a)mesh[key]=await write(a.array,a.itemSize)
    }
    if(g.index)mesh.index=await write(g.index.array,1)
    if(o.isInstancedMesh){
      const m=new Matrix4(),c=new Color()
      mesh.copies=Array.from({length:o.count},(_,i)=>{
        o.getMatrixAt(i,m);if(o.instanceColor)o.getColorAt(i,c)
        return [...m.toArray(),...c.toArray()]
      })
    }
    meshes.push(mesh)
  }
  await flush()
  return {meshes,materials,lamps,emitters,trees,maps:mapIds.size,length}
}
