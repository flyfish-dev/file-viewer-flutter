// Test the packaged browser runtime (not the source tree or an online demo).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(resolve(root, 'runtime/package.json'))('playwright');
const assets = resolve(root, '.build/profiles/office-media/packages/file_viewer_flutter_assets/assets');
const fixtures = resolve(root, '.build/profile-fixtures');
const mime = {'.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html',
  '.wasm': 'application/wasm', '.css': 'text/css', '.json': 'application/json',
  '.woff2': 'font/woff2', '.wav': 'audio/wav', '.webm': 'video/webm'};
const missing = [], external = [], errors = [], documents = {};
let legacyPptChangedPixels;
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const base = path.startsWith('/fixtures/') ? fixtures : assets;
  const file = path.startsWith('/fixtures/') ? path.slice('/fixtures/'.length) : path.slice(1);
  try {
    const local = await realpath(resolve(base, file || 'index.html'));
    if (!local.startsWith(base + sep)) throw Error('Invalid input path');
    const data = await readFile(local);
    res.writeHead(200, {'Content-Type': mime[extname(local)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store'}).end(data);
  } catch { missing.push(path); res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({executablePath: process.env.CHROME_EXECUTABLE, headless: true});
  const context = await browser.newContext({serviceWorkers: 'block'});
  // Binary PPT and spreadsheets paint text into a canvas, not accessible DOM
  // text nodes. Observe real draw calls without replacing the renderer.
  await context.addInitScript(() => {
    window.glyphRuns = [];
    for (const contextType of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
      if (!contextType) continue;
      const original = contextType.prototype.fillText;
      contextType.prototype.fillText = function(text, ...args) {
        glyphRuns.push(String(text));
        return original.call(this, text, ...args);
      };
    }
  });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) {
      external.push(url.origin + url.pathname); return route.abort();
    }
    return route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(origin);
  await page.waitForFunction(() => Boolean(window.FileViewerFlutter));
  await page.evaluate(() => {
    window.events = [];
    window.session = FileViewerFlutter.create(document.querySelector('#viewer'),
      {assetBases: {base: location.origin + '/'}}, message => events.push(JSON.parse(message)));
  });
  let seq = 0;
  async function dispatch(method, args = {}) {
    const id = ++seq;
    return page.evaluate(async ({id, method, args}) => {
      await session.dispatch({protocolVersion: 1, id, method, documentVersion: id, arguments: args});
      return events.findLast(event => event.type === 'response' && event.id === id);
    }, {id, method, args});
  }
  const warm = await dispatch('warmUp');
  assert.deepEqual(warm.result.moduleReady, ['docx', 'xlsx', 'pptx']);
  for (const [ext, marker] of Object.entries({txt: 'profile text', log: 'profile log',
    md: 'Profile heading', json: 'profile', xml: 'profile', csv: 'profile',
    docx: 'File Viewer offline integration fixture', doc: 'File Viewer offline integration fixture',
    xlsx: 'Offline', xls: 'Offline', pptx: '中文演示', ppt: '中文演示',
    wav: 'audio', webm: 'video', zip: 'inside.txt', dwg: ''})) {
    try {
      await page.evaluate(() => { glyphRuns.length = 0; });
      const result = await dispatch('load', {filename: 'sample.' + ext, url: origin + '/fixtures/sample.' + ext,
        options: {locale: 'en-US'}});
      if (ext === 'dwg') {
        if (result.ok) await page.getByText(/CAD renderer is not assembled/i).first().waitFor();
        documents[ext] = 'unsupported'; continue;
      }
      assert.equal(result.ok, true, ext + ': ' + JSON.stringify(result.error));
      if (ext === 'wav' || ext === 'webm') {
        const media = page.locator(marker).first();
        await media.waitFor();
        await media.evaluate(async node => {
          node.muted = true; await node.play();
          if (!(node.duration > 0)) throw Error('Undecoded media');
          node.pause();
        });
      } else if (ext === 'csv') {
        await page.waitForFunction(marker => glyphRuns.join('').includes(marker), marker, {timeout: 12000});
      } else if (ext === 'ppt') {
        const slide = page.locator('.ppt-binary-page canvas[data-render-state=rendered]').first();
        const sample = (await slide.screenshot()).toString('base64');
        const control = await dispatch('load', {filename: 'control.ppt', url: origin + '/fixtures/control.ppt'});
        assert.equal(control.ok, true);
        const alternate = (await slide.screenshot()).toString('base64');
        const difference = await page.evaluate(async images => {
          const rgba = async input => {
            const img = new Image();
            img.src = 'data:image/png;base64,' + input;
            await img.decode();
            const canvas = document.createElement('canvas');
            canvas.width = img.width; canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            return ctx.getImageData(0, 0, img.width, img.height).data;
          };
          const [a, b] = await Promise.all(images.map(rgba));
          if (a.length !== b.length) throw Error('Incomparable slide dimensions');
          let count = 0;
          for (let i = 0; i < a.length; i += 4) {
            if (Math.max(...[0,1,2].map(c => Math.abs(a[i+c] - b[i+c]))) > 24) count++;
          }
          return count;
        }, [sample, alternate]);
        assert.ok(difference > 30, 'Different Chinese text rendered as the same pixels');
        legacyPptChangedPixels = difference;
        console.log('Legacy PPT changed CJK pixels: ' + difference);
      } else {
        await page.getByText(marker, {exact: false}).first().waitFor({state: 'attached'});
      }
      if (ext === 'zip') {
        await page.locator('.archive-entry[title$="inside.txt"]').click();
        await page.getByText('Extracted payload 314159').first().waitFor();
        const saving = page.waitForEvent('download');
        await page.locator('.archive-download-button').click();
        assert.equal(await readFile(await (await saving).path(), 'utf8'), 'Extracted payload 314159');
        await page.locator('.archive-entry[title$="inside.docx"]').click();
        await page.getByText('File Viewer offline integration fixture').first().waitFor();
        await page.locator('.archive-entry[title$="omitted.dwg"]').click();
        await page.getByText(/CAD renderer is not assembled/i).first().waitFor();
      }
      documents[ext] = 'ok';
      console.log(ext + ': OK');
    } catch (error) {
      documents[ext] = error.message;
      console.error(ext + ': ' + error.message + '\n' + (await page.locator('body').ariaSnapshot()).slice(-1900));
      console.error('Missing assets: ' + JSON.stringify(missing));
      console.error('Canvas text runs: ' + JSON.stringify(await page.evaluate(() => glyphRuns.slice(-50))));
    }
  }
  assert.deepEqual(Object.entries(documents).filter(([,value]) => !['ok','unsupported'].includes(value)), []);
  assert.deepEqual(missing.filter(path => path !== '/favicon.ico'), []);
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  await writeFile(resolve(root, '.build/profile-browser.json'), JSON.stringify({
    browser: browser.version(), documents, legacyPptChangedPixels, missing, external, errors}, null, 2));
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
