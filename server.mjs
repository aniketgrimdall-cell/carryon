import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {Clothsy} from 'clothsy-ai'
import {pieces} from './public/planner.js'
import {createHash} from 'node:crypto'

const types={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',jpg:'image/jpeg',woff2:'font/woff2',txt:'text/plain'}
const asset=path=>readFile(new URL('./public/'+path,import.meta.url))
function fail(status,message){throw Object.assign(new Error(message),{http:status})}
function jpeg(data){
  if(typeof data!=='string'||!data.startsWith('data:image/jpeg;base64,'))fail(400,'Choose a JPEG photo.')
  const bytes=Buffer.from(data.slice(23),'base64')
  if(bytes.length>4000000||bytes.length<100||bytes.readUIntBE(0,3)!==0xffd8ff)fail(400,'Invalid image or file over 4 MB.')
  return bytes
}
export async function generate(api,data){
  if(data?.consent!==true)fail(400,'Confirm adult consent first.')
  const portrait=data.person==='sample'?'mira':data.person==='elle'?'elle':null
  const person=portrait?await asset('assets/'+portrait+'.jpg'):jpeg(data.person)
  const garment=Number.isInteger(data.garment)&&pieces[data.garment]?await asset(pieces[data.garment].img):jpeg(data.garment)
  const idempotencyKey=createHash('sha256').update('carryon-v1:'+person.length+':').update(person).update(garment).digest('hex')
  const upload=bytes=>api.images.upload(bytes,{contentType:'image/jpeg'})
  const [a,b]=await Promise.all([upload(person),upload(garment)])
  const job=await api.tryons.create({person:{imageId:a.id},garment:{imageId:b.id},consent:true,title:'Carryon travel wardrobe',idempotencyKey})
  const result=await api.tryons.waitFor(job.id,{intervalMs:2500,timeoutMs:120000})
  if(!result.resultUrl?.startsWith('https://'))fail(502,'No preview returned.')
  return {url:result.resultUrl}
}

export function app(api){
  let busy=false
  return createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    const json=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
    try{
      const host='127.0.0.1:'+req.socket.localPort
      if(req.headers.host!==host&&req.headers.host!=='localhost:'+req.socket.localPort)fail(403,'Use localhost.')
      const path=req.url.split('?')[0]
      if(req.method==='GET'&&path==='/api/status')return json(200,{enabled:!!api})
      if(req.method==='POST'&&path==='/api/try'){
        if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')fail(403,'Open Carryon locally.')
        if(!api)fail(503,'Configure CLOTHSY_API_KEY and restart.')
        let size=0,chunks=[]
        for await(const chunk of req){
          if((size+=chunk.length)>11000000)fail(413,'Images are too large.')
          chunks.push(chunk)
        }
        let data
        try{data=JSON.parse(Buffer.concat(chunks).toString())}catch{fail(400,'Invalid request.')}
        if(busy)fail(429,'A fitting is in progress. Please wait.')
        busy=true
        try{return json(200,await generate(api,data))}finally{busy=false}
      }
      const file=path==='/'?'index.html':path.slice(1)
      const type=types[file.split('.').pop()]
      if(req.method!=='GET'||!type||!/^(assets\/)?[\w-]+\.[a-z0-9]+$/.test(file))fail(404,'Not found')
      let bytes
      try{bytes=await asset(file)}catch{fail(404,'Not found')}
      res.writeHead(200,{'Content-Type':type});res.end(bytes)
    }catch(err){
      const messages={401:'Check the server key.',402:'No Clothsy credits left.',429:'Clothsy is busy. Retry in a minute.',422:'Try a clearer adult photo or garment.'}
      json(err.http||502,{error:err.http?err.message:messages[err.status]||'Clothsy could not finish this look. Retry or choose another photo.'})
    }
  })
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
  const port=Number(process.env.PORT||4186)
  app(process.env.CLOTHSY_API_KEY?new Clothsy():null).listen(port,'127.0.0.1',()=>console.log('Carryon at http://127.0.0.1:'+port))
}
