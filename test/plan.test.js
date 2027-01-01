import test from 'node:test'
import assert from 'node:assert/strict'
import {initial, matches, optimize, pieces,summary,events} from '../public/planner.js'

test('Lisbon reduces five items to three and saves 895 grams',()=>{
 const {days}=initial()
 const plan=optimize(days,pieces)
 assert.deepEqual(summary(plan,pieces),{ids:[1,5,2],weight:660})
 assert.equal(summary(days,pieces).weight,1555)
 assert.equal(plan.every(d=>matches(pieces[d.piece],d)),true)
})
test('pins bind and infeasible trips get no proposal',()=>{
 const {days}=initial()
 days[3].locked=true
 assert.equal(optimize(days,pieces)[3].piece,3)
 assert.equal(optimize([days[3],days[3]],pieces),null)
 days[3].temp=0
 assert.equal(optimize(days,pieces),null)
})
// Independent enumeration of all schedules on small itineraries.
function rank(plan,days){
 if(!plan)return Infinity
 const ids=Array.from(new Set(plan.map(d=>d.piece)))
 return ids.length*100000+ids.reduce((n,i)=>n+10*pieces[i].g,0)+plan.filter((d,i)=>d.piece!==days[i].piece).length
}
function exhaustive(days,plan=[]){
 if(plan.length===days.length)return rank(plan,days)
 const d=days[plan.length]
 const choices=pieces.filter(p=>matches(p,d)&&(!d.locked||p.id===d.piece)&&plan.at(-1)?.piece!==p.id&&plan.filter(a=>a.piece===p.id).length<2)
 return Math.min(...choices.map(p=>exhaustive(days,[...plan,{...d,piece:p.id}])))
}
test('planner agrees with exhaustive search on 250 generated trips',()=>{
 let seed=19
 const choose=n=>(seed=seed*16807%2147483647)%n
 for(let i=0;i<250;i++){
  const days=Array.from({length:1+choose(7)},()=>({temp:14+choose(13),event:Object.keys(events)[choose(7)],piece:choose(6),locked:choose(12)===0}))
  assert.equal(rank(optimize(days,pieces),days),exhaustive(days))
 }
})

test('the dress adds 135 g and serves the gallery and dinner',async()=>{
 const {comparePlans}=await import('../public/planner.js')
 const {days}=initial(),copy=structuredClone(days)
 const {keep,skip}=comparePlans(days,pieces,3)
 assert.equal(keep.weight-skip.weight,135)
 assert.deepEqual(keep.wears,[2,4])
 assert.deepEqual(skip.wears,[2,4])
 assert.equal(skip.piece,5)
 assert.equal(skip.ids.includes(3),false)
 assert.deepEqual(days,copy)
 days[1].piece=3;days[1].locked=true
 assert.equal(comparePlans(days,pieces,3).skip,null)
 assert.equal(comparePlans(days,pieces.map(p=>({...p,excluded:p.id===3})),3).keep,null)
})
