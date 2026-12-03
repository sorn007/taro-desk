import { expect, test } from 'vitest'
import { cards, periodRange, topics, readSpread, createRound } from '../src/reading'
test('local calendar boundaries',()=>{
 expect(periodRange('สัปดาห์นี้',new Date(2027,0,1)).start.getDate()).toBe(28)
 expect(periodRange('เดือนนี้',new Date(2028,1,1)).end.getDate()).toBe(29)
})
test('full deck, meaningful readings and safe selection',()=>{
 expect(new Set(cards.map(c=>c.name)).size).toBe(22)
 for(const topic of topics) for(let i=0;i<22;i++){
 const result=readSpread([i,(i+1)%22,(i+2)%22],topic,'ปีนี้')
 expect(result.details).toHaveLength(3)
 expect(result.summary).toContain('ปีนี้')
 }
 const r=createRound(); expect(r.reveal()).toBeNull()
 r.pick(1);r.pick(1);r.pick(2);expect(r.reveal()).toBeNull()
 r.pick(3);r.pick(4);expect(new Set(r.reveal()).size).toBe(3)
})
test('slots and reveal agree for a shuffled timeline',()=>{
 const round=createRound(()=>0)
 expect(round.slotOrder).toEqual([1,2,0])
 for(const i of [0,1,2])round.pick(i)
 expect(round.reveal()).toEqual([2,3,1])
 expect(round.reveal()).toEqual([2,3,1])
})
test('each card has a distinct example for every topic',()=>{
 for(const card of cards){
 const examples=topics.map(topic=>card.research.examples[topic])
 expect(examples.every(Boolean)).toBe(true)
 expect(new Set(examples).size).toBe(4)
 }
})
