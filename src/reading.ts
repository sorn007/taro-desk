import cardData from './cards.json'

export const topics = ['ภาพรวมชีวิต','การงาน','การเงิน','ความรัก'] as const
export const periods = ['สัปดาห์นี้','เดือนนี้','ปีนี้'] as const
export type Topic = typeof topics[number]
export type Period = typeof periods[number]
export const positions = ['ที่ผ่านมา','ตอนนี้','แนวโน้มข้างหน้า']
export const cards = cardData
export function periodRange(period:Period,now:Date){
 const y=now.getFullYear(), m=now.getMonth(), d=now.getDate()
 if(period==='เดือนนี้')return {start:new Date(y,m,1),end:new Date(y,m+1,0)}
 if(period==='ปีนี้')return {start:new Date(y,0,1),end:new Date(y,11,31)}
 const monday=d-(now.getDay()+6)%7
 return {start:new Date(y,m,monday),end:new Date(y,m,monday+6)}
}
export function readSpread(ids:number[],topic:Topic,period:Period){
 const details=ids.map((id,i)=>{
 const card=cards[id], theme=card.themes[topic]
 const text=[theme+'ในช่วงก่อนหน้าอาจยังมีผลต่อสิ่งที่คุณกำลังเผชิญ','ตอนนี้ลองให้ความสำคัญกับ'+theme,'ในช่วงที่เหลือของ'+period+' คุณอาจเห็นโอกาสสำหรับ'+theme][i]
 return {name:card.name,thai:card.thai,meaning:card.meaning,position:positions[i],text,id}
 })
 return {details,summary:details.map(d=>d.text).join(' ')}
}
export function createRound(random=Math.random){
  function shuffle(values:number[]){
   for(let i=values.length-1;i>0;i--){
     const j=Math.floor(random()*(i+1))
     ;[values[i],values[j]]=[values[j],values[i]]
   }
   return values
 }
 const deck=shuffle(cards.map((_,i)=>i))
 // For each timeline slot, store the index into the user's pick sequence.
 const slotOrder=shuffle([0,1,2])
const selected:number[]=[]
 return {slotOrder,pick(index:number){if(Number.isInteger(index)&&index>=0&&index<deck.length&&selected.length<3&&!selected.includes(index))selected.push(index);return [...selected]},
 reveal(){return selected.length===3?slotOrder.map(i=>deck[selected[i]]):null}}
}

