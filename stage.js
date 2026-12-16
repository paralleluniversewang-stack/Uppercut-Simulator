// Decode before any sign, paper lantern or HUD text is rasterised. No network,
// OS font installation or server required, including when opened via file://.
const images=new Map()
let ready
export function prepareStage(){
  if(typeof __STAGE__==='undefined')return Promise.resolve()
  const data=__STAGE__
  return ready??=Promise.all([
    ...data.fonts.map(async({family,url,weight,style})=>{
      const face=new FontFace(family,'url('+url+')',{weight,style})
      document.fonts.add(await face.load())
    }),
    ...Object.entries(data.images).map(async([id,src])=>{
      const image=new Image()
      image.src=src
      await image.decode()
      images.set(id,image)
    })
  ])
}
export const stageImage=id=>images.get(id)
