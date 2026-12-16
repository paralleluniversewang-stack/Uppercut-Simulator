// One asset manifest for the self-contained game, offline surveys and film export.
import {readFileSync} from 'node:fs'
import {finishes} from './surface-library.js'

export function stageDefines(){
  const uri=(path,mime)=>'data:'+mime+';base64,'+readFileSync(path).toString('base64')
  const images={ramen:uri('surfaces/ramen.png','image/png'),mural:uri('hanamura-front.png','image/png')}
  for(const name of ['dragon-scroll','arcade-name','arcade-kana','arcade-art','arcade-dva']){
    images[name]=uri('surfaces/'+name+'.png','image/png')
  }
  for(const {id} of Object.values(finishes)){
    if(!id)continue
    for(const channel of ['Diffuse','nor_gl','arm']){
      const key=id+'_'+channel
      images[key]??=uri('surfaces/'+key+'.jpg','image/jpeg')
    }
  }
  const fonts=[['Barlow Condensed','BarlowCondensed-Bold','700','normal'],
    ['Barlow Condensed','BarlowCondensed-SemiBoldItalic','600','italic'],
    ['Yuji Boku','YujiBoku-Regular','400','normal']]
    .map(([family,name,weight,style])=>({family,weight,style,url:uri('typefaces/'+name+'.woff2','font/woff2')}))
  return {__STAGE__:JSON.stringify({images,fonts})}
}

export function notices(){
  return ['Textures from Poly Haven (CC0). https://polyhaven.com/license',
    ...['barlowcondensed','yujiboku'].map(id=>readFileSync('typefaces/'+id+'-OFL.txt','utf8'))].join('\n')
}
