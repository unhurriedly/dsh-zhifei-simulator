const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')

const ROOT = path.resolve(__dirname, '..')
const SHOTS = path.join(ROOT, 'dist')
fs.mkdirSync(SHOTS, { recursive: true })

async function startServer() {
  const { apply } = await import(pathToFileURL(path.join(ROOT, 'index.js')).href)
  const routes = []
  apply({
    effect(fn) {
      fn()
    },
    webServer: {
      register(options) {
        routes.push(options)
        return () => {}
      },
    },
  })
  const server = http.createServer((req, res) => routes[0].handler(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://127.0.0.1:${server.address().port}/dsh-zhifei-simulator/` }
}

async function main() {
  const { server, url } = await startServer()
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(url)
    await page.waitForFunction(() => window.Sim?.state.time > 0.1)

    assert.equal(await page.title(), '智飞模拟器 · 跟踪')
    assert.match(await page.locator('header').innerText(), /智飞模拟器/)
    assert.equal(await page.locator('.intro h1').textContent(), '跟踪')

    for (const id of ['world', 'camera']) {
      assert.ok(
        await page.locator(`#${id}`).evaluate((canvas) => {
          const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
          const colors = new Set()
          for (let i = 0; i < data.length; i += 404) colors.add(`${data[i]},${data[i + 1]},${data[i + 2]}`)
          return colors.size > 12
        }),
        `${id} canvas is blank`,
      )
    }

    async function send(text) {
      await page.locator('#text').fill(text)
      await page.locator('#text').press('Enter')
    }

    await send('跟踪行人')
    assert.equal(await page.evaluate(() => Sim.state.targetId), null)
    assert.match(await page.locator('#log').innerText(), /粉衣行人/)
    await send('第一个')
    assert.equal(await page.evaluate(() => Sim.state.targetId), 'person-1')
    assert.equal(await page.locator('#targetBadge').textContent(), '目标：粉衣行人')
    const walk = await page.evaluate(() => {
      const state = Sim.state
      for (let i = 0; i < 1200; i += 1) Sim.update(1 / 60)
      const actor = state.actors.find((item) => item.id === state.targetId)
      return { gap: Math.hypot(actor.x - state.drone.x, actor.z - state.drone.z), pitch: state.drone.pitch }
    })
    assert.ok(walk.gap > 9 && walk.gap < 11, `walking gap ${walk.gap}`)
    assert.ok(walk.pitch > 1.4, `camera pitch ${walk.pitch}`)

    // A subject already inside the follow radius is framed by rotation only.
    await page.evaluate(() => {
      Sim.reset()
      const person = Sim.state.actors.find((actor) => actor.id === 'person-1')
      Sim.state.drone.x = person.x
      Sim.state.drone.z = person.z - 5
    })
    await send('跟踪行人')
    await send('第一个')
    assert.equal(await page.evaluate(() => Sim.state.hold), true)
    assert.match(await page.locator('#log').innerText(), /原地转向跟拍/)
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('原地跟拍'))
    const parked = await page.evaluate(() => ({ x: Sim.state.drone.x, z: Sim.state.drone.z }))
    await page.waitForTimeout(500)
    const still = await page.evaluate(() => ({ x: Sim.state.drone.x, z: Sim.state.drone.z }))
    assert.ok(Math.abs(still.x - parked.x) < 1e-9 && Math.abs(still.z - parked.z) < 1e-9, 'drone moved while holding')
    await page.evaluate(() => {
      const person = Sim.state.actors.find((actor) => actor.id === 'person-1')
      person.z = Sim.state.drone.z + 20
    })
    await page.waitForFunction(() => Sim.state.hold === false)
    await page.waitForTimeout(400)
    assert.ok(await page.evaluate((before) => Math.abs(Sim.state.drone.z - before.z) > 0.2, parked), 'drone did not leave the hold position')

    await page.locator('#distance').evaluate((element) => {
      element.value = '24'
      element.dispatchEvent(new Event('input', { bubbles: true }))
    })
    assert.equal(await page.locator('#dVal').textContent(), '24 m')
    assert.equal(await page.evaluate(() => Sim.state.followDistance), 24)

    await page.locator('#pause').click()
    await send('跟踪蓝船')
    assert.equal(await page.evaluate(() => Sim.state.targetId), 'boat-2')
    assert.match(await page.locator('#log').innerText(), /模拟已暂停/)
    await page.locator('#pause').click()

    await page.locator('#settings').click()
    assert.ok(await page.locator('dialog').isVisible())
    await page.locator('#dismiss').click()

    await page.locator('#reset').click()
    assert.equal(await page.evaluate(() => Sim.state.targetId), null)
    assert.equal(await page.evaluate(() => Sim.state.followDistance), 10)

    await page.screenshot({ path: path.join(SHOTS, 'test-desktop.png') })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForFunction(() => document.querySelector('#world').getBoundingClientRect().width < 400)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: path.join(SHOTS, 'test-mobile.png') })

    await page.locator('#text').click()
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.imeSetComposition', { text: 'genzong', selectionStart: 7, selectionEnd: 7 })
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => Sim.state.targetId), null)
    assert.equal(await page.locator('#text').inputValue(), 'genzong')
    assert.ok(!(await page.locator('#log').innerText()).includes('玩家genzong'))

    assert.equal(errors.length, 0, errors.join('\n'))
    console.log('PASS browser: plugin route, tracking conversation, hold-radius switching, 10 m follow, sliders, pause hint, settings, reset, mobile layout and IME guard.')
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
