import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'tests',testMatch:'**/*.spec.ts',use:{channel:'msedge',baseURL:'http://localhost:3107',viewport:{width:360,height:800}},webServer:{command:'npm run start -- -p 3107',url:'http://localhost:3107',reuseExistingServer:true}})
