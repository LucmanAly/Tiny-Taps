// Shared pieces for the browser tests: a tiny static server, an app opened
// past its intro, and touch gestures. Development only, never shipped.
// Needs Playwright; PLAYWRIGHT_MODULE and BROWSER_EXECUTABLE may point at an
// existing installation.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const SIZES = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  landscape: { width: 844, height: 390 },
};

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff': 'font/woff',
};

export async function serve(root = ROOT) {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.join(root, pathname);
    if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

export function launch() {
  return chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE || undefined,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
}

// Runs in the page before the app: skips the intro, seeds saved data once,
// and counts every sound the app starts (`window.__sounds`). The silent
// sample that unlocks iOS audio on each touch is not counted.
function prepare({ storage, seed }) {
  sessionStorage.setItem('tinytaps-intro-seen', '1');
  localStorage.setItem('tinytaps-intro-seen', '1');
  if (!sessionStorage.getItem('test-seeded')) {
    sessionStorage.setItem('test-seeded', '1');
    for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  }
  if (seed != null) {
    let s = seed;
    Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    window.__reseed = () => { s = seed; };
  }
  window.__sounds = 0;
  window.__spoken = [];
  const AC = window.AudioContext;
  for (const make of ['createOscillator', 'createBufferSource']) {
    const original = AC.prototype[make];
    AC.prototype[make] = function (...args) {
      const node = original.apply(this, args);
      const start = node.start.bind(node);
      node.start = (...when) => {
        if (make === 'createOscillator' || (node.buffer && node.buffer.duration > 0.05)) window.__sounds++;
        return start(...when);
      };
      return node;
    };
  }
  if (window.speechSynthesis) {
    speechSynthesis.speak = u => {
      window.__spoken.push(u.text);
      setTimeout(() => { if (u.onstart) u.onstart(); if (u.onend) u.onend(); }, 60);
    };
  }
}

export async function openApp(browser, url, { size = 'phone', storage = {}, seed = null, reducedMotion = 'no-preference' } = {}) {
  const viewport = SIZES[size];
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion });
  await context.addInitScript(prepare, { storage, seed });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  await page.goto(url);
  const t = driver(page, viewport, size);
  await t.passIntro();
  return { context, page, errors, t };
}

function driver(page, viewport, size) {
  const t = {
    page, size, w: viewport.width, h: viewport.height,
    sleep: ms => page.waitForTimeout(ms),
    sounds: () => page.evaluate(() => window.__sounds),
    saved: key => page.evaluate(k => localStorage.getItem(k), key),
    savedJson: async (key, fallback = null) => JSON.parse(await t.saved(key) || 'null') ?? fallback,
    progress: async id => ((await t.savedJson('tinytaps-progress-v1', { games: {} })).games[id]) || { plays: 0, wins: 0, misses: 0, level: 1 },
    until: (fn, arg, timeout = 8000) => page.waitForFunction(fn, arg, { timeout, polling: 50 }),

    // Centres of every visible match, with the picture it shows.
    boxes: selector => page.$$eval(selector, nodes => nodes.map(n => {
      const r = n.getBoundingClientRect();
      const img = n.tagName === 'IMG' ? n : n.querySelector('img');
      return {
        x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height,
        left: r.left, top: r.top, right: r.right, bottom: r.bottom,
        img: img ? img.getAttribute('src') : null, id: n.dataset.id || null,
      };
    }).filter(b => b.w > 0 && b.h > 0)),
    box: async selector => {
      await page.waitForSelector(selector, { state: 'visible' });
      return (await t.boxes(selector))[0];
    },
    tapAt: (x, y) => page.touchscreen.tap(x, y),
    tap: async target => {
      const b = typeof target === 'string' ? await t.box(target) : target;
      await page.touchscreen.tap(b.x, b.y);
    },
    // A finger that presses at the first point, rests there for `hold` ms and
    // travels through the rest.
    stroke: async (points, { step = 14, pause = 6, hold = 0 } = {}) => {
      const cdp = await page.context().newCDPSession(page);
      const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
      await send('touchStart', points[0]);
      if (hold) await page.waitForTimeout(hold);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
        for (let k = 1; k <= n; k++) {
          await send('touchMove', { x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n });
          if (pause) await page.waitForTimeout(pause);
        }
      }
      await send('touchEnd');
      await cdp.detach();
    },
    drag: (from, to) => t.stroke([from, to], { step: 28 }),
    // Runs `action` and reports whether it made any sound within a second.
    makesSound: async action => {
      const before = await t.sounds();
      await action();
      try { await t.until(n => window.__sounds > n, before, 1000); return true; } catch (e) { return false; }
    },

    // A touch either unlocks the intro's sound or skips it. Wait after each
    // one, so a second touch can never land on the menu it just revealed.
    passIntro: async () => {
      const arrived = '.menu-card, .who-card, .goodnight';
      for (let i = 0; i < 12; i++) {
        if (await page.locator(arrived).count()) return;
        await page.touchscreen.tap(viewport.width / 2, viewport.height / 2);
        try { await page.waitForSelector(arrived, { timeout: 700 }); return; } catch (e) { /* touch again */ }
      }
      throw new Error('The intro never reached the menu');
    },
    home: async () => {
      if (await page.locator('.menu-grid').count()) return;
      const back = page.locator('button[aria-label="Back to Tiny Taps"]');
      if (await back.count()) await back.tap();
      else await page.locator('.home-btn').tap();
      await page.waitForSelector('.menu-grid');
    },
    menuIds: () => page.$$eval('.menu-card[data-game]', cards => cards.map(c => c.dataset.game)),
    allGames: async () => {
      await t.home();
      const more = page.locator('.more-card').filter({ hasText: 'More Games' });
      if (await more.count()) { await more.tap(); await page.waitForTimeout(80); }
      return t.menuIds();
    },
    open: async id => {
      await t.allGames();
      // The app ignores a second launch within 600 ms of the last one.
      await page.waitForTimeout(620);
      const card = page.locator(`.menu-card[data-game="${id}"]`);
      await card.scrollIntoViewIfNeeded();
      // Big scenes take long to paint on a busy machine without a graphics chip.
      await card.tap({ timeout: 25000 });
      await page.waitForSelector('.game-stage');
      await page.waitForTimeout(450);
    },
  };
  return t;
}
