import {test,expect} from '@playwright/test'
for(const [width,height] of [[1440,920],[390,844],[1280,720],[1024,768]]){
 test('layout '+width,async({page})=>{
  await page.setViewportSize({width,height})
  page.on('pageerror',err=>{throw err})
  await page.goto('/')
  await page.evaluate(()=>document.fonts.ready)
  await expect(page.locator('.model')).toBeVisible()
  await page.screenshot({path:'test-results/'+width+'.jpg',fullPage:true,quality:93})
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(width)
  await page.getByText('Pack lighter').click()
  await expect(page.getByText('Leave 895 g at home')).toBeVisible({timeout:1000})
  await page.getByText('Use this plan').click()
  await expect(page.locator('progress')).toHaveAttribute('max','3')
 })
}
