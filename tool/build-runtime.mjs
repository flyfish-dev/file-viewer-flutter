import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtime = join(root, 'runtime');
const input = process.argv[2]?.startsWith('--formats=') ? process.argv[2].slice(10) : undefined;
const buildRoot = input === undefined ? runtime : join(runtime, 'formats');
const require = createRequire(join(buildRoot, 'package.json'));
const { build } = await import(require.resolve('esbuild'));
const runtimeMetadata = JSON.parse(await readFile(join(runtime, 'package.json'), 'utf8'));
const office = process.argv[2] === '--profile=office-media';
const pinned = JSON.parse(await readFile(join(buildRoot, 'package.json'), 'utf8'));
const selection = input === undefined ? null : await import('../runtime/formats/format-profile.mjs');
const plan = selection?.selectFormats(input);
if (process.argv.length !== (office || plan ? 3 : 2)) {
  throw new Error('Use --profile=office-media or --formats=pdf,xlsx or omit both.');
}
const profile = office ? 'office-media' : plan ? 'formats-' +
  createHash('sha256').update(input).digest('hex').slice(0, 12) : null;
const workspace = profile ? join(root, '.build/profiles', profile) : root;
const packRoot = join(workspace, 'packages');
const source = profile ? join(workspace, 'runtime') : join(root, '.build/runtime');
// These are stable renderer IDs in the pinned upstream installer's dependency
// graph. The installer, not a directory-name heuristic, resolves their workers,
// fonts, WASM, licenses and all shared files into a fresh build directory.
const officeGroups = ['archive', 'office-word-openxml', 'office-presentation',
  'office-presentation-binary', 'spreadsheet-openxml'];
