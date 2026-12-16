import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const require = createRequire(new URL('../runtime/package.json', import.meta.url))
const { chromium } = require('playwright')
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, relative, resolve } from 'node:path'
import { strict as assert } from 'node:assert'

const repo = fileURLToPath(new URL('../', import.meta.url))
const sdk = resolve(process.argv[2])
const { formats } = JSON.parse(await readFile(sdk + '/SDK-MANIFEST.json'))
const { chartRegistration, rendererIds } = JSON.parse(await readFile(sdk + '/JS-DEPENDENCIES.json'))
assert.equal(!!chartRegistration, rendererIds.includes('office-presentation'))
assert.ok(formats.length)
const root = resolve(sdk, 'packages/file_viewer_flutter_assets/assets')
const server = createServer(async (req, res) => {
  const route = decodeURIComponent(
    new URL(req.url, 'http://localhost').pathname,
  )
  const file = resolve(root, '.' + (route === '/' ? '/index.html' : route))
  try {
    if (relative(root, file).startsWith('..')) throw Error('Outside root')
    const body = await readFile(file)
    const mime = {
      '.js': 'text/javascript',
      '.mjs': 'text/javascript',
      '.html': 'text/html',
      '.css': 'text/css',
      '.wasm': 'application/wasm',
    }
    res.setHeader(
      'Content-Type',
      mime[extname(file)] || 'application/octet-stream',
    )
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port
const failures = [], requests = [], workers = []
let browser
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM})
  const page = await browser.newPage({viewport: {width: 412, height: 880}, serviceWorkers: 'block'})
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => failures.push(e.message))
  page.on('console', e => { if (e.type() === 'error') console.error(e.text().slice(0, 240)) })
  page.on('worker', w => workers.push(new URL(w.url()).pathname.split('/').pop()))
  page.on('response', r => { if (r.status() >= 400) failures.push(r.status() + ' ' + r.url()) })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (/^https?:$/.test(url.protocol) && url.origin !== origin) {
      failures.push(url.origin)
      return route.abort()
    }
    requests.push(url.pathname)
    return route.continue()
  })
  await page.addInitScript(() => {
    window.paints = []
    const prototype = CanvasRenderingContext2D.prototype
    const fill = prototype.fillText
    prototype.fillText = function (value, ...args) {
      window.paints.push(String(value))
      return fill.call(this, value, ...args)
    }
  })
  await page.goto(origin)
  await page.waitForFunction(() => window.FileViewerFlutter)
  await page.evaluate(() => {
    window.events = []
    window.session = FileViewerFlutter.create(document.querySelector('#viewer'),
      {assetBases: {base: location.origin + '/'}}, msg => events.push(JSON.parse(msg)))
  })
  let seq = 0
  const call = (method, args = {}) => page.evaluate(async ({id, method, args}) => {
    if (args.buffer) args.buffer = new Uint8Array(args.buffer).buffer
    await session.dispatch({protocolVersion: 1, id, method, documentVersion: id, arguments: args})
    return events.findLast(event => event.type === 'response' && event.id === id)
  }, {id: ++seq, method, args})
  const warm = await call('warmUp')
  assert.deepEqual(warm.result, {moduleReady: [], engineReady: []})
  if (chartRegistration) assert.ok(!requests.includes('/' + chartRegistration))
  assert.ok(!requests.some(path => /\/(wasm|vendor)\/|\/(pdf|wordDocx|spreadsheet|pptx|presentation)-/.test(path)))
  const load = (ext, bytes) => call('load', {filename: 'preview.' + ext, buffer: Array.from(bytes),
    options: {locale: 'en-US'}})
  const synthetic = {
    bin: Buffer.from('Binary content'),
    mmd: Buffer.from('flowchart LR\n  A[Open] --> B[Read]\n'),
    gcode: Buffer.from('G21\nG90\nG0 X0 Y0\nG1 X15 Y10 F250\nG1 X20 Y0\nM2\n'),
  }
  for (const ext of ['txt', 'pdf', 'docx', 'xlsx', 'pptx', ...Object.keys(synthetic)]) {
    if (!formats.includes(ext)) continue
    const data = synthetic[ext] ?? await readFile(repo + 'example/assets/sample.' + ext)
    requests.length = workers.length = 0
    await page.evaluate(() => { window.paints = [] })
    const result = await load(ext, data)
    assert.ok(result.ok, ext + ' ' + JSON.stringify(result.error))
    if (chartRegistration) assert.equal(requests.includes('/' + chartRegistration), ext === 'pptx')
    if (ext === 'txt') {
      await page.getByText('This document stays on your device.', {exact: false}).first().waitFor()
      assert.ok(!requests.some(path => /\/(wasm|vendor)\/|\/(pdf|wordDocx|spreadsheet|pptx|presentation)-/.test(path)))
    } else if (ext === 'mmd') {
      await page.locator('svg .node').first().waitFor()
    } else if (ext === 'pdf' || ext === 'gcode') {
      await page.locator('canvas:visible').first().waitFor()
    } else if (ext === 'bin') {
      await page.waitForFunction(() => !!document.querySelector('#viewer')?.shadowRoot?.textContent.includes('Binary content') ||
        document.body.innerText.includes('Binary content'))
    } else {
      await page.waitForFunction(() => {
        const target = document.querySelector('#viewer')
        return /File Viewer offline integration fixture|Value/.test((target.shadowRoot || target).textContent + window.paints.join(''))
      })
    }
    console.log(ext, requests.length, 'requests', workers.join(','))
  }
  const excluded = ['csv', 'md', 'pdf', 'dwg'].find(ext => !formats.includes(ext))
  if (excluded) {
    requests.length = 0
    const result = await load(excluded, Buffer.from('a,b'))
    assert.equal(result.ok, false, 'Excluded ' + excluded + ' was accepted')
    assert.deepEqual(requests, [])
  }
  await page.evaluate(() => session.destroy())
  assert.deepEqual(failures, [])
} finally {
  if (browser) await browser.close()
  server.close()
}
