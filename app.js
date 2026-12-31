import {initial,events,pieces,summary,optimize,matches} from './planner.js'
const $=s=>document.querySelector(s)
const dialog=$('dialog')
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(act,body,cl='',label='')=>`<button type="button" class="${cl}" data-act="${act}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${body}</button>`
const models=[
 {name:'Mira',id:'sample',portrait:'assets/mira.jpg',looks:'assets/look'},
 {name:'Elle',id:'elle',portrait:'assets/elle.jpg',looks:'assets/elle-look'}
]
let model=0
const repo='https://github.com/aniketgrimdall-cell/carryon'
const pad=i=>String(i+1).padStart(2,'0')
const grams=n=>n>=1000?+(n/1000).toFixed(3)+' kg':n+' g'
let trip=initial(),items=[...pieces],index=0,screen='planner',live=false,person='',before=false,busy=false,proposal
const sampleResults=models.map(()=>new Map())
let results=sampleResults[model],timer
try{
 model=Number(localStorage.getItem('carryon-model')==='elle')
 const saved=JSON.parse(localStorage.getItem('carryon-v1'))
 if(saved?.days?.length&&saved.days.every(d=>pieces[d.piece]&&Object.hasOwn(events,d.event)))trip=saved
}catch{}
const requestedModel=new URLSearchParams(location.search).get('model')
if(requestedModel==='elle'||requestedModel==='mira')model=Number(requestedModel==='elle')
results=sampleResults[model]
function selectModel(i){
 model=i
 person=''
 results=sampleResults[i]
 try{localStorage.setItem('carryon-model',models[i].name.toLowerCase())}catch{}
 if(new URLSearchParams(location.search).has('model')){
   const url=new URL(location.href)
   url.searchParams.set('model',models[i].name.toLowerCase())
   history.replaceState(null,'',url)
 }
 finish()
}
function save(){
 try{
  // Only built-in IDs persist. Uploaded images and their related plans stay in this tab.
  if(trip.days.every(d=>d.piece<pieces.length))localStorage.setItem('carryon-v1',JSON.stringify(trip))
 }catch{}
}
function date(i){
 const d=new Date(trip.start+'T12:00:00')
 d.setDate(d.getDate()+i)
 return d.toLocaleDateString('en-US',{month:'short',day:'numeric'})
}
const day=()=>trip.days[index]
const current=()=>items[day().piece]
const total=()=>summary(trip.days,items)
const worn=id=>trip.days.flatMap((d,i)=>d.piece===id?[i+1]:[])
function notify(text){
 $('#toast').textContent=text
 clearTimeout(timer)
 timer=setTimeout(()=>$('#toast').textContent='',3500)
}
function open(title,body,wide=false){
 dialog.className=wide?'wide':''
 dialog.innerHTML=`<div class="heading"><h2 id="title">${title}</h2>${button('close',icon('x'),'round','Close')}</div>${body}`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function render(){
 const {ids,weight}=total(),d=day(),p=current()
 const {name,portrait:original,looks}=models[model]
 $('#count').textContent=ids.length
 $('#photo').innerHTML=`<img src="${person||original}" alt="">${person?'My photo':'Try on me'}`
 for(const tab of document.querySelectorAll('nav button')){
   tab.classList.toggle('active',tab.dataset.act===screen)
   tab.setAttribute('aria-pressed',String(tab.dataset.act===screen))
 }
 const temps=trip.days.map(d=>d.temp)
 const head=`<div class="trip"><div><div class="eyebrow">${icon('plane',16)} Travel capsule</div>
 <div class="city"><h1>${esc(trip.city)}</h1>${button('edit',icon('pencil',15),'round','Edit trip')}</div></div>
 <div class="meta"><span>${icon('calendar-days',16)} ${date(0)}${trip.days.length>1?' – '+date(trip.days.length-1):''}</span>
 <span>${icon('sun',18)} ${Math.min(...temps)}${Math.min(...temps)!==Math.max(...temps)?'–'+Math.max(...temps):''}°C</span></div></div>`
 const itinerary=`<div class="days">${trip.days.map((a,i)=>`<button data-act="day:${i}" aria-pressed="${i===index}">
 <small>Day ${pad(i)} ${a.locked?icon('lock-keyhole',11):''}</small>${icon(events[a.event],23)}<b>${a.event}</b></button>`).join('')}</div>`
 const cards=items.map(a=>`<button class="card" data-act="piece:${a.id}" aria-pressed="${p.id===a.id}">
 <span class="object"><img src="${a.img}" alt="">${p.id===a.id?`<i>${icon('check',14)}</i>`:''}</span>
 <span class="info"><b>${esc(a.name)}</b><span>${a.g} g</span></span></button>`).join('')
 const main=`${head}${itinerary}
 <div class="heading section"><h2>Wardrobe</h2>${button('add',icon('plus',16)+' Add piece','link')}</div>
 <div class="grid">${cards}</div>
 <div class="actions"><div>${icon('luggage',23)} <div><b>${ids.length} piece${ids.length===1?'':'s'} · ${grams(weight)}</b><small>${trip.days.length} days planned</small></div></div>
 ${button('optimize',icon('wand-sparkles',19)+' Pack lighter','primary')}</div>`
 if(results.has(p.id)&&Date.now()>=results.get(p.id).expires)results.delete(p.id)
 const result=results.get(p.id)?.url||(!person&&p.id<pieces.length?looks+p.id+'.jpg':'')
 const switcher=person?'':`<div class="models" role="group" aria-label="Preview model">${models.map((m,i)=>
   `<button data-act="model:${i}" aria-pressed="${i===model}" aria-label="Preview on ${m.name}"><span><img src="${m.portrait}" alt=""></span>${m.name}</button>`
 ).join('')}</div>`
 const preview=`<aside class="preview">
 <img class="model" src="${before||!result?person||original:result}" alt="${before||!result?'Original photo':'AI-generated try-on of '+esc(p.name)}${person?'':' on '+name}">
 ${switcher}
 <div class="topline"><span class="badge">${icon('sparkles',15)} ${before||!result?'Original photo':results.has(p.id)?'Live Clothsy AI':'Clothsy AI preview'}</span>
 <div>${result?button('before',icon('columns-2',17),'glass '+(before?'on':''),before?'Show try-on':'Show original'):''}${button('zoom',icon('expand',17),'glass','Expand photo')}</div></div>
 <div class="caption">
 ${!result?(live?button('try',icon('sparkles')+' Generate try-on','white'):'<span>Local server required for new try-ons</span>'):''}
 <div class="kicker">Day ${pad(index)} <em></em> ${d.event} <em></em> ${d.temp}°C</div>
 <div class="heading"><h2>${esc(p.name)}</h2><div class="arrows">${button('prev',icon('chevron-left'),'glass','Previous piece')}${button('next',icon('chevron-right'),'glass','Next piece')}</div></div>
 <div class="bottomline">${button('lock',icon(d.locked?'lock-keyhole':'lock-keyhole-open',15)+(d.locked?'Pinned':'Pin look'),'pin')} <span>${matches(p,d)?'Matches your plans':'Outside the suggested range'}</span></div>
 </div></aside>`
 $('#app').innerHTML=`<div class="layout"><section>${screen==='planner'?main:head+packing()}</section><div class="visual">${preview}<div class="credit">${result&&!before?(results.has(p.id)?'Live':'Saved')+' AI-generated try-on · Actual fit may differ.':'Original · '+(person?'Your photo':'Synthetic adult model')}</div></div></div>`
}
function packing(){
 const {ids,weight}=total()
 const checked=ids.filter(id=>trip.checked.includes(id))
 return `<div class="heading section"><h2>Packing list</h2>${button('export',icon('arrow-down-to-line')+' Download','link')}</div>
 <p>${checked.length} of ${ids.length} packed · ${grams(weight)} total</p><progress value="${checked.length}" max="${ids.length}"></progress>
 ${ids.map(id=>`<div class="row"><input type="checkbox" data-check="${id}" aria-label="Pack ${esc(items[id].name)}" ${checked.includes(id)?'checked':''}><img alt="" src="${items[id].img}">
 <button data-act="show:${id}">${esc(items[id].name)}<small>Day ${worn(id).join(' & ')}</small></button><span>${items[id].g} g</span></div>`).join('')}
 <p>Weights cover the selected garments only. Add your base layers, bottoms, shoes and essentials separately.</p>
 ${button('planner',icon('arrow-left')+' Back to planner','link')}`
}
function showPlan(){
 proposal=optimize(trip.days,items)
 const rules='<p>Each look must suit the activity and temperature. Pinned looks stay put. Wear a piece at most twice, with a day off between wears.</p>'
 if(!proposal){
  const gaps=trip.days.flatMap((d,i)=>items.some(p=>matches(p,d)&&(!d.locked||d.piece===p.id))?[]:['Day '+(i+1)+' · '+d.event+' · '+d.temp+'°C'])
  return open('No matching capsule',rules+'<p>'+(gaps.length?gaps.join('<br>'):'The available looks conflict with your pins or repeat limits.')+'</p><p>Unpin a look, add a piece or change the itinerary.</p>'+button('edit','Edit trip','primary'))
 }
 const a=total(),b=summary(proposal,items)
 const delta=a.weight-b.weight
 const dropped=a.ids.filter(id=>!b.ids.includes(id))
 open(delta>0?`Leave ${grams(delta)} at home`:'Lightest minimum set',`<div class="summary">${a.ids.length} pieces · ${grams(a.weight)} ${icon('arrow-right')} ${b.ids.length} pieces · ${grams(b.weight)}</div>
 ${rules}${proposal.map((d,i)=>`<div class="row"><img src="${items[d.piece].img}" alt=""><div>Day ${i+1} · ${d.event}<small>${d.temp}°C · ${d.locked?'Pinned':d.piece===trip.days[i].piece?'Unchanged':'Swap'}</small></div><b>${esc(items[d.piece].name)}</b></div>`).join('')}
 ${dropped.length?'<p>Leave behind the '+dropped.map(id=>esc(items[id].name)).join(', ')+'.</p>':''}
 ${button('apply','Use this plan '+icon('arrow-right'),'primary full')}`)
}
function edit(){
 open('Edit trip',`<form id="trip"><label>Destination<input required name="city" maxlength="28" value="${esc(trip.city)}"></label>
 <div class="pair"><label>Departure<input type="date" name="start" required min="2020-01-01" max="2099-12-31" value="${trip.start}"></label>
 <label>Days<select id="length">${Array.from({length:7},(_,i)=>`<option ${trip.days.length===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label></div>
 <p>Enter your expected temperatures in °C. Lisbon starts with sample weather.</p>
 <div id="schedule"></div><button class="primary full">Save trip</button></form>`)
 const update=()=>{
  const container=$('#schedule')
  while(container.children.length>+$('#length').value)container.lastChild.remove()
  while(container.children.length<+$('#length').value){
   const i=container.children.length,d=trip.days[i]||{event:'Transit',temp:20}
   container.insertAdjacentHTML('beforeend',`<div class="schedule"><b>Day ${i+1}</b><select name="event" aria-label="Day ${i+1} activity">${Object.keys(events).map(e=>`<option ${e===d.event?'selected':''}>${e}</option>`).join('')}</select><input required type="number" name="temp" aria-label="Day ${i+1} temperature" min="-40" max="55" value="${d.temp}"></div>`)
  }
 }
 $('#length').onchange=update;update()
 $('#trip').onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(e.target)
  trip.city=data.get('city').trim()||trip.city
  trip.start=data.get('start')
  trip.days=data.getAll('event').map((event,i)=>({...trip.days[i]||{piece:2,locked:false},event,temp:+data.getAll('temp')[i]}))
  index=Math.min(index,trip.days.length-1)
  finish()
 }
}
async function convert(file){
 if(!file||!['image/jpeg','image/png'].includes(file.type)||file.size>10000000)throw Error('Choose a JPG or PNG under 10 MB.')
 const bitmap=await createImageBitmap(file)
 const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
 const canvas=document.createElement('canvas')
 canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 return canvas.toDataURL('image/jpeg',.89)
}
function upload(isPhoto){
 if(isPhoto&&!live)return open('Try on your photo',`<p>Choose Mira or Elle in the preview to see six saved Clothsy AI looks on each synthetic adult model.</p><p>For a new try-on, run Carryon locally with a Clothsy key. Choose a front-facing photo, select a piece and confirm generation.</p><a class="primary" href="${repo}#live-try-ons" target="_blank" rel="noopener">Local setup ${icon('arrow-right')}</a>`)
 if(!isPhoto&&items.length===10)return open('Wardrobe full','<p>Use up to four personal garments in a tab. Reload to return to the six samples.</p>')
 open(isPhoto?'Your fitting photo':'Add a piece',`<form id="upload">
 <p>${isPhoto?'Use a clear front-facing photo of yourself, fully dressed. Adults only.':'Photograph one garment against a plain background. No people. Your piece and any plan using it last in this tab only.'}</p>
 <label>JPG or PNG · up to 10 MB<input type="file" accept="image/jpeg,image/png" required></label>
 ${isPhoto?'':`<label>Piece name<input required name="name" maxlength="26" placeholder="Cotton shirt"></label>
 <div class="pair"><label>Weight (g)<input required type="number" min="1" max="3000" name="weight" value="220"></label>
 <label>Comfort range<select name="range"><option value="10,20">Cool · 10–20°C</option><option value="15,25">Mild · 15–25°C</option><option value="20,35">Warm · 20–35°C</option></select></label></div>
 <fieldset><legend>Occasions</legend>${Object.keys(events).map(e=>`<label><input type="checkbox" name="event" value="${e}" ${day().event===e?'checked':''}>${e}</label>`).join('')}</fieldset>`}
 <label class="consent"><input type="checkbox" required>${isPhoto?'I am 18 or older and this is my own photo.':'I have permission to use this garment image.'}</label>
 <p>Images stay in memory until you request a try-on or close this tab. ${live?'':'Live try-ons need the local server.'}</p>
 <p role="alert"></p><button class="primary full">${isPhoto?'Use photo':'Add to wardrobe'}</button></form>
 ${isPhoto&&person?button('clear','Remove photo and personal results','link full'):''}`)
 $('#upload').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target,data=new FormData(form),alert=form.querySelector('[role=alert]')
  try{
   if(!isPhoto&&!data.getAll('event').length)throw Error('Select at least one occasion.')
   form.querySelector('button').disabled=true
   const img=await convert(form.querySelector('input').files[0])
   if(!form.isConnected||!dialog.open)return
   if(isPhoto){person=img;results=new Map()}
   else{
    const [min,max]=data.get('range').split(',').map(Number)
    items.push({id:items.length,name:data.get('name').trim()||'Custom garment',g:+data.get('weight'),tags:data.getAll('event'),min,max,img})
    if(!day().locked)day().piece=items.length-1
   }
   screen='planner';finish()
  }catch(err){alert.textContent=err.message;form.querySelector('button').disabled=false}
 }
}
function consent(){
 const original=models[model].portrait
 open('Generate a try-on',`<div class="pair compare"><img src="${person||original}" alt="Original"><img src="${current().img}" alt="Garment"></div>
 <p>Send these two images to Clothsy AI for one preview. A successful try-on costs one credit. Image IDs and result links last 24 hours. The real fit may differ.</p>
 <form id="generate"><label class="consent"><input type="checkbox" required>I consent to processing these images. I have permission to use them and the subject is an adult.</label>
 <button class="primary full">Generate with Clothsy AI</button></form>`)
 $('#generate').onsubmit=async e=>{
  e.preventDefault()
  if(busy)return
  busy=true
  const p=current()
  dialog.innerHTML='<h2 id="title">Fitting your look…</h2><p role="status">Clothsy AI is working on your '+esc(p.name)+'. This can take a minute.</p><progress></progress>'
  try{
   const res=await fetch('/api/try',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true,person:person||models[model].id,garment:p.id<pieces.length?p.id:p.img})})
   const data=await res.json()
   if(!res.ok)throw Error(data.error)
   results.set(p.id,{url:data.url,expires:Date.now()+23*3600000})
   finish();notify('Clothsy AI preview ready')
  }catch(err){open('Fitting interrupted',`<p>${esc(err.message)}</p>${button('try','Review and retry','primary')}`)}
  finally{busy=false}
 }
}
dialog.oncancel=e=>{if(busy)e.preventDefault();else dialog.replaceChildren()}
function finish(){
 dialog.close();dialog.replaceChildren();before=false
 save();render()
}
function choose(id){
 if(day().locked)return notify('Unpin this look to change it.')
 day().piece=id;screen='planner';finish();if(innerWidth<=900) $('.visual').scrollIntoView({block:'nearest'})
}
function download(){
 const list=total().ids.map(id=>(trip.checked.includes(id)?'[x] ':'[ ] ')+items[id].name+' · '+items[id].g+' g · Day '+worn(id).join(' & '))
 const schedule=trip.days.map((d,i)=>date(i)+' · '+d.event+' · '+d.temp+'°C · '+items[d.piece].name)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([['Carryon · '+trip.city+' · '+trip.start, ...schedule,'','Packing list · '+grams(total().weight),...list,'','Remember your base layers, bottoms, shoes and essentials.'].join('\n')],{type:'text/plain'}))
 a.download='Carryon-packing-list.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
const actions={
 model:selectModel,
 close:()=>{dialog.close();dialog.replaceChildren()},
 planner:()=>{screen='planner';finish()},list:()=>{screen='list';finish()},
 edit,day:i=>{index=i;finish()},piece:choose,show:id=>{index=trip.days.findIndex(d=>d.piece===id);finish()},
 next:()=>choose((current().id+1)%items.length),prev:()=>choose((current().id+items.length-1)%items.length),
 lock:()=>{day().locked=!day().locked;finish()},before:()=>{before=!before;render()},
 optimize:showPlan,apply:()=>{trip.days=proposal;screen='list';finish();notify('Packing list updated')},
 zoom:()=>open(before?'Original':esc(current().name),`<img class="enlarged" alt="${esc($('.model').alt)}" src="${$('.model').src}"><p>${$('.credit').textContent}</p>${live&&!results.has(current().id)?button('try',icon('sparkles')+' Generate live try-on','primary full'):''}`,true),
 add:()=>upload(false),photo:()=>upload(true),try:consent,clear:()=>selectModel(model),
 export:download,reset:()=>{trip=initial();items=[...pieces];index=0;screen='planner';sampleResults.forEach(map=>map.clear());selectModel(0)},
 help:()=>open('How Carryon works',`<h3>Plan one key piece per day</h3><p>Edit Lisbon to change your route, dates and expected temperatures. Pick a day, then a garment. Use the lock to keep a favorite.</p>
 <h3>Pack lighter</h3><p>Carryon finds the fewest pieces that cover your trip, then minimizes weight. Set activity tags, comfort ranges and weights when you add a piece. Sample values are estimates.</p>
 <h3>See it on</h3><p>Choose Mira or Elle to see the same garment on either synthetic adult model. All twelve saved looks were generated by Clothsy AI. Fit, color and drape may vary.</p><p>${live?'Local Clothsy connection configured. Use Try on me to choose your photo.':'Saved preview edition. Use the local build for personal photos.'}</p>
 <p>Sample plans save in this browser. Uploaded photos, garments and live results disappear on reload.</p>
 <a href="${repo}" target="_blank" rel="noopener">Source and setup</a><hr>${button('confirm','Reset trip and clear my photos','link')}`),
 confirm:()=>open('Reset everything?',`<p>This restores Lisbon and clears your plan, checkmarks and personal photos in Carryon.</p>${button('reset','Reset to sample trip','primary')}`)
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act]')
 if(!target||busy)return
 const [act,id]=target.dataset.act.split(':')
 actions[act](Number(id))
 if(!dialog.open&&!target.isConnected){
  const next=[...document.querySelectorAll('#app button')].find(b=>b.dataset.act===target.dataset.act)
  next?.focus({preventScroll:true})
 }
})
document.addEventListener('change',e=>{
 if(e.target.dataset.check===undefined)return
 const id=+e.target.dataset.check
 trip.checked=trip.checked.filter(x=>x!==id)
 if(e.target.checked)trip.checked.push(id)
 save();render();$('[data-check="'+id+'"]').focus({preventScroll:true})
})
$('[data-act=help]').innerHTML=icon('circle-help',21)
render()
if(['localhost','127.0.0.1'].includes(location.hostname)){
 fetch('/api/status').then(r=>r.json()).then(s=>{live=!!s.enabled;render()}).catch(()=>{})
}

