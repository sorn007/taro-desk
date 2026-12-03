import Dexie, { type Table } from 'dexie'
import { type Period,type Topic,readSpread } from './reading'
export type Entry={id:string,time:string,range:string,topic:Topic,period:Period,reading:ReturnType<typeof readSpread>}
type Row={id:string,v:1,keyId:string,iv:Uint8Array<ArrayBuffer>,cipher:ArrayBuffer}
class Vault extends Dexie{
 keys!:Table<{id:string,key:CryptoKey},string>
 readings!:Table<Row,string>
 constructor(){super('TarotBooth');this.version(1).stores({keys:'id',readings:'id'})}
}
const db=new Vault()
async function keyForSave(){
 const stored=await db.keys.toCollection().first()
 if(stored)return stored
 const candidate=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 return db.transaction('rw',db.keys,db.readings,async()=>{
 const existing=await db.keys.toCollection().first()
 if(existing)return existing
 const created={id:crypto.randomUUID(),key:candidate}
 await db.keys.add(created);return created
 })
}
const bytes=(s:string)=>new TextEncoder().encode(s)
export async function saveEntry(entry:Entry){
 const key=await keyForSave(), iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes('1/'+entry.id)},key.key,bytes(JSON.stringify(entry)))
 await db.readings.put({id:entry.id,v:1,keyId:key.id,iv,cipher})
}
export async function loadHistory(){
 const rows=await db.readings.toArray()
 const entries:Entry[]=[];let unreadable=0
 for(const row of rows){try{
 const stored=await db.keys.get(row.keyId)
 if(!stored||row.v!==1)throw Error()
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:bytes('1/'+row.id)},stored.key,row.cipher)
 entries.push(JSON.parse(new TextDecoder().decode(plain)))
 }catch{unreadable++}}
 return {entries:entries.sort((a,b)=>b.time.localeCompare(a.time)),unreadable}
}

