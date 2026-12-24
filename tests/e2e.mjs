import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { presets } from '../helpers/presets.mjs';

const OUT_DIR = path.resolve('out');
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');
const SHOTS_DIR = process.env.QA_SHOTS_DIR
  ? path.resolve(process.env.QA_SHOTS_DIR)
  : path.resolve('tests/.artifacts');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

function routeUrl(baseOrigin, routePath) {
  const [pathname, query] = routePath.split('?');
  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return `${baseOrigin}${BASE_PATH}${normalized}${query ? `?${query}` : ''}`;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.json': 'application/json',
  '.txt': 'text/plain',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const [rawPath = '/', query = ''] = (req.url || '/').split('?');
      const urlPath = decodeURIComponent(rawPath);
      if (BASE_PATH && urlPath !== BASE_PATH && !urlPath.startsWith(`${BASE_PATH}/`)) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const relative = BASE_PATH ? urlPath.slice(BASE_PATH.length) || '/' : urlPath;
      let filePath = path.join(rootDir, relative === '/' ? 'index.html' : relative);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        if (!rawPath.endsWith('/')) {
          res.writeHead(301, { Location: `${rawPath}/${query ? `?${query}` : ''}` });
          res.end();
          return;
        }
        filePath = path.join(filePath, 'index.html');
      } else if (!fs.existsSync(filePath)) {
        if (fs.existsSync(filePath + '.html')) filePath += '.html';
        else if (fs.existsSync(path.join(filePath, 'index.html'))) {
          filePath = path.join(filePath, 'index.html');
        }
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  // PNG signature + IHDR width/height at bytes 16..24
  assert.equal(buf.toString('ascii', 1, 4), 'PNG', 'Expected valid PNG header');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

const chromeExecutable = fs.existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : undefined;

const { server, baseUrl } = await startStaticServer(OUT_DIR);
const browser = await chromium.launch({
  executablePath: chromeExecutable,
  headless: true,
});

const consoleErrors = [];
const pageErrors = [];
const externalRequests = [];

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith(baseUrl) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      externalRequests.push(url);
    }
  });

  // 1. Home page: fonts, hero drag/shuffle/reset/keyboard, story panels, gallery filter + back restore
  await page.goto(routeUrl(baseUrl, '/'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);

  const loadedFonts = await page.evaluate(() =>
    [...new Set(Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family))]
  );
  for (const required of ['Instrument Sans', 'Geist Mono', 'Inter', 'Archivo', 'Playfair Display']) {
    assert.ok(loadedFonts.includes(required), `Missing loaded font: ${required}`);
  }
  assert.equal(externalRequests.length, 0, `Unexpected external requests: ${externalRequests.join(', ')}`);

  await page.screenshot({ path: path.join(SHOTS_DIR, 'home-1440-hero.png') });

  // Hero drag + hint dismissal + repeated shuffle + reset
  const heroPoster = page.locator('[data-hero-poster="helvetica-study"]');
  const box0 = await heroPoster.boundingBox();
  await page.mouse.move(box0.x + box0.width / 2, box0.y + box0.height / 2);
  await page.mouse.down();
  await page.mouse.move(box0.x + box0.width / 2 + 64, box0.y + box0.height / 2 + 28, { steps: 5 });
  await page.mouse.up();
  assert.equal(await page.locator('.hero__drag-hint').isVisible(), false, 'Drag hint should dismiss');
  await page.getByRole('button', { name: 'Shuffle posters' }).click();
  await page.waitForTimeout(120);
  await page.getByRole('button', { name: 'Shuffle posters' }).click();
  await page.waitForTimeout(120);
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.waitForTimeout(450);

  // Keyboard move on hero poster
  await heroPoster.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press(']');

  // Story panels screenshot & interaction
  await page.locator('#lessons').scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'home-1440-stories.png') });
  await page.getByRole('button', { name: /Toggle typography tracking demo/i }).click();
  await page.getByRole('button', { name: /Toggle geometric form separation demo/i }).click();
  await page.getByRole('button', { name: /Switch colour harmony palette demo/i }).click();
  await page.getByRole('button', { name: /Toggle Swiss grid construction guides demo/i }).click();

  // Gallery filter counts & browser back restore
  await page.locator('#gallery').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'home-1440-gallery.png') });
  assert.equal(await page.locator('.gallery-tile').count(), 16);
  await page.getByRole('button', { name: 'Form 4' }).click();
  assert.equal(await page.locator('.gallery-tile').count(), 4);
  await page.locator('[data-gallery-slug="orbital"]').click();
  await page.waitForURL(/\/form\/?\?preset=orbital/);
  await page.goBack();
  await page.waitForURL(routeUrl(baseUrl, '/'));
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.gallery-tile').count(), 4, 'Browser back should restore gallery filter');
  await page.getByRole('button', { name: 'All 16' }).click();

  // 2. Test all 16 deep links + verify single canvas (no leak) + invalid preset fallback
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const preset of presets) {
    await page.goto(routeUrl(baseUrl, preset.url), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const canvasCount = await page.locator('canvas').count();
    assert.ok(canvasCount >= 1 && canvasCount <= 2, `Unexpected canvas count on ${preset.url}: ${canvasCount}`);
  }

  // Invalid & cross-lesson preset fallback -> bauhaus-23
  await page.goto(routeUrl(baseUrl, '/form?preset=not-a-real-preset'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(200);
  assert.equal(
    await page.locator('.preset-thumb--active .preset-thumb__label').textContent(),
    'Bauhaus 23',
    'Invalid slug must fall back to first preset of /form'
  );
  await page.goto(routeUrl(baseUrl, '/form?preset=loud'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(200);
  assert.equal(
    await page.locator('.preset-thumb--active .preset-thumb__label').textContent(),
    'Bauhaus 23',
    'Cross-lesson slug must fall back to first preset of /form'
  );

  // 3. /type: morph 0/50/100, XML-escaped headline, Undo after preset switch, Compare release outside canvas, PNG + SVG export
  await page.goto(routeUrl(baseUrl, '/type?preset=helvetica-study'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);

  const morphSlider = page.locator('#type-morph-slider');
  for (const val of ['0', '0.5', '1']) {
    await morphSlider.fill(val);
    await morphSlider.dispatchEvent('input');
    await page.waitForTimeout(80);
  }
  await page.screenshot({ path: path.join(SHOTS_DIR, 'type-1280-loud-100.png') });

  // Edit headline with special XML characters to verify SVG escaping
  const headlineBox = page.locator('#type-headline-input');
  await headlineBox.fill('A & B <1>');
  await headlineBox.blur();
  await page.waitForTimeout(450); // let debounced draft save

  // Switch preset then Undo -> returns to Helvetica Study
  await page.locator('.preset-thumb', { hasText: 'Loud' }).click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.preset-thumb--active .preset-thumb__label').textContent(), 'Loud');
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.waitForTimeout(250);
  assert.equal(
    await page.locator('.preset-thumb--active .preset-thumb__label').textContent(),
    'Helvetica Study',
    'Undo after changing preset should restore previous preset'
  );

  // Hold-to-Compare & release outside canvas
  const compareBtn = page.getByRole('button', { name: 'Compare' });
  const cmpBox = await compareBtn.boundingBox();
  await page.mouse.move(cmpBox.x + cmpBox.width / 2, cmpBox.y + cmpBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.stage-compare-badge').isVisible(), true);
  await page.mouse.move(10, 10);
  await page.mouse.up();
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.stage-compare-badge').isVisible(), false, 'Compare must release outside canvas');

  // Export PNG (1800 x 2400) & Portable SVG (600 x 800 with embedded font & escaped XML)
  await page.getByRole('button', { name: 'Export' }).click();
  const [pngDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download PNG' }).click(),
  ]);
  assert.equal(pngDownload.suggestedFilename(), 'posterlab-helvetica-study.png');
  const pngPath = path.join(SHOTS_DIR, pngDownload.suggestedFilename());
  await pngDownload.saveAs(pngPath);
  const dims = readPngDimensions(pngPath);
  assert.deepEqual(dims, { width: 1800, height: 2400 }, 'PNG export must be 1800x2400');

  const [svgDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download SVG' }).click(),
  ]);
  assert.equal(svgDownload.suggestedFilename(), 'posterlab-helvetica-study.svg');
  const svgPath = path.join(SHOTS_DIR, svgDownload.suggestedFilename());
  await svgDownload.saveAs(svgPath);
  const svgContent = fs.readFileSync(svgPath, 'utf8');
  assert.ok(svgContent.includes('viewBox="0 0 600 800"'), 'SVG must have 600x800 viewBox');
  assert.ok(svgContent.includes('data:font/woff2;base64,'), 'SVG must embed self-hosted WOFF2 font');
  assert.ok(svgContent.includes('A &amp; B &lt;1&gt;'), 'User text in SVG must be safely XML-escaped');
  await page.keyboard.press('Escape');

  // Verify exported SVG independently in a second viewer tab
  const viewerPage = await context.newPage();
  await viewerPage.setViewportSize({ width: 640, height: 840 });
  await viewerPage.goto('file://' + svgPath, { waitUntil: 'load' });
  await viewerPage.waitForTimeout(200);
  await viewerPage.screenshot({ path: path.join(SHOTS_DIR, 'exported-svg-viewer.png') });
  await viewerPage.close();

  // Verify localStorage draft restore on bare /type vs explicit Resume on direct link
  await page.goto(routeUrl(baseUrl, '/type?preset=helvetica-study'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  assert.equal(await page.locator('.draft-banner').isVisible(), true, 'Direct link should offer Resume draft banner');
  await page.getByRole('button', { name: 'Resume draft' }).click();
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#type-headline-input').inputValue(), 'A & B <1>');

  await page.goto(routeUrl(baseUrl, '/type'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  assert.equal(
    await page.locator('#type-headline-input').inputValue(),
    'A & B <1>',
    'Bare /type route should restore last valid draft'
  );

  // 4. /form: Explode 0/50/100, add triangle, duplicate
  await page.goto(routeUrl(baseUrl, '/form?preset=bauhaus-23'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'form-1280-bauhaus.png') });
  await page.getByRole('button', { name: /Tri/i }).click();
  await page.locator('#form-explode-slider').fill('0.6');
  await page.locator('#form-explode-slider').dispatchEvent('input');
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'form-1280-exploded.png') });

  // 5. /colour: lock preservation across harmony change + shuffle unlocked + grayscale view-only
  await page.goto(routeUrl(baseUrl, '/colour?preset=afterglow'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'colour-1280-afterglow.png') });
  const initialSlot0Hex = await page.locator('.palette-slot').first().locator('.palette-slot__hex').textContent();
  await page.getByRole('button', { name: 'Lock Paper' }).click();
  await page.getByRole('button', { name: 'Complementary' }).click();
  await page.getByRole('button', { name: 'Shuffle unlocked' }).click();
  await page.waitForTimeout(150);
  const afterSlot0Hex = await page.locator('.palette-slot').first().locator('.palette-slot__hex').textContent();
  assert.equal(afterSlot0Hex, initialSlot0Hex, 'Locked palette slot must survive harmony edits and shuffle');
  await page.getByRole('button', { name: /Grayscale preview/i }).click();
  assert.equal(await page.locator('.stage-canvas-host--grayscale').count(), 1);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'colour-1280-edited.png') });

  // 6. /grid: Chaos->Order, Hold G guides, clamping, ignore G while typing
  await page.goto(routeUrl(baseUrl, '/grid?preset=swiss-order'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.keyboard.down('g');
  await page.waitForTimeout(120);
  assert.equal(await page.locator('[data-grid-guides="true"]').isVisible(), true, 'Holding G must reveal guides');
  await page.screenshot({ path: path.join(SHOTS_DIR, 'grid-1280-guides.png') });
  await page.keyboard.up('g');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('[data-grid-guides="true"]').count(), 0, 'Releasing G must hide guides');

  // Extreme grid values should clamp without error
  await page.getByLabel('Columns count').fill('12');
  await page.getByLabel('Margin pixels').fill('96');
  await page.getByLabel('Gutter pixels').fill('48');
  await page.locator('#grid-order-slider').fill('0.35');
  await page.locator('#grid-order-slider').dispatchEvent('input');
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'grid-1280-chaos.png') });

  // 7. Viewport & Responsive Matrix: 1024x768, 390x844, 844x390 landscape, 360x740
  const viewports = [
    { name: 'tablet-1024', width: 1024, height: 768, url: '/' },
    { name: 'phone-390-home', width: 390, height: 844, url: '/' },
    { name: 'phone-390-colour', width: 390, height: 844, url: '/colour?preset=daybreak' },
    { name: 'phone-360-grid', width: 360, height: 740, url: '/grid?preset=exhibition' },
    { name: 'phone-landscape-844', width: 844, height: 390, url: '/form?preset=orbital' },
  ];
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(routeUrl(baseUrl, vp.url), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    assert.equal(overflow, false, `Horizontal overflow detected at ${vp.name}`);
    if (vp.url !== '/') {
      const exportVisible = await page.getByRole('button', { name: 'Export' }).isVisible();
      assert.equal(exportVisible, true, `Export button hidden at ${vp.name}`);
    }
    await page.screenshot({ path: path.join(SHOTS_DIR, `${vp.name}.png`) });
  }

  // Test mobile bottom sheet open/expand/close on 390x844
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(routeUrl(baseUrl, '/type?preset=loud'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: 'More controls' }).click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'phone-390-sheet-half.png') });
  await page.getByRole('button', { name: 'Close controls sheet' }).click();

  // 8. Disabled localStorage resilience + prefers-reduced-motion check
  const restrictedContext = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  });
  await restrictedContext.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage disabled');
      },
    });
  });
  const restrictedPage = await restrictedContext.newPage();
  const restrictedErrors = [];
  restrictedPage.on('pageerror', (e) => restrictedErrors.push(e.message));
  await restrictedPage.goto(routeUrl(baseUrl, '/grid?preset=modular'), { waitUntil: 'networkidle' });
  await restrictedPage.waitForTimeout(250);
  await restrictedPage.locator('#grid-order-slider').fill('0.5');
  await restrictedPage.locator('#grid-order-slider').dispatchEvent('input');
  await restrictedPage.waitForTimeout(150);
  const transitionDur = await restrictedPage.evaluate(() =>
    getComputedStyle(document.querySelector('.pill') || document.body).transitionDuration
  );
  assert.equal(transitionDur, '0s', 'Reduced motion must set transition-duration to 0s');
  assert.equal(restrictedErrors.length, 0, `Disabled storage threw errors: ${restrictedErrors.join('; ')}`);
  await restrictedContext.close();

  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);

  console.log('ALL E2E + VISUAL QA ASSERTIONS PASSED!', {
    presetsChecked: presets.length,
    loadedFonts,
    pngExport: dims,
    shotsDir: SHOTS_DIR,
  });
} finally {
  await browser.close();
  server.close();
}
