import {initial,events,pieces,summary,optimize,matches,comparePlans} from './planner.js'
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
const local=['localhost','127.0.0.1'].includes(location.hostname)
const hosted=location.hostname==='aniketgrimdall-cell.github.io'?'https://carryon-wardrobe-26.vercel.app/api/fitting':'/api/fitting'
const endpoint=local?'/api/try':hosted
let previousPlan=null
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
if(Array.isArray(trip.settings)&&trip.settings.length===pieces.length&&trip.settings.every(x=>Number.isInteger(x?.g)&&x.g>0&&x.g<=3000)&&trip.settings.some(x=>!x.excluded)){
 items=pieces.map((p,i)=>({...p,g:trip.settings[i].g,excluded:!!trip.settings[i].excluded}))
}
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
  if(trip.days.every(d=>d.piece<pieces.length)){
    trip.settings=items.slice(0,pieces.length).map(({g,excluded})=>({g,excluded}))
    localStorage.setItem('carryon-v1',JSON.stringify(trip))
  }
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
function previewFor(id){
 const cached=results.get(id)
 if(cached&&Date.now()>=cached.expires)results.delete(id)
 return results.get(id)?.url||(!person&&id<pieces.length?models[model].looks+id+'.jpg':'')
}
function render(){
 const {ids,weight}=total(),d=day(),p=current()
 const {name,portrait:original}=models[model]
 $('#count').textContent=ids.length
 $('#photo').innerHTML=`<img src="${person||original}" alt="">${person?'My photo':live?'Try on me':'Photo setup'}`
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
 <span class="object"><img src="${a.img}" alt="">${a.excluded?'<span class="excluded">Left out</span>':''}${p.id===a.id?`<i>${icon('check',14)}</i>`:''}</span>
 <span class="info"><b>${esc(a.name)}</b><span>${a.g} g</span></span></button>`).join('')
 const main=`${head}${itinerary}
 <div class="heading section"><h2>Wardrobe</h2><div class="rack-tools">${button('manage','Edit pieces','link')}${button('add',icon('plus',16)+' Add piece','link')}</div></div>
 <div class="grid">${cards}</div>
 <div class="actions"><div>${icon('luggage',23)} <div><b>${ids.length} piece${ids.length===1?'':'s'} · ${grams(weight)}</b><small>${trip.days.length} days planned</small></div></div>
 ${button('optimize',icon('wand-sparkles',19)+' Pack lighter','primary')}</div>`
 const result=previewFor(p.id)
 const switcher=person?'':`<div class="models" role="group" aria-label="Preview model">${models.map((m,i)=>
   `<button data-act="model:${i}" aria-pressed="${i===model}" aria-label="Preview on ${m.name}"><span><img src="${m.portrait}" alt=""></span>${m.name}</button>`
 ).join('')}</div>`
 const preview=`<aside class="preview">
 <img class="model" src="${before||!result?person||original:result}" alt="${before||!result?'Original photo':'AI-generated try-on of '+esc(p.name)}${person?'':' on '+name}">
 ${switcher}
 <div class="topline"><div class="fitting">${live&&result&&!before&&!results.has(p.id)?button('try',icon('sparkles',15)+' Live try-on','badge generate'):`<span class="badge">${icon('sparkles',15)} ${before||!result?'Original photo':results.has(p.id)?'Live Clothsy AI':'Clothsy AI preview'}</span>`}</div>
 <div>${result?button('before',icon('columns-2',17),'glass '+(before?'on':''),before?'Show try-on':'Show original'):''}${button('zoom',icon('expand',17),'glass','Expand photo')}</div></div>
 <div class="caption">
 ${!result?(live?button('try',icon('sparkles')+' Generate try-on','white'):person?button('clear','Return to saved looks','white'):'<span>Live fitting unavailable · Planning still works</span>'):''}
 <div class="kicker">Day ${pad(index)} <em></em> ${d.event} <em></em> ${d.temp}°C</div>
 <div class="heading"><h2>${esc(p.name)}</h2><div class="arrows">${button('prev',icon('chevron-left'),'glass','Previous piece')}${button('next',icon('chevron-right'),'glass','Next piece')}</div></div>
 ${!matches(p,d)||p.excluded?`<span class="warning">${p.excluded?'Excluded from packing':'Outside this activity or temperature range'}</span>`:''}
 <div class="bottomline">${button('lock',icon(d.locked?'lock-keyhole':'lock-keyhole-open',15)+(d.locked?'Pinned':'Pin look'),'pin')} ${button('compare',icon('columns-2',15)+' Compare plans','pin')}</div>
 </div></aside>`
 $('#app').innerHTML=`<div class="layout"><section>${screen==='planner'?main:head+packing()}</section><div class="visual">${preview}<div class="credit">${result&&!before?(results.has(p.id)?'Live':'Saved')+' Clothsy AI try-on · Actual fit may differ.':'Original · '+(person?'Your photo':'Synthetic adult model')}</div></div></div>`
}
function packing(){
 const {ids,weight}=total()
 const checked=ids.filter(id=>trip.checked.includes(id))
 return `<div class="heading section"><h2>Packing list</h2>${button('export',icon('arrow-down-to-line')+' Download','link')}</div>
 <p>${checked.length} of ${ids.length} packed · ${grams(weight)} total</p><progress value="${checked.length}" max="${ids.length}"></progress>
 ${ids.map(id=>`<div class="row"><input type="checkbox" data-check="${id}" aria-label="Pack ${esc(items[id].name)}" ${checked.includes(id)?'checked':''}><img alt="" src="${items[id].img}">
 <button data-act="show:${id}">${esc(items[id].name)}<small>Day ${worn(id).join(' & ')}</small></button><span>${items[id].g} g</span></div>`).join('')}
 <p>Weights cover the selected garments only. Add your base layers, bottoms, shoes and essentials separately.</p>
 <div class="listActions">${button('visual',icon('arrow-down-to-line')+' Save packing card','primary')} ${previousPlan?button('undo','Undo plan','link'):''}${button('planner','Back to planner','link')}</div>`
}
function compare(){
 const {keep,skip}=comparePlans(trip.days,items,index)
 const selected=current()
 const card=(plan,label,act)=>{
  if(!plan)return `<section><h3>${label}</h3><p>No schedule works with these pins, activities and temperatures. Check your available pieces and repeat limits.</p></section>`
  const p=items[plan.piece],url=previewFor(p.id)
  return `<section>
   <div class="optionPhoto"><img class="${url?'worn':'flat'}" alt="${url?'AI-generated try-on of ':''}${esc(p.name)}" src="${url||p.img}"><span>${label}</span></div>
   <h3>${esc(p.name)}</h3>
   <p>Day ${plan.wears.join(' & ')} · ${grams(p.g)}</p>
   <div class="bag">${plan.ids.map(id=>`<img src="${items[id].img}" alt="${esc(items[id].name)}" title="${esc(items[id].name)}">`).join('')}</div>
   <b>${plan.ids.length} ${plan.ids.length===1?'piece':'pieces'} · ${grams(plan.weight)}</b>
   ${button(act,act==='keep'?'Pin this look':'Use alternative',act==='keep'?'primary full':'outline full')}</section>`
 }
 let note='Other pinned days stay fixed.'
 if(keep&&skip){
  const delta=keep.weight-skip.weight, change=keep.ids.length-skip.ids.length
  note=`Keeping the ${esc(selected.name.toLowerCase())} ${delta===0?'weighs the same':(delta>0?'adds ':'saves ')+grams(Math.abs(delta))}${change?', with '+Math.abs(change)+(change>0?' more':' fewer')+' piece'+(Math.abs(change)===1?'':'s'):''}.`
 }
 open('Compare plans',`<p>Day ${index+1} · ${day().event} · ${day().temp}°C &nbsp; / &nbsp; Whole trip totals</p>
 <div class="decision">${card(keep,'Keep this look','keep')}${card(skip,'Best alternative','alternative')}</div>
 <p class="verdict">${note}</p>
 <small>Each plan covers the full trip with the fewest pieces, then the lowest weight. Clothsy AI previews are illustrative. Actual fit may vary.</small>`,true)
 if(skip)proposal=skip.schedule
}
function applyPlan(){
 previousPlan={days:trip.days,checked:[...trip.checked]}
 trip.days=proposal
 trip.checked=trip.checked.filter(id=>total().ids.includes(id))
 screen='list';finish();notify('Packing list updated')
}
function manage(){
 open('Edit pieces',`<p>Choose what the planner can pack and enter the actual weight of each piece in grams. Uncheck anything you do not own.</p>
 <form id="pieces">${items.map(p=>`<div class="row"><input type="checkbox" name="include" value="${p.id}" aria-label="Include ${esc(p.name)}" ${p.excluded?'':'checked'}>
 <img alt="" src="${p.img}"><b>${esc(p.name)}</b><input name="grams" type="number" required min="1" max="3000" value="${p.g}" aria-label="${esc(p.name)} weight in grams"></div>`).join('')}
 <p role="alert"></p><button class="primary full">Update wardrobe</button></form>`)
 $('#pieces').onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(e.target),ids=data.getAll('include').map(Number),weights=data.getAll('grams').map(Number)
  const conflict=trip.days.find(d=>d.locked&&!ids.includes(d.piece))
  if(!ids.length||conflict){
   $('#pieces [role=alert]').textContent=conflict?'Unpin the '+items[conflict.piece].name+' first.':'Include at least one piece.'
   return
  }
  items=items.map(p=>({...p,g:weights[p.id],excluded:!ids.includes(p.id)}))
  for(const d of trip.days)if(items[d.piece].excluded)d.piece=ids.find(id=>matches(items[id],d))??ids[0]
  trip.checked=trip.checked.filter(id=>ids.includes(id))
  previousPlan=null;finish();notify('Wardrobe updated')
 }
}
function showPlan(){
 proposal=optimize(trip.days,items)
 const rules='<p>Each look must suit the activity and temperature. Pinned looks stay put. Wear a piece at most twice, with a day off between wears.</p>'
 if(!proposal){
  const gaps=trip.days.flatMap((d,i)=>items.some(p=>!p.excluded&&matches(p,d)&&(!d.locked||d.piece===p.id))?[]:['Day '+(i+1)+' · '+d.event+' · '+d.temp+'°C'])
  return open('No matching capsule',rules+'<p>'+(gaps.length?gaps.join('<br>'):'The available looks conflict with your pins or repeat limits.')+'</p><p>Unpin a look, add a piece or change the itinerary.</p>'+button('edit','Edit trip','primary'))
 }
 const a=total(),b=summary(proposal,items)
 const delta=a.weight-b.weight
 const dropped=a.ids.filter(id=>!b.ids.includes(id))
 open(delta>0?`Leave ${grams(delta)} at home`:delta<0?'Plan adds '+grams(-delta):'Best available plan',`<div class="summary">${a.ids.length} pieces · ${grams(a.weight)} ${icon('arrow-right')} ${b.ids.length} pieces · ${grams(b.weight)}</div>
 ${rules}<small>AI-generated previews · Actual fit may differ</small>${proposal.map((d,i)=>`<div class="row"><img src="${previewFor(d.piece)||items[d.piece].img}" alt="${previewFor(d.piece)?'AI-generated try-on':''}"><div>Day ${i+1} · ${d.event}<small>${d.temp}°C · ${d.locked?'Pinned':d.piece===trip.days[i].piece?'Unchanged':'Swap'}</small></div><b>${esc(items[d.piece].name)}</b></div>`).join('')}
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
  previousPlan=null;trip.city=data.get('city').trim()||trip.city
  trip.start=data.get('start')
  trip.days=data.getAll('event').map((event,i)=>({...trip.days[i]||{piece:items.find(p=>!p.excluded).id,locked:false},event,temp:+data.getAll('temp')[i]}))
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
 for(const quality of [.89,.78,.65,.5]){
  const url=canvas.toDataURL('image/jpeg',quality)
  if(url.length<=2000000)return url
 }
 throw Error('Please use a smaller photo.')
}
function upload(isPhoto){
 if(isPhoto&&!live)return open('Try on your photo',`<p>Choose Mira or Elle in the preview to see six saved Clothsy AI looks on each synthetic adult model.</p><p>Shared live fittings are unavailable. For new try-ons, run Carryon locally with a Clothsy key. Choose a front-facing photo, select a piece and confirm generation.</p><a class="primary" href="${repo}#live-try-ons" target="_blank" rel="noopener">Local setup ${icon('arrow-right')}</a>`)
 if(!isPhoto&&items.length===10)return open('Wardrobe full','<p>Use up to four personal garments in a tab. Reload to return to the six samples.</p>')
 open(isPhoto?'Your fitting photo':'Add a piece',`<form id="upload">
 <p>${isPhoto?'Use a clear front-facing photo of yourself, fully dressed. Adults only.':'Photograph one garment against a plain background. No people. Your piece and any plan using it last in this tab only.'}</p>
 <label>JPG or PNG · up to 10 MB<input type="file" accept="image/jpeg,image/png" required></label>
 ${isPhoto?'':`<label>Piece name<input required name="name" maxlength="26" placeholder="Cotton shirt"></label>
 <div class="pair"><label>Weight (g)<input required type="number" min="1" max="3000" name="weight" value="220"></label>
 <label>Comfort range<select name="range"><option value="10,20">Cool · 10–20°C</option><option value="15,25">Mild · 15–25°C</option><option value="20,35">Warm · 20–35°C</option></select></label></div>
 <fieldset><legend>Occasions</legend>${Object.keys(events).map(e=>`<label><input type="checkbox" name="event" value="${e}" ${day().event===e?'checked':''}>${e}</label>`).join('')}</fieldset>`}
 <label class="consent"><input type="checkbox" required>${isPhoto?'I am 18 or older and this is my own photo.':'I have permission to use this garment image.'}</label>
 <p>Your images stay in this tab until you approve sending them for a try-on. ${live?'':'Live fittings are unavailable. You can still plan with this piece.'}</p>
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
    previousPlan=null;items.push({id:items.length,name:data.get('name').trim()||'Custom garment',g:+data.get('weight'),tags:data.getAll('event'),min,max,img})
    if(!day().locked)day().piece=items.length-1
   }
   screen='planner';finish()
  }catch(err){alert.textContent=err.message;form.querySelector('button').disabled=false}
 }
}
function consent(){
 const original=models[model].portrait
 open('Generate a try-on',`<div class="pair compare"><img src="${person||original}" alt="Original"><img src="${current().img}" alt="Garment"></div>
 <p>Send these two images through ${local?'your local server':'Carryon on Vercel'} to Clothsy AI for one preview. A successful try-on uses ${local?'one credit':'one shared demo credit at no charge to you'}. Image IDs and result links last 24 hours. Actual fit may differ.</p>
 <form id="generate"><label class="consent"><input type="checkbox" required>I consent to processing these images. I have permission to use them and the subject is an adult.</label>
 <button class="primary full">Generate with Clothsy AI</button></form>`)
 $('#generate').onsubmit=async e=>{
  e.preventDefault()
  if(busy)return
  busy=true
  const p=current()
  const start=Date.now()
  dialog.innerHTML='<h2 id="title">Fitting your look…</h2><p role="status">Clothsy AI is working on your '+esc(p.name)+'. This can take a minute.</p><progress aria-label="Generating preview"></progress><p id="elapsed">0 seconds elapsed</p>'
  const interval=setInterval(()=>{if($('#elapsed'))$('#elapsed').textContent=Math.floor((Date.now()-start)/1000)+' seconds elapsed'},1000)
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true,person:person||models[model].id,garment:p.id<pieces.length?p.id:p.img})})
   if(res.status===402)live=false
   const data=await res.json().catch(()=>({error:'Connection interrupted. Check your network and try again.'}))
   if(!res.ok)throw Error(data.error||'This look could not be generated.')
   const loaded=new Image()
   loaded.src=data.url
   await loaded.decode()
   results.set(p.id,{url:data.url,expires:Date.now()+23*3600000})
   finish();notify('Clothsy AI preview ready in '+Math.ceil((Date.now()-start)/1000)+' s')
  }catch(err){render();open('Fitting interrupted',`<p>${esc(err.message)}</p>${live?button('try','Review and retry','primary'):button('clear','Return to saved looks','primary')}`)}
  finally{clearInterval(interval);busy=false}
 }
}
dialog.oncancel=e=>{if(busy)e.preventDefault();else dialog.replaceChildren()}
function finish(){
 dialog.close();dialog.replaceChildren();before=false
 save();render()
}
function cycle(step){
 const list=items.filter(p=>!p.excluded)
 const i=list.findIndex(p=>p.id===current().id)
 choose(list[(i+step+list.length)%list.length].id)
}
function choose(id){
 if(day().locked)return notify('Unpin this look to change it.')
 if(items[id].excluded)return notify('Include this piece in Edit pieces first.')
 previousPlan=null;day().piece=id;screen='planner';finish();if(innerWidth<=900) $('.visual').scrollIntoView({block:'nearest'})
}
function download(){
 const list=total().ids.map(id=>(trip.checked.includes(id)?'[x] ':'[ ] ')+items[id].name+' · '+items[id].g+' g · Day '+worn(id).join(' & '))
 const schedule=trip.days.map((d,i)=>date(i)+' · '+d.event+' · '+d.temp+'°C · '+items[d.piece].name)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([['Carryon · '+trip.city+' · '+trip.start, ...schedule,'','Packing list · '+grams(total().weight),...list,'','Remember your base layers, bottoms, shoes and essentials.'].join('\n')],{type:'text/plain'}))
 a.download='Carryon-packing-list.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
const actions={
 model:selectModel,compare,manage,alternative:applyPlan,
 keep:()=>{day().locked=true;previousPlan=null;finish();notify('Look pinned · Pack lighter to plan the trip')},
 undo:()=>{if(previousPlan){Object.assign(trip,previousPlan);previousPlan=null;actions.planner()}},
 visual:async()=>{try{const {packingCard}=await import('./card.js');await packingCard(trip,items,date)}catch{notify('Could not make the card. Download the text list instead.')}},
 close:()=>{dialog.close();dialog.replaceChildren()},
 planner:()=>{screen='planner';finish()},list:()=>{screen='list';finish()},
 edit,day:i=>{index=i;finish()},piece:choose,show:id=>{index=trip.days.findIndex(d=>d.piece===id);finish()},
 next:()=>cycle(1),prev:()=>cycle(-1),
 lock:()=>{previousPlan=null;day().locked=!day().locked;finish()},before:()=>{before=!before;render()},
 optimize:showPlan,apply:applyPlan,
 zoom:()=>open(before?'Original':esc(current().name),`<img class="enlarged" alt="${esc($('.model').alt)}" src="${$('.model').src}"><p>${$('.credit').textContent}</p>${live&&!results.has(current().id)?button('try',icon('sparkles')+' Generate live try-on','primary full'):''}`,true),
 add:()=>upload(false),photo:()=>upload(true),try:consent,clear:()=>selectModel(model),
 export:download,reset:()=>{previousPlan=null;trip=initial();items=[...pieces];index=0;screen='planner';sampleResults.forEach(map=>map.clear());selectModel(0)},
 help:()=>open('How Carryon works',`<h3>Plan one key piece per day</h3><p>Edit Lisbon to change your route, dates and expected temperatures. Pick a day, then a garment. Compare plans to see the difference with and without a piece. Pin a favorite to keep it.</p>
 <h3>Pack lighter</h3><p>Carryon finds the fewest pieces that cover your trip, then minimizes weight. Set activity tags, comfort ranges and weights when you add a piece. Sample values are estimates.</p>
 <h3>See it on</h3><p>Choose Mira or Elle to see the same garment on either synthetic adult model. All twelve saved looks were generated by Clothsy AI. Fit, color and drape may vary.</p><p>${live?'Clothsy AI is available. Use Try on me to choose your photo.':'Saved preview edition. Use the local build for personal photos.'}</p>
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
if(local||location.hostname==='aniketgrimdall-cell.github.io'||location.hostname.endsWith('.vercel.app')){
 fetch(local?'/api/status':hosted,{cache:'no-store'}).then(r=>r.json()).then(s=>{
   if(s.enabled){live=true;$('#photo').lastChild.textContent='Try on me';if(!busy&&!dialog.open)render()}
 }).catch(()=>{})
}
