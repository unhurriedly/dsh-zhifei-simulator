const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const vm = require('node:vm')
const { pathToFileURL } = require('node:url')

const ROOT = path.resolve(__dirname, '..')
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8')

async function main() {
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.name, 'dsh-zhifei-simulator')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(pkg.files.includes('index.html'))
  assert.ok(pkg.files.includes('docs'))

  const required = [
    'index.js',
    'client.js',
    'cordis.patch.yml',
    'index.html',
    'ui.css',
    'app.js',
    'engine.js',
    'scene.js',
    'locale/zh.json',
    'locale/en.json',
    'docs/DETAIL.md',
    'docs/DETAIL.zh.md',
    'docs/preview.svg',
    'icon.svg',
    'README.md',
    'LICENSE',
  ]
  for (const file of required) assert.ok(fs.existsSync(path.join(ROOT, file)), `missing ${file}`)

  const patch = read('cordis.patch.yml')
  assert.match(patch, /id: zhifei-simulator/)
  assert.match(patch, /name: 'dsh-zhifei-simulator'/)

  const client = read('client.js')
  assert.match(client, /id: 'dsh-zhifei-simulator'/)
  assert.match(client, /PAGE_URL = '\/dsh-zhifei-simulator\/'/)

  const zh = JSON.parse(read('locale/zh.json'))
  const en = JSON.parse(read('locale/en.json'))
  assert.equal(zh.meta.title, '智飞模拟器')
  assert.ok(zh.meta.description.length > 20)
  assert.ok(en.meta.description.length > 20)
  for (const locale of [zh, en]) {
    assert.ok(fs.existsSync(path.join(ROOT, locale.meta.detail)), `missing ${locale.meta.detail}`)
  }
  for (const detail of ['docs/DETAIL.md', 'docs/DETAIL.zh.md']) {
    const lines = read(detail).trim().split(/\r?\n/)
    assert.equal(lines.length, 1, `${detail} must contain exactly one image line`)
    assert.match(lines[0], /^!\[[^\]]+\]\(preview\.svg\)$/)
  }
  assert.ok(fs.statSync(path.join(ROOT, 'icon.svg')).size < 256 * 1024)
  assert.match(read('icon.svg'), /^<svg[^>]+viewBox="0 0 36 36"/)

  const sandbox = { window: {}, URL, fetch, AbortController, TextDecoder, DOMException, setTimeout, clearTimeout, console }
  vm.createContext(sandbox)
  vm.runInContext(read('engine.js'), sandbox, { filename: 'engine.js' })
  vm.runInContext(read('scene.js'), sandbox, { filename: 'scene.js' })
  const Sim = sandbox.window.Sim
  const Scene = sandbox.window.RiverScene
  assert.equal(typeof Sim.command, 'function')
  assert.equal(typeof Scene.render, 'function')

  Sim.reset()
  assert.match(Sim.command('跟踪行人'), /粉衣行人/)
  assert.equal(Sim.state.targetId, null)
  assert.equal(Sim.command('第一个'), '正在跟踪粉衣行人。')
  assert.equal(Sim.state.targetId, 'person-1')
  Sim.reset()
  assert.match(Sim.command('跟踪白车'), /没有找到/)

  Sim.reset()
  Sim.state.followDistance = 10
  Sim.select('car-1')
  const car = Sim.state.actors.find((actor) => actor.id === 'car-1')
  car.heading = 0
  for (let i = 0; i < 2400; i += 1) {
    car.z = 0
    Sim.update(1 / 60)
  }
  const gap = Math.hypot(Sim.state.drone.x - car.x, Sim.state.drone.z - car.z)
  assert.ok(Math.abs(gap - 10) < 0.05, `trailing gap ${gap}`)
  assert.ok((Sim.state.drone.x - car.x) * Math.sin(car.heading) + (Sim.state.drone.z - car.z) * Math.cos(car.heading) < 0)

  // Switching to a subject already inside the follow radius: rotate, do not translate.
  Sim.reset()
  const person = Sim.state.actors.find((actor) => actor.id === 'person-1')
  Sim.state.drone.x = person.x
  Sim.state.drone.z = person.z - 5
  const parked = { x: Sim.state.drone.x, z: Sim.state.drone.z, heading: Sim.state.drone.heading }
  Sim.select('person-1')
  assert.equal(Sim.state.hold, true)
  for (let i = 0; i < 120; i += 1) Sim.update(1 / 60)
  assert.ok(Math.abs(Sim.state.drone.x - parked.x) < 1e-9 && Math.abs(Sim.state.drone.z - parked.z) < 1e-9, 'drone moved while holding')
  assert.ok(Math.abs(Sim.state.drone.heading - parked.heading) > 0.05, 'drone did not turn while holding')
  assert.ok(Sim.state.drone.pitch > 1.3, 'camera did not tilt while holding')

  // Once the subject leaves the radius, trailing flight resumes.
  person.z = Sim.state.drone.z + 20
  Sim.update(1 / 60)
  assert.equal(Sim.state.hold, false)
  for (let i = 0; i < 30; i += 1) Sim.update(1 / 60)
  assert.ok(Math.abs(Sim.state.drone.z - parked.z) > 0.2, 'drone did not resume moving after leaving the radius')

  const { apply } = await import(pathToFileURL(path.join(ROOT, 'index.js')).href)
  const routes = []
  const ctx = {
    effect(fn) {
      fn()
    },
    webServer: {
      register(options) {
        routes.push(options)
        return () => {}
      },
    },
  }
  apply(ctx)
  assert.equal(routes.length, 1)
  assert.equal(routes[0].path, '/dsh-zhifei-simulator')

  const server = http.createServer((req, res) => routes[0].handler(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const page = await fetch(`${base}/dsh-zhifei-simulator/`)
    assert.equal(page.status, 200)
    assert.match(page.headers.get('content-type'), /text\/html/)
    assert.match(await page.text(), /智飞模拟器/)

    for (const [asset, type] of [
      ['ui.css', /text\/css/],
      ['app.js', /javascript/],
      ['engine.js', /javascript/],
      ['scene.js', /javascript/],
    ]) {
      const response = await fetch(`${base}/dsh-zhifei-simulator/${asset}`)
      assert.equal(response.status, 200, asset)
      assert.match(response.headers.get('content-type'), type)
    }

    const head = await fetch(`${base}/dsh-zhifei-simulator/`, { method: 'HEAD' })
    assert.equal(head.status, 200)
    assert.ok(Number(head.headers.get('content-length')) > 1000)
    assert.equal(await head.text(), '')

    assert.equal((await fetch(`${base}/dsh-zhifei-simulator/missing.js`)).status, 404)
    assert.equal((await fetch(`${base}/dsh-zhifei-simulator/`, { method: 'POST' })).status, 405)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }

  console.log('PASS smoke: manifest, patch, files, locale, detail, icon, 10 m trailing, hold-radius switching, and Host routes.')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
