import { chromium } from 'playwright-core'

const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/Lenovo/AppData/Local/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-win64/chrome-headless-shell.exe' })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
const errors = [], badResponses = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
page.on('response', (response) => { if (response.status() >= 400) badResponses.push(`${response.status()} ${response.url()}`) })

await page.goto('http://127.0.0.1:4183', { waitUntil: 'networkidle' })
await page.waitForFunction(() => document.querySelector('#systemState')?.textContent === 'DIGITAL TWIN ONLINE')
await page.screenshot({ path: 'qa-desktop.png', fullPage: true })
const read = () => page.evaluate(() => ({
  code: document.querySelector('#chapterCode').textContent,
  title: document.querySelector('#chapterTitle').innerText,
  resident: document.querySelector('#residentCount').textContent,
  current: document.querySelector('.chapter-nav .active')?.dataset.chapter,
  visibleHotspots: [...document.querySelectorAll('.hotspot')].filter((button) => !button.hidden).length,
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth,
}))
const initial = await read()

await page.locator('.chapter-nav [data-chapter="1"]').click()
await page.waitForFunction(() => document.querySelector('#systemState')?.textContent === 'DIGITAL TWIN ONLINE' && document.querySelector('#chapterCode')?.textContent.startsWith('02'))
const production = await read()

await page.locator('.chapter-nav [data-chapter="3"]').click()
await page.waitForFunction(() => document.querySelector('#systemState')?.textContent === 'DIGITAL TWIN ONLINE' && document.querySelector('#chapterCode')?.textContent.startsWith('04'))
const application = await read()

await page.keyboard.press('ArrowLeft')
await page.waitForFunction(() => document.querySelector('#chapterCode')?.textContent.startsWith('03'))
const keyboard = await read()

const visibleHotspot = page.locator('.hotspot:not([hidden])').first()
if (await visibleHotspot.count()) {
  await visibleHotspot.click()
  await page.waitForTimeout(500)
}
const hotspot = await read()

await page.setViewportSize({ width: 390, height: 844 })
await page.reload({ waitUntil: 'networkidle' })
await page.waitForFunction(() => document.querySelector('#systemState')?.textContent === 'DIGITAL TWIN ONLINE')
const mobile = await page.evaluate(() => {
  const story = document.querySelector('.story').getBoundingClientRect()
  const data = document.querySelector('.data-panel').getBoundingClientRect()
  const nav = document.querySelector('.chapter-nav').getBoundingClientRect()
  const overlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom)
  return {
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
    storyDataOverlap: overlap(story, data),
    dataNavOverlap: overlap(data, nav),
    storyNavOverlap: overlap(story, nav),
    navButtons: document.querySelectorAll('.chapter-nav button').length,
    titleFont: getComputedStyle(document.querySelector('#chapterTitle')).fontSize,
  }
})
await page.screenshot({ path: 'qa-mobile.png', fullPage: true })

console.log(JSON.stringify({ initial, production, application, keyboard, hotspot, mobile, errors, badResponses }, null, 2))
await browser.close()
