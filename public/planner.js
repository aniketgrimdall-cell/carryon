export const events = {
  'City walk':'footprints', Gallery:'landmark', Coast:'waves', Dinner:'utensils', Market:'shopping-basket', Work:'briefcase-business', Transit:'plane'
}
export const pieces = [
  ['Chore jacket',520,10,20,'City walk|Gallery|Transit|Market'],
  ['Breton stripe',270,15,22,'City walk|Gallery|Market|Coast|Transit'],
  ['Linen shirt',185,18,32,'City walk|Dinner|Market|Work|Coast|Transit'],
  ['Midi dress',340,18,29,'Gallery|Dinner|Work'],
  ['Knit polo',240,18,26,'Market|City walk|Coast|Gallery|Transit'],
  ['Linen vest',205,19,30,'Dinner|Gallery|Work|City walk']
].map(([name,g,min,max,tags],id)=>({id,name,g,min,max,tags:tags.split('|'),img:'assets/'+id+'.jpg'}))

export function initial(){
  return {city:'Lisbon',start:'2027-05-12',days:['City walk','Gallery','Coast','Dinner','Market'].map((event,i)=>({
    event,temp:[16,21,24,20,23][i],piece:i,locked:false
  })),checked:[]}
}
export function matches(p,d){
  return p.tags.includes(d.event) && p.min<=d.temp && d.temp<=p.max
}
export function summary(days,items){
  const ids=[...new Set(days.map(d=>d.piece))]
  return {ids,weight:ids.reduce((g,id)=>g+items[id].g,0)}
}
// State contains everything a suffix can depend on. Base-3 digits encode wear counts.
export function optimize(days,items){
  const options=days.map(d=>items.filter(p=>!p.excluded&&matches(p,d)&&(!d.locked||p.id===d.piece)))
  const memo=new Map()
  function visit(day,used,last){
    if(day===days.length)return {cost:0,ids:[]}
    const key=used*16+last+1
    if(memo.has(key))return memo.get(key)
    let best=null
    for(const p of options[day]){
      const step=3**p.id, count=Math.floor(used/step)%3
      if(last===p.id||count>=2) continue
      const next=visit(day+1,used+step,p.id)
      if(!next)continue
      // At most 7 pieces of 3000 g. One fewer piece beats every weight saving.
      const cost=next.cost+(count?0:250000+p.g*10)+(days[day].piece===p.id?0:1)
      if(!best||cost<best.cost)best={cost,ids:[p.id,...next.ids]}
    }
    memo.set(key,best)
    return best
  }
  const solution=visit(0,0,-1)
  return solution?days.map((d,i)=>({...d,piece:solution.ids[i]})):null
}

// Force today's pick, then remove it from the whole bag. Preserve every other pin.
export function comparePlans(days,items,index){
 const id=days[index].piece
 const plan=keep=>optimize(days.map((day,i)=>i===index?{...day,locked:keep}:day),
   keep?items:items.filter(p=>p.id!==id))
 const describe=schedule=>{
  if(!schedule)return null
  const piece=schedule[index].piece
  return {...summary(schedule,items),schedule,piece,
   wears:schedule.flatMap((day,i)=>day.piece===piece?[i+1]:[])}
 }
 return {keep:describe(plan(true)),skip:describe(plan(false))}
}
