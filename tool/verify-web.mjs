import { createServer } from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webRoot = resolve(process.argv[2] || resolve(root, 'example/build/web'));
const output = resolve(process.argv[3] || resolve(root, '.release/web'));
await mkdir(output, { recursive: true });
const require = createRequire(resolve(root, 'runtime/package.json'));
const { chromium } = require('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf' };
const requests = [];
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const path = resolve(webRoot, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!path.startsWith(`${webRoot}${sep}`)) { response.writeHead(403).end(); return; }
    const info = await stat(path);
    if (!info.isFile()) { response.writeHead(404).end(); return; }
    const type = types[extname(path)] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size, 'Cache-Control': 'no-store' });
    requests.push({ path: pathname, type, size: info.size });
    if (request.method === 'HEAD') response.end(); else response.end(await readFile(path));
  } catch (_) { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const executablePath = process.env.CHROME_EXECUTABLE || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : undefined);
const browser = await chromium.launch({ executablePath, headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(() => {
    globalThis.__viewerEvidence = { events: [], sessions: [] };
    addEventListener('file-viewer-runtime-ready', () => {
      const create = FileViewerFlutter.create;
      FileViewerFlutter.create = (container, config, callback) => {
        __viewerEvidence.container = container;
        const session = create(container, config, message => {
          __viewerEvidence.events.push(JSON.parse(message));
          callback(message);
        });
        __viewerEvidence.sessions.push(session);
        return session;
      };
    });
  });
  const external = [], errors = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) {
      external.push(`${url.origin}${url.pathname}`); return route.abort('blockedbyclient');
    }
    return route.continue();
  });
  const page = await context.newPage();
  page.on('pageerror', error => { errors.push(error.message); });
  await page.goto(origin);
  await page.waitForSelector('flt-glass-pane', { state: 'attached', timeout: 60000 });
  const accessibility = page.locator('flt-semantics-placeholder');
  await accessibility.waitFor({ state: 'attached', timeout: 15000 }).catch(() => {});
  if (await accessibility.count()) await accessibility.evaluate(element => element.click());
  await page.waitForFunction(() => Boolean(globalThis.FileViewerFlutter), undefined, { timeout: 60000 });
  await page.screenshot({ path: resolve(output, 'home.png'), fullPage: true });
  const accessibilityTree = await page.locator('body').ariaSnapshot();
  const documents = [];
  for (const name of ['Text', 'PDF', 'Word', 'Excel', 'PowerPoint']) {
    const started = Date.now();
    const before = await page.evaluate(() => __viewerEvidence.events.filter(event => event.type === 'load-complete').length);
    await page.getByRole('button', { name, exact: true }).click();
    try {
      await page.waitForFunction(count => __viewerEvidence.events.filter(event => event.type === 'load-complete').length > count,
        before, { timeout: 60000 });
    } catch (error) {
      await page.screenshot({ path: resolve(output, 'failure.png'), fullPage: true });
      await writeFile(resolve(output, 'failure.json'), JSON.stringify({ name, external, errors,
        events: await page.evaluate(() => __viewerEvidence.events), tree: await page.locator('body').ariaSnapshot() }, null, 2));
      throw error;
    }
    // The renderer's first paint happens after load-complete. The responsive
    // workspace keeps one preview surface while the document selector changes.
    await page.waitForTimeout(500);
    await page.evaluate(async () => { await document.fonts.ready; await new Promise(requestAnimationFrame); });
    await page.screenshot({ path: resolve(output, `${name.toLowerCase()}.png`) });
    documents.push({ name, elapsedMs: Date.now() - started });
  }
  // Allow part of the preceding slide to stay visible at the scroll limit.
  // Check the settled counter, not the optimistic state before the scroll event.
  const slideNavigation = await page.locator('.fv-presentation-scroll').evaluate(async scroller => {
    const evidence = globalThis.__viewerEvidence;
    const session = evidence.sessions.at(-1);
    let id = 1000000100;
    const command = async (method, args = {}) => {
      await session.dispatch({ protocolVersion: 1, id: ++id, method, arguments: args });
      const response = evidence.events.find(event => event.id === id);
      if (!response?.ok) throw new Error(`No successful response for ${method}`);
      return response.result;
    };
    const initial = await command('getViewState');
    const count = initial.pageCount;
    const scale = initial.extra.viewport.height * 0.65 / initial.extra.slideDimensions.height;
    const controls = scroller.parentElement.querySelector('.fv-presentation-pages');
    const positions = [];
    const verify = async expected => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const state = await command('getViewState');
      if (state.page !== expected || controls.querySelector('span').textContent !== `${expected} / ${count}` ||
          controls.lastElementChild.disabled !== (expected === count)) {
        throw new Error(`Expected slide ${expected} of ${count}, got ${state.page} at ${scroller.scrollTop}`);
      }
      positions.push(expected);
    };
    await command('applyViewState', { state: { scale, page: count } });
    await verify(count);
    if (scroller.scrollTop <= 0 || scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 1) {
      throw new Error('The last slide did not reach the scroll limit.');
    }
    controls.firstElementChild.click();
    await verify(count - 1);
    controls.lastElementChild.click();
    await verify(count);
    scroller.scrollTop = 0;
    await verify(1);
    scroller.scrollTop = scroller.scrollHeight;
    await verify(count);
    // At a smaller zoom the last two slides share the same scroll offset.
    await command('applyViewState', { state: { scale: scale * 0.6, page: count - 1 } });
    await verify(count - 1);
    const sharedTop = scroller.scrollTop;
    controls.lastElementChild.click();
    await verify(count);
    if (scroller.scrollTop !== sharedTop) throw new Error('Expected two slides at the same offset.');
    await command('applyViewState', { state: { scale: initial.scale, page: 1 } });
    await verify(1);
    return positions;
  });
  // Leave the browser wide: the compact layout belongs to the Flutter widget,
  // not the surrounding window. Tab must reveal even the last toolbar action.
  const previousStyle = await page.evaluate(() => {
    const widget = __viewerEvidence.container;
    const old = widget.style.cssText;
    widget.style.width = '280px';
    widget.style.height = '300px';
    return old;
  });
  let compactToolbar;
  try {
    const bar = page.locator('.fv-compact-slides > [part~="toolbar"]');
    await bar.waitFor({ state: 'visible' });
    const visibleHeight = await page.locator('.fv-presentation-scroll').evaluate(el => el.clientHeight);
    if (visibleHeight <= 300 * 0.65) {
      throw new Error(`Compact PPTX toolbar left only ${visibleHeight}px of the 300px widget.`);
    }
    const tools = bar.locator('button:enabled, input:enabled');
    const count = await tools.count();
    const last = tools.last();
    const toolbarElement = await bar.elementHandle();
    // Moving into the Flutter focus tree updates the semantic DOM on a frame.
    // Wait for that externally visible state, not the keyup event itself.
    const waitForToolbarExit = () => page.waitForFunction(
      el => !el.matches(':focus-within'), toolbarElement, { timeout: 3000 },
    );
    await tools.first().click();
    await page.keyboard.press('Shift+Tab');
    await waitForToolbarExit();
    await tools.first().click();
    for (let step = 0; step <= count && !await last.evaluate(el => el.matches(':focus')); step++) {
      await page.keyboard.press('Tab');
    }
    compactToolbar = await last.evaluate(el => {
      const toolbar = el.closest('[part~="toolbar"]');
      const item = el.getBoundingClientRect(), area = toolbar.getBoundingClientRect();
      return { focused: el.matches(':focus'), visible: item.left >= area.left - 1 && item.right <= area.right + 1,
        width: toolbar.clientWidth, contentWidth: toolbar.scrollWidth, scrollLeft: toolbar.scrollLeft };
    });
    compactToolbar.slideViewportHeight = visibleHeight;
    if (!compactToolbar.focused || !compactToolbar.visible || compactToolbar.scrollLeft <= 0 ||
        compactToolbar.contentWidth <= compactToolbar.width) {
      throw new Error(`Compact PPTX toolbar is not keyboard accessible: ${JSON.stringify(compactToolbar)}`);
    }
    await page.keyboard.press('Tab');
    await waitForToolbarExit();
  } finally {
    await page.evaluate(css => { __viewerEvidence.container.style.cssText = css; }, previousStyle);
  }
  const workerProbe = await page.evaluate(async () => {
    const evidence = __viewerEvidence;
    await evidence.sessions.at(-1).dispatch({ protocolVersion: 1, id: 1000000000, method: 'probeRuntime' });
    return evidence.events.find(event => event.id === 1000000000);
  });
  if (!workerProbe?.ok || workerProbe.result?.wasmResult !== 42) throw new Error('Worker/WASM probe failed.');
  const evidence = { browser: browser.version(), external, errors, requests, accessibilityTree, documents, workerProbe, compactToolbar, slideNavigation };
  await writeFile(resolve(output, 'CURRENT.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(JSON.stringify({ browser: evidence.browser, external, errors, documents }, null, 2));
  if (external.length || errors.length) throw new Error('Offline browser verification found external requests or JavaScript errors.');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
