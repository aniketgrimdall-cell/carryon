import test from 'node:test'
import assert from 'node:assert/strict'
import {app,generate} from '../server.mjs'
test('consent and valid picture required before network access',async()=>{
 await assert.rejects(generate(null,{person:'sample',garment:0}),{http:400})
 await assert.rejects(generate(null,{person:'sample',garment:99,consent:true}),{http:400})
})
test('SDK uploads, consent, retry deduplication and polling',async()=>{
 let uploads=0,keys=[]
 const api={images:{upload:async bytes=>{
   assert.equal(bytes.readUIntBE(0,3),0xffd8ff)
   return {id:'img_'+(++uploads)}
 }},tryons:{create:async data=>{
   assert.equal(data.consent,true)
   assert.notEqual(data.garment.imageId,data.person.imageId)
   keys.push(data.idempotencyKey)
   return {id:'tryon'}
 },waitFor:async id=>{
   assert.equal(id,'tryon')
   return {resultUrl:'https://example.org/result.jpg'}
 }}}
 for(const garment of [0,0,1])assert.deepEqual(await generate(api,{person:'sample',garment,consent:true}),{url:'https://example.org/result.jpg'})
 assert.equal(uploads,6)
 assert.equal(keys[0],keys[1])
 assert.notEqual(keys[0],keys[2])
})
test('local static allowlist, disabled mode, origin checks',async t=>{
 const server=app(null)
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>server.close())
 const origin='http://127.0.0.1:'+server.address().port
 const get=path=>fetch(origin+path)
 assert.equal((await get('/.env')).status,404)
 assert.deepEqual(await (await get('/api/status')).json(),{enabled:false})
 for(const [site,status] of [[origin,503],['https://example.com',403]]){
  const r=await fetch(origin+'/api/try',{method:'POST',headers:{Origin:site,'Content-Type':'application/json'},body:'{}'})
  assert.equal(r.status,status)
 }
})

test('each built-in portrait is used for its own Clothsy request',async()=>{
 const {readFile}=await import('node:fs/promises')
 const uploads=[],keys=[]
 const api={images:{upload:async bytes=>{uploads.push(bytes);return {id:'img_'+uploads.length}}},
  tryons:{create:async data=>{keys.push(data.idempotencyKey);return {id:'job'}},waitFor:async()=>({resultUrl:'https://example.org/a.jpg'})}}
 for(const person of ['sample','elle'])await generate(api,{person,garment:0,consent:true})
 assert.deepEqual(uploads[0],await readFile('public/assets/mira.jpg'))
 assert.deepEqual(uploads[2],await readFile('public/assets/elle.jpg'))
 assert.notEqual(keys[0],keys[1])
})
