'use client'
import {useEffect,useState,useRef} from 'react'
import {motion,MotionConfig,useReducedMotion} from 'motion/react'
import englishCards from './cards.en.json'
import Booth from './Booth'
import {cards,periods,topics,positions,periodRange,readSpread,createRound,type Topic,type Period} from './reading'
import {loadHistory,saveEntry,type Entry} from './vault'
const fmt=new Intl.DateTimeFormat('th-TH',{day:'numeric',month:'short',year:'numeric'})
function dates(p:Period,now:Date){const {start,end}=periodRange(p,now);return fmt.format(start)+' – '+fmt.format(end)}
const labels: Record<string,string> = {
  "ภาพรวมชีวิต": "Life",
  "การงาน": "Career",
  "การเงิน": "Money",
  "ความรัก": "Love",
  "สัปดาห์นี้": "This week",
  "เดือนนี้": "This month",
  "ปีนี้": "This year",
  "ที่ผ่านมา": "Past",
  "ตอนนี้": "Present",
  "แนวโน้มข้างหน้า": "Outlook",
  "ม่านจันทร์": "Moonveil",
  "สมุดบันทึก": "Journal",
  "เปิดไพ่สามใบ": "Three-card spread",
  "ซุ้มไพ่ทาโร่": "Tarot booth",
  "เลือกช่วงเวลาและเรื่องที่อยู่ในใจ แล้วให้ไพ่สามใบเล่าเรื่องของคุณ": "Choose a time frame and a question for your three-card reading.",
  "ช่วงเวลาที่อยากรู้": "Time frame",
  "เรื่องที่อยากถาม": "Topic",
  "ไปที่โต๊ะเลือกไพ่": "Choose your cards",
  "โต๊ะเลือกไพ่": "The card table",
  "แตะไพ่ทีละใบ ระบบจะสุ่มวางในสามตำแหน่งเวลา แล้วให้คุณเปิดพร้อมกัน": "Pick three cards. Each takes a random place on your timeline, then all three turn over together.",
  "เลือกไพ่ใบที่ ": "Select card ",
  "เลือกแล้ว": "Selected",
  "เปิดไพ่พร้อมกัน": "Reveal the cards",
  "คำอ่านสามใบ": "Your three-card reading",
  "ภาพรวม": "Overview",
  "ตัวอย่างเหตุการณ์สมมติ": "Illustrative example",
  "อ่านต้นฉบับภาษาอังกฤษ": "Read the English source",
  "บันทึกแล้ว": "Saved",
  "บันทึกคำอ่าน": "Save reading",
  "เปิดไพ่รอบใหม่": "Start another reading",
  "เก็บไว้ในเครื่องนี้": "Stored on this device",
  "ยังไม่มีคำอ่านที่บันทึกไว้": "No saved readings yet.",
  "กำลังเปิดสมุด…": "Opening journal…",
  "กลับไปที่ซุ้ม": "Return to the booth",
  "บางรายการเปิดอ่านไม่ได้ โปรดใช้โปรไฟล์เดิม": "Some entries could not be opened. Use the original browser profile.",
  "เปิดสมุดบันทึกไม่ได้ กรุณาลองอีกครั้ง": "Could not open the journal. Please try again.",
  "เก็บคำอ่านในเครื่องนี้แล้ว": "Reading saved on this device.",
  "บันทึกไม่สำเร็จ คุณยังอ่านผลรอบนี้ได้": "Could not save. You can still read this spread."
}
const english: Record<string,typeof englishCards['The Fool']> = englishCards
function englishRange(range:string){
 const months = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."]
 const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
 return range.replace(/(\d+) (\S+) (\d{4})/g,(original,day,month,year)=>{
   const i=months.indexOf(month)
   return i<0?original:day+' '+names[i]+' '+(Number(year)-543)
 })
}
export default function TarotBooth(){
 const [en,setEn]=useState(false)
 useEffect(()=>{try{setEn(localStorage.getItem('booth-language')==='en')}catch{}},[])
 useEffect(()=>{document.documentElement.lang=en?'en':'th';document.title=en?'Moonveil · Tarot booth':'ม่านจันทร์ · ซุ้มไพ่ทาโร่'},[en])
 function toggleLanguage(){setEn(!en);try{localStorage.setItem('booth-language',en?'th':'en')}catch{}}
 const t=(value:string)=>en?(labels[value]??value):value
 const rangeLabel=(value:string)=>en?englishRange(value):value
 const title=(topic:Topic,period:Period)=>en?t(topic)+' · '+t(period):topic+period
 const [screen,show]=useState<'setup'|'draw'|'result'|'history'>('setup')
 const [period,setPeriod]=useState<Period>('สัปดาห์นี้'),[topic,setTopic]=useState<Topic>('ภาพรวมชีวิต')
 const [today,setToday]=useState<Date|null>(null),[picked,pick]=useState<number[]>([])
 const round=useRef<ReturnType<typeof createRound>|null>(null), heading=useRef<HTMLHeadingElement>(null)
 const [entry,setEntry]=useState<Entry|null>(null),[saved,setSaved]=useState(false),[saving,setSaving]=useState(false)
 const [entries,setEntries]=useState<Entry[]>([]),[note,message]=useState(''),[ready,setReady]=useState(false)
 const reduced=useReducedMotion()
 useEffect(()=>{setToday(new Date())},[])
 useEffect(()=>{if(screen!=='setup')heading.current?.focus()},[screen])
 useEffect(()=>{if(screen!=='history')return;let active=true;loadHistory().then(r=>{if(active){setEntries(r.entries);message(r.unreadable?'บางรายการเปิดอ่านไม่ได้ โปรดใช้โปรไฟล์เดิม':'');setReady(true)}}).catch(()=>{if(active)message('เปิดสมุดบันทึกไม่ได้ กรุณาลองอีกครั้ง')});return()=>{active=false}},[screen])
 function setup(){show('setup');message('');setToday(new Date())}
 function start(){round.current=createRound();pick([]);setEntry(null);setSaved(false);message('');show('draw')}
 function reveal(){const ids=round.current?.reveal();if(!ids||!today)return;setEntry({id:crypto.randomUUID(),time:new Date().toISOString(),range:dates(period,today),topic,period,reading:readSpread(ids,topic,period)});show('result')}
 const activeEntry=useRef<string|null>(null);activeEntry.current=screen==='result'&&entry?entry.id:null
 async function save(){if(!entry||saving)return;setSaving(true);try{await saveEntry(entry);if(activeEntry.current!==entry.id)return;setSaved(true);message('เก็บคำอ่านในเครื่องนี้แล้ว')}catch{if(activeEntry.current===entry.id)message('บันทึกไม่สำเร็จ คุณยังอ่านผลรอบนี้ได้')}finally{setSaving(false)}}
 function history(){if(screen==='history')return;setReady(false);message('');show('history')}
 function englishText(d:Entry['reading']['details'][number]){
   if(!entry)return ''
   const theme=english[d.name].topics[entry.topic].theme
   if(d.position===positions[0])return 'A past experience with '+theme+' may still be shaping your situation.'
   if(d.position===positions[1])return 'Right now, pay attention to '+theme+'.'
   return 'Over the rest of '+t(entry.period).toLowerCase()+', look for opportunities for '+theme+'.'
 }
 return <MotionConfig reducedMotion="user"><div className={'shell '+screen}><header><button className="brand" onClick={setup}><span>☾</span> {t('ม่านจันทร์')}</button><nav><button className="history" onClick={toggleLanguage} lang={en?'th':'en'}>{en?'ไทย':'English'}</button><button className="history" onClick={history}>☷　{t('สมุดบันทึก')}</button></nav></header>
 <main><aside><div className="frame"><Booth english={en}/></div><div className="caption"><i/> ✦ <i/></div></aside>
 <section className="panel" key={screen}>
 {screen==='setup'?<><p className="eyebrow">✧　{t('เปิดไพ่สามใบ')}</p><h1>{t('ซุ้มไพ่ทาโร่')}</h1><p className="intro">{t('เลือกช่วงเวลาและเรื่องที่อยู่ในใจ แล้วให้ไพ่สามใบเล่าเรื่องของคุณ')}</p>
 <fieldset><legend>{t('ช่วงเวลาที่อยากรู้')}</legend><div className="choices">{periods.map(p=><button key={p} aria-pressed={p===period} onClick={()=>setPeriod(p)}>{t(p)}</button>)}</div></fieldset>
 <fieldset><legend>{t('เรื่องที่อยากถาม')}</legend><div className="choices topics">{topics.map((item,i)=><button key={item} aria-pressed={item===topic} onClick={()=>setTopic(item)}><span aria-hidden>{['✦','♜','◈','♡'][i]}</span> {t(item)}</button>)}</div></fieldset>
 <p className="range">{today&&rangeLabel(dates(period,today))}</p><button className="primary" onClick={start}>{t('ไปที่โต๊ะเลือกไพ่')}　→</button></>:
 screen==='draw'?<><p className="eyebrow">✧　{t('โต๊ะเลือกไพ่')}</p><h1 tabIndex={-1} ref={heading}>{title(topic,period)}</h1><p className="intro">{t('แตะไพ่ทีละใบ ระบบจะสุ่มวางในสามตำแหน่งเวลา แล้วให้คุณเปิดพร้อมกัน')}</p><div className="slots">{positions.map((p,i)=><div key={p}>{picked[round.current!.slotOrder[i]]!==undefined?<motion.b layoutId={'card'+picked[round.current!.slotOrder[i]]}>✧</motion.b>:<b className="empty">◇</b>}<small>{t(p)}</small></div>)}</div>
 <div className="deck">{Array.from({length:22},(_,i)=><button key={i} aria-label={t('เลือกไพ่ใบที่ ')+(i+1)} disabled={picked.includes(i)||picked.length===3} onClick={()=>pick(round.current!.pick(i))}>{!picked.includes(i)&&<motion.b layoutId={'card'+i}>✧</motion.b>}</button>)}</div><p className="range" role="status">{t('เลือกแล้ว')} {picked.length} / 3 {en?'cards':'ใบ'}</p><button className="primary" disabled={picked.length<3} onClick={reveal}>{t('เปิดไพ่พร้อมกัน')}</button></>:
 screen==='result'&&entry?<><p className="eyebrow">✧　{t('คำอ่านสามใบ')}</p><h1 ref={heading} tabIndex={-1}>{title(entry.topic,entry.period)}</h1><p className="range">{rangeLabel(entry.range)}</p><div className="faces">{entry.reading.details.map(d=><motion.div key={d.id} initial={reduced?false:{rotateY:90}} animate={{rotateY:0}} transition={{duration:.55}}><small>{t(d.position)}</small><strong>{['☾','✶','☉','◇','♢'][d.id%5]}</strong>{en?d.name:d.thai}</motion.div>)}</div><motion.div initial={reduced?false:{opacity:0}} animate={{opacity:1}} transition={{delay:reduced?0:.55}}><h2>{t('ภาพรวม')}</h2><p>{en?entry.reading.details.map(englishText).join(' '):entry.reading.summary}</p>{entry.reading.details.map(d=><details key={d.id}><summary>{t(d.position)} · {en?d.name:d.thai}</summary><p>{en?english[d.name].meaning+' — '+englishText(d):d.name+' สื่อถึง'+d.meaning+' — '+d.text}</p><p>{en?english[d.name].description:cards[d.id].research.description}</p><p><strong>{t('ตัวอย่างเหตุการณ์สมมติ')}</strong> · {en?english[d.name].topics[entry.topic].example:cards[d.id].research.examples[entry.topic]}</p><p><a href={cards[d.id].research.sourceUrl} target="_blank" rel="noreferrer">{t('อ่านต้นฉบับภาษาอังกฤษ')} · {d.name}</a></p></details>)}</motion.div><div className="actions"><button disabled={saved||saving} onClick={save}>{saved?t('บันทึกแล้ว'):t('บันทึกคำอ่าน')}</button><button onClick={setup}>{t('เปิดไพ่รอบใหม่')}</button></div></>:
 <><p className="eyebrow">✧　{t('เก็บไว้ในเครื่องนี้')}</p><h1 ref={heading} tabIndex={-1}>{t('สมุดบันทึก')}</h1>{ready&&!entries.length?<p>{t('ยังไม่มีคำอ่านที่บันทึกไว้')}</p>:!ready&&!note?<p>{t('กำลังเปิดสมุด…')}</p>:null}{entries.map(e=><button className="record" key={e.id} onClick={()=>{setEntry(e);setSaved(true);message('');show('result')}}>{t(e.topic)} · {t(e.period)}<small>{rangeLabel(e.range)}　→</small></button>)}<button className="primary" onClick={setup}>{t('กลับไปที่ซุ้ม')}</button></>}
 <p role="status">{t(note)}</p></section></main></div></MotionConfig>}



