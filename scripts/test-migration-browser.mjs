// Updates a device full of version 5.33 data (scripts/browser/saved-family.mjs)
// to this version in a real browser and checks that nothing a child made is
// lost, each child keeps their own things, and menus follow renamed games.
import assert from 'node:assert/strict';
import { launch, openApp, serve } from './browser/harness.mjs';
import { FAMILY, GARDEN, KEEPSAKES } from './browser/saved-family.mjs';

const server = await serve();
const browser = await launch();
const results = [];

async function check(name, run) {
  let app;
  try {
    app = await openApp(browser, server.url, { storage: FAMILY });
    await run(app.t, app.page);
    if (app.errors.length) throw new Error(app.errors.join(' | '));
    results.push([name]);
  } catch (e) {
    results.push([name, e.message.split('\n').slice(0, 12).join('\n   ')]);
  } finally {
    if (app) await app.context.close();
  }
}

const play = async (t, name) => {
  await t.page.locator('.who-card').filter({ hasText: name }).tap();
  await t.page.waitForSelector('.menu-grid');
};
const dump = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));

await Promise.all([
  check('every keepsake survives the update untouched, for both children', async (t, page) => {
    const saved = await dump(page);
    for (const [key, value] of Object.entries(KEEPSAKES)) assert.equal(saved[key], value, key);
    for (const [key, value] of Object.entries(FAMILY)) {
      assert.ok(key in saved, `${key} disappeared`);
      if (/stickers|wins|tunes|photos|garden|children|volume|celebrations/.test(key)) assert.equal(saved[key], value, key);
    }
    assert.deepEqual(await page.$$eval('.who-name', names => names.map(n => n.textContent)), ['Ada', 'Ben']);
  }),

  check('stickers, scenes and tunes open again, each child with their own', async (t, page) => {
    await play(t, 'Ada');
    await t.open('stickers');
    await page.locator('.sticker-tab').nth(0).tap();
    assert.equal(await page.locator('.sticker-cell.earned').count(), 6);
    await page.locator('.sticker-tab').nth(1).tap();
    assert.equal(await page.locator('.scene-sticker').count(), 2);
    await t.open('music');
    assert.equal(await page.locator('.music-chip').count(), 2);
    await t.home();
    await page.locator('.child-chip').tap();
    await play(t, 'Ben');
    await t.open('stickers');
    assert.equal(await page.locator('.sticker-cell.earned').count(), 2);
    await t.open('music');
    assert.equal(await page.locator('.music-chip').count(), 1);
  }),

  check('the unfinished picture, gallery and silly face come back', async (t, page) => {
    await play(t, 'Ada');
    await t.open('coloring');
    await t.until(() => document.querySelector('.color-pic [data-region="body"]'));
    await t.sleep(200);
    const fill = await page.$eval('.color-pic [data-region="body"]', n => (n.getAttribute('fill') || n.style.fill).toLowerCase());
    assert.equal(fill, '#1e88e5');
    await page.locator('.gallery-btn').tap();
    assert.equal(await page.locator('.gallery-overlay img, .gallery-overlay svg[viewBox="0 0 100 100"]').count(), 2);
    await page.reload();
    await t.passIntro();
    await play(t, 'Ada');
    await t.open('faces');
    assert.equal(await page.locator('.fc-parts > g').count(), 3);
    assert.equal(await t.saved('tinytaps-gallery'), KEEPSAKES['tinytaps-gallery']);
  }),

  check('the Play House garden, photos and outfit survive a visit', async (t) => {
    await play(t, 'Ada');
    await t.open('playhouse');
    await t.sleep(2500);
    await t.home();
    const garden = await t.savedJson('tinytaps-playhouse-garden');
    assert.deepEqual(garden.heap, GARDEN.heap);
    assert.deepEqual(garden.grown, GARDEN.grown);
    assert.deepEqual(garden.plots.map(p => p.k || null), GARDEN.plots.map(p => p.k || null));
    assert.equal(await t.saved('tinytaps-playhouse-photos'), KEEPSAKES['tinytaps-playhouse-photos']);
    assert.equal(await t.saved('tinytaps-playhouse-outfit'), '1');
  }),

  check('hidden games stay hidden and a hand-made menu keeps its order', async (t) => {
    await play(t, 'Ada');
    const ada = await t.allGames();
    for (const id of ['wash', 'feedme', 'sort', 'pattern', 'numberbook']) assert.ok(!ada.includes(id), `${id} reappeared`);
    await t.page.locator('.more-card').filter({ hasText: 'My Games' }).tap();
    await t.page.locator('.child-chip').tap();
    await play(t, 'Ben');
    assert.deepEqual(await t.menuIds(), ['playhouse', 'feedme', 'music', 'bubbles', 'peekaboo', 'coloring', 'puzzle', 'babyboo', 'boocrew']);
  }),
]);
await browser.close();
server.close();

for (const [name, error] of results) console.log(error ? `✗ ${name}\n   ${error}` : `✓ ${name}`);
if (results.some(r => r[1])) process.exit(1);
