import {Clothsy} from 'clothsy-ai'
import {readFileSync, writeFileSync,existsSync} from 'node:fs'
const api=new Clothsy()
const path='public/assets/'
const upload=async name=>(await api.images.upload(readFileSync(path+name+'.jpg'),{contentType:'image/jpeg'})).id
try{
const p=await upload('mira')
for(let i=0;i<6;i++){
 const out=path+'look'+i
 if(['jpg','webp','png'].some(ext=>existsSync(out+'.'+ext)))continue
 const start=Date.now()
 const job=await api.tryons.create({person:{imageId:p},garment:{imageId:await upload(i)},title:'Carryon sample '+(i+1),idempotencyKey:'carryon-editorial-v1-'+i,consent:true})
 console.log(i,job.status)
 const done=await api.tryons.waitFor(job.id)
 const result=await fetch(done.resultUrl)
 const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[result.headers.get('content-type')?.split(';')[0]]
 if(!result.ok||!ext) throw Error('Download failed')
 const bytes=Buffer.from(await result.arrayBuffer())
 writeFileSync(out+'.'+ext,bytes)
 console.log(i,done.status,ext,bytes.length,Date.now()-start,bytes.includes('Clothsy AI'))
}
console.log(await api.account.credits())
}catch(e){console.error(e.name,e.status,e.code,e.cause?.code)}
