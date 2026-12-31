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

for(const width of [1440,390]){
 test('model choice, all outfits, pins and comparison at '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:920})
  await page.goto('/?model=elle')
  const photo=page.locator('.model')
  const select=name=>page.getByRole('button',{name:'Preview on '+name}).click()
  const check=async path=>{
   await expect(photo).toHaveAttribute('src','assets/'+path+'.jpg')
   await photo.evaluate(img=>img.decode())
  }
  await check('elle-look0')
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:'test-results/elle-'+width+'.jpg',fullPage:true,quality:94})
  for(let i=0;i<6;i++){
   await page.locator('.card').nth(i).click()
   await check('elle-look'+i)
  }
  await page.getByText('Dinner',{exact:true}).click()
  await page.getByText('Pin look',{exact:true}).click()
  await select('Mira')
  await check('look3')
  await expect(page.getByText('Pinned',{exact:true})).toBeVisible()
  await select('Elle')
  await check('elle-look3')
  await page.getByRole('button',{name:'Show original'}).click()
  await check('elle')
  await page.goto('/')
  // The last card in the loop replaced day one's jacket with the vest.
  await check('elle-look5')
  await select('Mira')
  await check('look5')
 })
}
