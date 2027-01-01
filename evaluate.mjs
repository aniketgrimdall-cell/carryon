// Recalculate every possible ordering of the five sample activities.
// Each day carries its temperature and initial garment with it.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {initial, pieces, optimize, matches, summary} from './public/planner.js'

function* orders(days) {
 if (!days.length) {yield []; return}
 for (const day of days) {
  for (const tail of orders(days.filter(x=>x!==day))) yield [day,...tail]
 }
}
const {days}=initial()
const baseline=summary(days,pieces)
for(const pin of [false,true]){
 const savings=[],counts={}
 for(const order of orders(days)){
  const trip=order.map(d=>({...d,locked:pin&&d.event==='Dinner'}))
  const plan=optimize(trip,pieces)
  assert.ok(plan)
  const used=new Map()
  for(const [i,day] of plan.entries()){
   assert.ok(matches(pieces[day.piece],day))
   assert.notEqual(plan[i-1]?.piece,day.piece)
   if(day.locked)assert.equal(day.piece,trip[i].piece)
   used.set(day.piece,1+(used.get(day.piece)||0))
   assert.ok(used.get(day.piece)<=2)
  }
  const {ids,weight}=summary(plan,pieces)
  savings.push(baseline.weight-weight)
  counts[ids.length]=(counts[ids.length]??0)+1
 }
 savings.sort((a,b)=>a-b)
 console.log({pinDinnerDress:pin,orderings:savings.length,pieceCounts:counts,minSavedGrams:savings[0],
  medianSavedGrams:(savings[59]+savings[60])/2,maxSavedGrams:savings.at(-1)})
}
for(const prefix of ['','elle-'])for(const piece of pieces){
 const bytes=await readFile('public/assets/'+prefix+'look'+piece.id+'.jpg')
 assert.ok(bytes.includes('Clothsy AI'))
 assert.ok(bytes.includes('compositeWithTrainedAlgorithmicMedia'))
}
console.log('Verified embedded Clothsy AI and IPTC labels in all 12 original preview files.')
