import {Clothsy} from 'clothsy-ai'
import {generate} from '../server.mjs'

const pages='https://aniketgrimdall-cell.github.io'
const end=Date.parse('2027-01-30T00:00:00Z')
const api=process.env.CLOTHSY_API_KEY?new Clothsy({timeoutMs:15000,maxRetries:1}):null
let lastCheck=0,available=false,busy=false

async function ready(force){
 if(!api||Date.now()>=end)return false
 if(!force&&Date.now()-lastCheck<60000)return available
 const credits=await api.account.credits()
 lastCheck=Date.now()
 available=credits>0&&credits<=7
 return available
}

export default async function fitting(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Vary','Origin')
 const origin=req.headers.origin
 const own='https://'+req.headers.host
 if(origin&&origin!==own&&origin!==pages)return res.status(403).json({error:'Open Carryon to start a fitting.'})
 if(origin===pages){
  res.setHeader('Access-Control-Allow-Origin',pages)
  res.setHeader('Access-Control-Allow-Headers','Content-Type')
  res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
 }
 if(req.method==='OPTIONS')return res.status(204).end()
 if(req.method==='GET'){
  try{return res.status(200).json({enabled:await ready(false)})}
  catch{return res.status(200).json({enabled:false})}
 }
 if(req.method!=='POST'||!origin||req.headers['content-type']!=='application/json')
  return res.status(400).json({error:'Start a new fitting from Carryon.'})
 if(Number(req.headers['content-length'])>4200000)return res.status(413).json({error:'Choose smaller photos.'})
 if(req.body?.consent!==true)return res.status(400).json({error:'Confirm adult consent first.'})
 if(busy)return res.status(429).json({error:'Another fitting is in progress. Please try again shortly.'})
 busy=true
 try{
  if(!await ready(true))return res.status(402).json({error:'Live fittings are unavailable. Both sample wardrobes are still ready.'})
  const result=await generate(api,req.body)
  return res.status(200).json(result)
 }catch(e){
  if(e.http)return res.status(e.http).json({error:e.message})
  const errors={402:'The demo credits are used up. Switch to the saved looks.',422:'Try a clearer photo of one adult or one garment.',429:'Please wait a minute before trying again.'}
  return res.status(errors[e.status]?e.status:502).json({error:errors[e.status]||'Clothsy could not finish this look. Please review your images.'})
 }finally{busy=false;lastCheck=0}
}
