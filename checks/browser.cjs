const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')

async function check(browser, phone) {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: phone, reducedMotion: 'reduce'
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  page.setDefaultTimeout(45000)
  const click = async selector => {
    const button = page.locator(selector).first()
    if (phone) await button.tap()
    else await button.click()
  }
  const act = a => click('button[data-act="' + a + '"]')
  const wait = () => page.waitForFunction(() => document.querySelector('#wait')?.hidden)
  await page.goto('http://127.0.0.1:8188/')
  await act('start')
  await wait()
  await act('pause')
  assert.equal(await page.locator('.pin').count(), 15)
  for (const value of ['8','9','6']) await page.selectOption('#overlay',value)
  await click('.pin[data-act="area:4"]')
  await act('focusRegion')
  await click('.pin[data-act="area:0"]')
  await act('signals')
  await act('directive:2')
  assert.match(await page.locator('#signals').innerText(), /Repair/)
  await act('priority')
  await act('send:0')
  await act('track')
  assert.match(await page.locator('dialog .groupCard').last().innerText(), /Marrow.*Heart.*Forearm/)
  await click('dialog button[data-act^="follow:"]')
  await page.waitForSelector('#stopFollow:visible')
  await act('rate:20')
  await page.waitForSelector('#shell[data-view="tissue"]')
  await act('pause')
  await act('view:map')
  await wait()
  if (phone) await act('summary')
  await click(phone ? 'dialog [data-act="history"]' : '.feed [data-act="history"]')
  const readSave = () => page.evaluate(() => localStorage.getItem('immune-continuous-v3'))
  const before = await readSave()
  await act('compare')
  await page.waitForSelector('#decisionFrame .outcomes')
  await page.locator('#decisionTime').press('Home')
  assert.equal(await readSave(), before)
  await click('dialog [data-act="history"]')
  const download = page.waitForEvent('download')
  await act('export')
  assert.match((await download).suggestedFilename(), /\.json$/)
  await act('replay')
  await page.waitForSelector('#historyFrame')
  await act('close')
  await act('view:life')
  await wait()
  await act('home')
  await page.reload()
  assert.match(await page.locator('[data-act="start"]').innerText(), /resume/i)
  assert.deepEqual(errors, [])
  console.log(phone ? 'Phone touch checks passed' : 'Desktop checks passed')
  await page.close()
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
  })
  try {
    await check(browser, false)
    await check(browser, true)
  } finally { await browser.close() }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