const assetGroups = plan ? plan.assetGroups : office ? officeGroups : null;
const version = runtimeMetadata.version;
const generatedAt = new Date(Number(process.env.SOURCE_DATE_EPOCH ?? runtimeMetadata.sourceDateEpoch) * 1000).toISOString();
async function createPackageDoc(path, content) {
  try { await writeFile(path, content, { flag: 'wx' }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
}
const upstreamPackage = require.resolve('@file-viewer/web-full/package.json');
const upstreamMetadata = JSON.parse(await readFile(upstreamPackage, 'utf8'));
const upstreamVersion = upstreamMetadata.version;
if (upstreamVersion !== pinned.dependencies['@file-viewer/web-full']
    || !/^\d+\.\d+\.\d+$/.test(upstreamVersion)) {
  throw new Error('Expected the exact public File Viewer release pinned by the selected build.');
}
await rm(source, { recursive: true, force: true });
await mkdir(source, { recursive: true });
// Do not invoke an unfiltered asset install for a JS-only selection.
if (!assetGroups || assetGroups.length) {
  const copy = spawnSync(process.execPath,
    [join(dirname(upstreamPackage), upstreamMetadata.bin['file-viewer-copy-assets']), source, '--no-clean', '--json',
      ...(assetGroups ? ['--renderers', assetGroups.join(',')] : [])],
    { cwd: buildRoot, encoding: 'utf8' });
  if (copy.status !== 0) throw new Error(copy.stderr || copy.stdout);
  // The public copy CLI emits a wall-clock timestamp. Keep build receipts while
  // canonicalizing their date to the pinned upstream release's source epoch.
  for (const file of ['file-viewer-copy-assets.manifest.json', 'flyfish-viewer-assets.json']) {
    const metadata = JSON.parse(await readFile(join(source, file), 'utf8'));
    metadata.generatedAt = generatedAt;
    if (typeof metadata.validation?.checkedAt === 'string') {
      metadata.validation.checkedAt = generatedAt;
    }
    await writeFile(join(source, file), `${JSON.stringify(metadata, null, 2)}\n`);
  }
  const receiptPath = join(source, 'file-viewer-copy-assets.receipt.json');
  const receipt = JSON.parse(await readFile(receiptPath, 'utf8'));
  // The Flutter manifests below describe the output we created, not an
  // independent upstream source. Check the original installer's receipt before
  // making them, so a partial Web/Worker/WASM copy cannot become a valid shard.
  const installation = JSON.parse(await readFile(join(source, 'file-viewer-copy-assets.manifest.json'), 'utf8'));
  if (assetGroups && JSON.stringify([...receipt.copyGroups].sort()) !== JSON.stringify([...assetGroups].sort())) {
    throw new Error('Installer selected unexpected renderer asset groups.');
  }
  if (receipt.packageVersion !== upstreamVersion || installation.packageVersion !== upstreamVersion
      || installation.validation?.valid !== true || installation.validation?.missingRequired?.length !== 0
      || !Array.isArray(receipt.files) || !receipt.files.length) {
    throw new Error('Upstream installer did not validate the complete pinned runtime.');
  }
  const seen = new Set();
  for (const entry of receipt.files) {
    if (!entry.path || entry.path.includes('\\') || entry.path.startsWith('/')
        || entry.path.split('/').some(part => !part || part === '.' || part === '..') || seen.has(entry.path)) {
      throw new Error('Invalid or duplicate path in the public asset receipt.');
    }
    seen.add(entry.path);
    const bytes = await readFile(join(source, entry.path));
    if (bytes.length !== entry.size || createHash('sha256').update(bytes).digest('hex') !== entry.sha256) {
      throw new Error(`Public File Viewer asset differs from its installation receipt: ${entry.path}`);
    }
  }
  receipt.installedAt = generatedAt;
  receipt.assetManifestSha256 = createHash('sha256').update(await readFile(join(source, 'file-viewer-copy-assets.manifest.json'))).digest('hex');
  await writeFile(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`);
}
const upstreamDist = join(dirname(require.resolve('@file-viewer/web-full/package.json')), 'dist');
for (const file of ['THIRD_PARTY_LICENSES.txt', 'THIRD_PARTY_LICENSES.assets.json']) {
  await cp(join(upstreamDist, file), join(source, file));
}

// This map is a build-time adapter to a pinned public distribution. It never
// probes user documents and fails if upstream moves an implementation module.
const preloads = {
  pdf: ['@file-viewer/renderer-pdf', 'pdf.js'],
  docx: ['@file-viewer/renderer-word', 'wordDocx.js'],
  xlsx: ['@file-viewer/renderer-spreadsheet', 'spreadsheet.js'],
  pptx: ['@file-viewer/renderer-presentation', 'pptx.js'],
};
const result = await build({
  // CI invokes this script at the repository root, while npm invokes it in
  // runtime/. Give esbuild a stable root for module IDs and chunk hashes.
  absWorkingDir: buildRoot,
  entryPoints: { runtime: join(runtime, 'src/index.mjs') },
  outdir: source, outExtension: { '.js': '.mjs' },
  bundle: true, format: 'esm', splitting: true, target: 'es2020', minify: true,
  chunkNames: 'chunks/[name]-[hash]', assetNames: 'media/[name]-[hash]',
  loader: { '.wasm': 'file', '.woff2': 'file', '.woff': 'file', '.ttf': 'file' },
  legalComments: 'linked', metafile: true,
  define: {
    __FV_OFFICE_MEDIA__: String(office),
    __FV_DEFER_PARSERS__: String(!!plan),
    __FV_PRESENTATIONS__: String(!plan || plan.ids.includes('office-presentation')),
  },
  plugins: [...(plan ? [selection.formatPlugin(plan, buildRoot)] : []), { name: 'pinned-renderer-preloads', setup(builder) {
    if (plan) {
      builder.onResolve({ filter: /^@file-viewer\/web-full$/ },
        () => ({ path: join(buildRoot, 'selected-viewer.mjs') }));
      // The shared presentation bridge lives outside the selected dependency
      // tree. Resolve its bare imports against the same core as the host.
      builder.onResolve({ filter: /^@file-viewer\/(core|pptx|capability-pptx-charts)$/ }, args =>
        dirname(args.importer) === join(runtime, 'src')
          ? builder.resolve(args.path, { resolveDir: buildRoot, kind: args.kind })
          : undefined);
    }
    if (office) {
      builder.onResolve({ filter: /^@file-viewer\/web-full$/ },
        () => ({ path: join(runtime, 'src/office-media.mjs') }));
      builder.onResolve({ filter: /^file-viewer-preload:pdf$/ },
        () => ({ path: 'pdf', namespace: 'not-in-profile' }));
      builder.onLoad({ filter: /^pdf$/, namespace: 'not-in-profile' },
        () => ({ contents: 'export {};', loader: 'js' }));
      // Import only URL defaults, never preset-all's registration side effects.
      builder.onResolve({ filter: /^file-viewer-profile:asset-options$/ },
        () => ({ path: join(dirname(require.resolve('@file-viewer/preset-all')), 'fullAssets.js') }));
    }
    builder.onResolve({ filter: /^file-viewer-preload:/ }, args => {
      const entry = preloads[args.path.slice('file-viewer-preload:'.length)];
      if (!entry) throw new Error(`Unknown preloader: ${args.path}`);
      return { path: join(dirname(require.resolve(entry[0])), entry[1]) };
    });
  } }],
});
if (plan) {
  const inputs = Object.keys(result.metafile.inputs).sort();
  if (inputs.some(file => file.startsWith('../node_modules/'))) {
    throw new Error('Custom build resolved a dependency from the hosted runtime.');
  }
  const { checkInputs, copyNotices, packageWorkers } = await import('../runtime/formats/format-assets.mjs');
  const workers = await packageWorkers(plan, source, buildRoot);
  const files = [...inputs, ...workers];
  await checkInputs(plan, files, upstreamVersion);
  const inventory = await copyNotices(files, buildRoot, source);
  const chartLoader = Object.entries(result.metafile.outputs).find(([, output]) =>
    output.entryPoint === 'node_modules/@file-viewer/capability-pptx-charts/dist/index.js');
  if (!!chartLoader !== plan.ids.includes('office-presentation')) {
    throw new Error('PPTX chart registration does not match the selected renderers.');
  }
  await writeFile(join(source, 'licenses/packages.json'), JSON.stringify(inventory) + '\n');
  await writeFile(join(workspace, 'js-dependency-graph.json'), JSON.stringify({
    profile, upstreamVersion, formats: plan.formats, rendererIds: plan.ids,
    rendererAssetGroups: plan.assetGroups, runtimeInputs: inputs, workerInputs: workers,
    chartRegistration: chartLoader && relative(source, resolve(buildRoot, chartLoader[0])).replaceAll('\\', '/'),
    chunks: Object.keys(result.metafile.outputs).map(path => relative(source, resolve(buildRoot, path))).sort(),
  }, null, 2) + '\n');
}
if (office) {
  const rendererNames = new Set(['archive', 'media', 'presentation', 'ppt',
    'pptx', 'spreadsheet', 'text', 'word']);
  const inputPaths = Object.keys(result.metafile.inputs).sort();
  for (const path of inputPaths) {
    const name = path.match(/node_modules\/@file-viewer\/renderer-([^/]+)\//)?.[1];
    if ((name && !rendererNames.has(name)) || path.includes('/@file-viewer/web-full/')) {
      throw new Error('Unselected renderer leaked into the Office graph: ' + path);
    }
  }
  // esbuild does not follow Worker(new URL(..., import.meta.url)). Preserve
  // that pinned worker's relative path, bundled JS imports, and adjacent WASM.
  const media = dirname(require.resolve('@file-viewer/renderer-media'));
  const worker = await build({ absWorkingDir: runtime, entryPoints: [join(media, 'mp4v.worker.js')],
    outfile: join(source, 'chunks/mp4v.worker.js'), format: 'esm', target: 'es2020',
    bundle: true, minify: true, legalComments: 'linked', metafile: true });
  for (const name of ['mp4v-decoder.wasm', 'AOSP-NOTICE.txt', 'EMSCRIPTEN-LICENSE.txt', 'TOOLCHAIN_THIRD_PARTY_LICENSES.json']) {
    await cp(join(media, 'vendor/mp4v', name), join(source, 'chunks', name));
  }
  await writeFile(join(dirname(source), 'js-dependency-graph.json'), JSON.stringify({
    profile: 'office-media', runtimeInputs: inputPaths, mediaWorkerInputs: Object.keys(worker.metafile.inputs).sort(),
    chunks: [...Object.keys(result.metafile.outputs), ...Object.keys(worker.metafile.outputs)]
      .map(path => relative(source, resolve(runtime, path))).sort(),
    rendererAssetGroups: [...officeGroups].sort(),
  }, null, 2) + '\n');
}
for (const file of ['index.html', 'loader.mjs', 'shell.css', 'probe-worker.mjs']) await cp(join(runtime, 'src', file), join(source, file));
// Tiny WASM module exporting answer() -> 42; used only by explicit diagnostics.
await writeFile(join(source, 'probe.wasm'), Buffer.from('0061736d010000000105016000017f03020100070a0106616e7377657200000a06010400412a0b', 'hex'));

const packs = {
  base: 'file_viewer_flutter_assets',
  cad: 'file_viewer_flutter_assets_cad',
  drawing: 'file_viewer_flutter_assets_drawing',
  typst: 'file_viewer_flutter_assets_typst',
};
if (profile) {
  for (const key of ['cad', 'drawing', 'typst']) {
    if (!assetGroups.includes(key)) delete packs[key];
  }
  await writeFile(join(workspace, 'packs.json'), JSON.stringify(packs) + '\n');
}
const files = new Map(Object.keys(packs).map(key => [key, []]));
const assetDirectories = new Map(Object.keys(packs).map(key => [key, new Set(['assets/'])]));
for (const name of Object.values(packs)) {
  await rm(join(packRoot, name, 'assets'), { recursive: true, force: true });
  await mkdir(join(packRoot, name, 'assets'), { recursive: true });
}
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) { await walk(path); continue; }
    if (!entry.isFile()) throw new Error(`Non-regular runtime resource: ${path}`);
    const logical = relative(source, path).replaceAll('\\', '/');
    // Retain the full upstream install receipt and verify its hashes above.
    // The SDK migration guide belongs to the build input, not the app runtime.
    if (logical === 'vendor/ppt/README.md') continue;
    const pack = logical.startsWith('wasm/cad/') ? 'cad' : logical.startsWith('vendor/drawio/') ? 'drawing' : logical.startsWith('wasm/typst/') ? 'typst' : 'base';
    if (!packs[pack]) throw new Error('Unselected resource reached this build: ' + logical);
    const destination = join(packRoot, packs[pack], 'assets', logical);
    await mkdir(dirname(destination), { recursive: true });
    await cp(path, destination);
    assetDirectories.get(pack).add(`assets/${dirname(logical) === '.' ? '' : `${dirname(logical)}/`}`);
    const data = await readFile(path);
    files.get(pack).push({ path: logical, size: data.length,
      contentType: contentType(logical), sha256: createHash('sha256').update(data).digest('hex') });
  }
}
function contentType(path) {
  const extension = path.split('.').at(-1).toLowerCase();
  return ({ html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
    mjs: 'text/javascript; charset=utf-8', js: 'text/javascript; charset=utf-8',
    json: 'application/json', wasm: 'application/wasm', svg: 'image/svg+xml',
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
    webp: 'image/webp', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf',
    otf: 'font/otf', txt: 'text/plain; charset=utf-8', xml: 'application/xml' })[extension] || 'application/octet-stream';
}
await walk(source);
for (const [key, name] of Object.entries(packs)) {
  const directory = join(packRoot, name);
  const entries = files.get(key).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const total = entries.reduce((sum, file) => sum + file.size, 0);
  if (total >= 200 * 1024 * 1024) throw new Error(`${name} exceeds its uncompressed resource budget.`);
  const manifest = { protocolVersion: 1, package: name, upstreamVersion, files: entries };
  await writeFile(join(directory, 'assets/manifest.json'), `${JSON.stringify(manifest)}\n`);
  await cp(join(root, 'LICENSE'), join(directory, 'LICENSE'));
  // Each shard retains the original upstream attribution ledger, even when its
  // own resource directory contains a narrower subset of the distribution.
  for (const file of ['THIRD_PARTY_LICENSES.txt', 'THIRD_PARTY_LICENSES.assets.json']) {
    await cp(join(upstreamDist, file), join(directory, file));
  }
  await writeFile(join(directory, 'pubspec.yaml'),
    `# Generated by tool/build-runtime.mjs from immutable public npm inputs.\nname: ${name}\ndescription: Offline ${key} resources for File Viewer Flutter.\nversion: ${version}\nrepository: https://github.com/flyfish-dev/file-viewer-flutter\nenvironment:\n  sdk: '>=3.13.0 <4.0.0'\n  flutter: '>=3.47.0'\ndependencies:\n  flutter:\n    sdk: flutter\nflutter:\n  assets:\n${[...assetDirectories.get(key)].sort().map(path => `    - ${path}`).join('\n')}\n`);
  if (key === 'drawing') {
    // The immutable upstream browser viewer contains a public Google OAuth
    // client identifier, not a client secret. Scope the pub detector exception
    // to that exact upstream file; do not suppress the package's other files.
    await writeFile(join(directory, 'pubspec.yaml'),
      `${await readFile(join(directory, 'pubspec.yaml'), 'utf8')}false_secrets:\n  - /assets/vendor/drawio/viewer-static.min.js\n`);
  }
  // Package documentation is maintained release history, not generated bytes.
  await createPackageDoc(join(directory, 'README.md'), `# ${name}\n\nVersion-locked offline assets for file_viewer_flutter.\n\nGenerated from public File Viewer ${upstreamVersion}. Keep the included upstream license texts, notices and source offers.\n`);
  await createPackageDoc(join(directory, 'CHANGELOG.md'), `# ${version}\n\nInitial offline resource package.\n`);
  await writeFile(join(directory, '.pubignore'), '!**\n.dart_tool/\nbuild/\npubspec.lock\n');
  console.log(`${name}: ${entries.length} files, ${(total / 1024 / 1024).toFixed(1)} MiB`);
}
console.log(`Built offline runtime from public File Viewer ${upstreamVersion}.`);
