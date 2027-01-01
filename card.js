import {summary} from './planner.js'

// Use garment thumbnails only. No portrait, signed URL or live result leaves the tab.
export async function packingCard(trip,items,date){
 await document.fonts.ready
 const {ids,weight}=summary(trip.days,items)
 const images=new Map()
 await Promise.all(ids.map(async id=>{
  const img=new Image()
  img.src=items[id].img
  await img.decode()
  images.set(id,img)
 }))
 const canvas=document.createElement('canvas')
 canvas.width=1080
 canvas.height=510+ids.length*158+trip.days.length*78
 const ctx=canvas.getContext('2d')
 const ink='#29251f',accent='#b83d21',grey='#666155'
 ctx.fillStyle='#fcfbf8'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 function label(text,x,y,width,font='500 30px DM',color=ink){
  ctx.fillStyle=color;ctx.font=font
  let value=String(text)
  if(ctx.measureText(value).width>width){
   while(value&&ctx.measureText(value+'…').width>width)value=value.slice(0,-1)
   value+='…'
  }
  ctx.fillText(value,x,y)
 }
 function rule(y){ctx.fillStyle='#ded8cc';ctx.fillRect(64,y,952,2)}
 label('Carryon',64,92,630,'62px Instrument')
 label('PACKING LIST',810,86,206,'700 27px DM',accent)
 rule(125)
 label(trip.city,64,236,650,'110px Instrument')
 label(weight+' g',777,200,240,'650 44px DM',accent)
 label(ids.length+' pieces',777,240,240,'500 28px DM',grey)
 label(trip.start.slice(0,4)+'  /  '+date(0)+' – '+date(trip.days.length-1),66,293,900,'500 30px DM',grey)
 let y=326
 for(const id of ids){
  const img=images.get(id),size=130/Math.max(img.width,img.height)
  rule(y)
  ctx.drawImage(img,133-img.width*size/2,y+78-img.height*size/2,img.width*size,img.height*size)
  label(items[id].name,240,y+69,535,'600 37px DM')
  const days=trip.days.flatMap((d,i)=>d.piece===id?[i+1]:[])
  label('Day '+days.join(' · '),240,y+116,520,'500 28px DM',grey)
  label(items[id].g+' g',777,y+90,166)
  ctx.lineWidth=3;ctx.strokeStyle=accent;ctx.strokeRect(960,y+52,48,48)
  if(trip.checked.includes(id)){
   ctx.beginPath();ctx.moveTo(970,y+75);ctx.lineTo(981,y+88);ctx.lineTo(999,y+64);ctx.stroke()
  }
  y+=158
 }
 rule(y)
 label('WHAT TO WEAR',64,y+66,800,'700 26px DM',accent)
 y+=86
 trip.days.forEach((d,i)=>{
  label(date(i),64,y+50,145,'600 30px DM')
  label(d.event+' · '+d.temp+'°C',240,y+50,330,'500 30px DM',grey)
  label(items[d.piece].name,605,y+50,415)
  y+=78
 })
 rule(y+10)
 label('Add your base layers, bottoms, shoes and essentials separately.',64,y+64,950,'450 26px DM',grey)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download='Carryon-'+trip.start+'.png'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
