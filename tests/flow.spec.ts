import {test,expect} from '@playwright/test'
import {topics,periods} from '../src/reading'
for(const topic of topics)for(const period of periods)test(topic+period,async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:period,exact:true}).click()
 await page.getByRole('button',{name:topic,exact:false}).click()
 await page.getByRole('button',{name:/ไปที่โต๊ะ/}).click()
 const reveal=page.getByRole('button',{name:'เปิดไพ่พร้อมกัน'})
 await expect(reveal).toBeDisabled()
 for(let i=1;i<=3;i++)await page.getByRole('button',{name:'เลือกไพ่ใบที่ '+i,exact:true}).press('Enter')
 await reveal.click();await expect(page.getByRole('heading',{name:topic+period})).toBeVisible()
 await expect(page.locator('details')).toHaveCount(3)
 await page.getByRole('button',{name:'บันทึกคำอ่าน'}).click()
 await expect(page.getByText('เก็บคำอ่านในเครื่องนี้แล้ว')).toBeVisible()
 await page.reload();await page.getByRole('button',{name:/สมุดบันทึก/}).click()
 await page.locator('.record').click();await expect(page.getByRole('heading',{name:'ภาพรวม',exact:true})).toBeVisible()
})
