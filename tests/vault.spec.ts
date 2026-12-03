import {test,expect,chromium,type Page} from '@playwright/test'
async function openReading(page:Page){
 await page.goto('http://localhost:3107')
 await page.getByRole('button',{name:/ไปที่โต๊ะ/}).click()
 for(let i=1;i<=3;i++)await page.getByRole('button',{name:'เลือกไพ่ใบที่ '+i,exact:true}).click()
 await page.getByRole('button',{name:'เปิดไพ่พร้อมกัน'}).click()
}
test('two tabs, encrypted records and automatic reopening after browser restart',async({},info)=>{
 const path=info.outputPath('profile')
 const launch=()=>chromium.launchPersistentContext(path,{channel:'msedge',headless:true,reducedMotion:'reduce'})
 let context=await launch()
 try{
 const a=await context.newPage(),b=await context.newPage()
 await Promise.all([openReading(a),openReading(b)])
 await Promise.all([a,b].map(async p=>{await p.getByRole('button',{name:'บันทึกคำอ่าน'}).click();await expect(p.getByText('เก็บคำอ่านในเครื่องนี้แล้ว')).toBeVisible()}))
 const raw=await a.evaluate(async()=>{
 const db=await new Promise<IDBDatabase>(resolve=>{const r=indexedDB.open('TarotBooth');r.onsuccess=()=>resolve(r.result)})
 const rows=await new Promise<any[]>(resolve=>{const r=db.transaction('readings').objectStore('readings').getAll();r.onsuccess=()=>resolve(r.result)})
 db.close();return rows.map(row=>({iv:Array.from(row.iv),fields:Object.keys(row).sort(),size:row.cipher.byteLength}))
 })
 expect(raw).toHaveLength(2);expect(raw[0].iv).not.toEqual(raw[1].iv);expect(raw[0].fields).toEqual(['cipher','id','iv','keyId','v']);expect(raw[0].size).toBeGreaterThan(100)
 await context.close();context=await launch()
 const p=await context.newPage();await p.goto('http://localhost:3107');await p.getByRole('button',{name:/สมุดบันทึก/}).click();await expect(p.locator('.record')).toHaveCount(2)
 await p.evaluate(async()=>{
 const db=await new Promise<IDBDatabase>(resolve=>{const r=indexedDB.open('TarotBooth');r.onsuccess=()=>resolve(r.result)})
 await new Promise<void>(resolve=>{const tx=db.transaction('readings','readwrite'),s=tx.objectStore('readings'),r=s.openCursor();r.onsuccess=()=>{const c=r.result;if(c)c.update({...c.value,cipher:new ArrayBuffer(10)})};tx.oncomplete=()=>resolve()});db.close()
 })
 await p.reload();await p.getByRole('button',{name:/สมุดบันทึก/}).click();await expect(p.getByText(/บางรายการเปิดอ่านไม่ได้/)).toBeVisible();await expect(p.locator('.record')).toHaveCount(1)
 }finally{await context.close()}
})

