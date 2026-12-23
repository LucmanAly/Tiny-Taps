// Updates a device full of version 5.33 data (scripts/browser/saved-family.mjs)
// to this version in a real browser and checks that nothing a child made is
// lost, each child keeps their own things, and menus follow renamed games.
import assert from 'node:assert/strict';
import { launch, openApp, serve } from './browser/harness.mjs';
import { FAMILY, GARDEN, KEEPSAKES } from './browser/saved-family.mjs';
import { MERGED, mergeMenu, mergeProgress } from '../js/engine/migrate.js';

// Puzzle Fit took in Shapes under its own name, so its own entries may change.
const grown = id => id in (MERGED[id] || {});
const parts = MERGED.puzzle, olds = Object.keys(parts);
const menu = (hidden, home, more) => mergeMenu({ hidden, home, more }, 'puzzle', olds);
assert.deepEqual(menu(['shapes'], ['music', 'puzzle'], ['shapes']), { hidden: ['shapes'], home: ['music', 'puzzle'], more: ['shapes'] }, 'still in its own place');
assert.deepEqual(menu(null, ['shapes', 'music'], ['care', 'puzzle']), { hidden: null, home: ['puzzle', 'shapes', 'music'], more: ['care'] }, 'moves up to where Shapes was');
assert.deepEqual(menu(null, ['shapes', 'music', 'puzzle'], []), { hidden: null, home: ['puzzle', 'shapes', 'music'], more: [] }, 'moves up within one list');
assert.deepEqual(menu(['puzzle'], ['puzzle', 'music'], ['shapes']), { hidden: [], home: ['music'], more: ['puzzle', 'shapes'] }, 'shown where Shapes was');
assert.deepEqual(menu(['puzzle', 'shapes'], ['music'], ['shapes', 'puzzle']), { hidden: ['puzzle', 'shapes'], home: ['music'], more: ['puzzle', 'shapes'] }, 'both hidden: stays hidden');
assert.deepEqual(mergeProgress({ games: { music: {} }, recent: [] }, 'puzzle', parts), { games: { music: {} }, recent: [] });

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
// Opens the collection and counts the stickers a child really earned: everybody has
// six more to start with.
const earned = async page => {
  await page.locator('.sb-album-btn').tap();
  const { STARTERS } = await page.evaluate(() => import('/js/engine/stickers.js').then(m => ({ STARTERS: m.STARTERS })));
  const ids = await page.$$eval('.sticker-cell.earned', cells => cells.map(c => c.dataset.id));
  for (const id of STARTERS) assert.ok(ids.includes(id), `${id} is missing`);
  const list = await page.evaluate(() => import('/js/engine/stickers.js').then(m => [...m.earned()]));
  for (const id of list) assert.ok(ids.includes(id), `${id} is lost`);
  await page.locator('.sb-close').tap();
  return list.length;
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
    // Everything Ada stuck on the farm is still there, at its old place.
    const look = () => page.evaluate(() => document.querySelector('.sb')?.look?.());
    await t.until(() => document.querySelector('.sb')?.look?.().state === 'pack', null, 20000);
    const farm = await look();
    assert.equal(farm.page, 'farm');
    assert.deepEqual(farm.stickers.map(b => b.id).sort(), ['dog', 'toy:car']);
    assert.equal(await earned(page), 6);
    await page.locator('.sb-album-btn').tap();
    await page.locator('.sb-page').nth(2).tap();
    await t.until(() => { const l = document.querySelector('.sb').look(); return l.page === 'ocean' && l.state === 'pack'; }, null, 20000);
    assert.deepEqual((await look()).stickers.map(b => b.id), ['cat']);
    assert.deepEqual(await t.savedJson('tinytaps-sticker-scenes'), JSON.parse(KEEPSAKES['tinytaps-sticker-scenes'] || FAMILY['tinytaps-sticker-scenes']), 'looking changes nothing');
    await t.open('music');
    await page.locator('.view-switch').tap();
    await page.waitForSelector('.music-chip');
    assert.equal(await page.locator('.music-chip').count(), 2);
    await t.home();
    await page.locator('.child-chip').tap();
    await play(t, 'Ben');
    await t.open('stickers');
    assert.equal(await earned(page), 2);
    await t.open('music');
    await page.locator('.view-switch').tap();
    await page.waitForSelector('.music-chip');
    assert.equal(await page.locator('.music-chip').count(), 1);
  }),

  check('the unfinished picture, gallery and silly face come back', async (t, page) => {
    await play(t, 'Ada');
    await t.open('coloring');
    await t.until(() => document.querySelector('.cz')?.look().state === 'color');
    assert.equal((await page.evaluate(() => document.querySelector('.cz').look())).ops, 2, 'both parts are still painted');
    const fill = await page.$eval('.cz-page [data-region="body"]', n => (n.getAttribute('fill') || n.style.fill).toLowerCase());
    assert.equal(fill, '#1e88e5');
    await page.locator('.gallery-btn').tap();
    assert.equal(await page.locator('.gallery-overlay img, .gallery-overlay svg[viewBox="0 0 100 100"]').count(), 2);
    await page.reload();
    await t.passIntro();
    await play(t, 'Ada');
    await t.open('faces');
    // The face Ada made is the first star of the show, and stays as it was.
    await t.until(() => document.querySelector('.fc')?.look().face);
    const { base, parts } = await page.evaluate(() => document.querySelector('.fc').look().face), kept = JSON.parse(KEEPSAKES['tinytaps-faces']);
    assert.deepEqual({ base, parts }, kept);
    await page.locator('.view-switch').tap();
    await t.until(() => document.querySelector('.fc-room'));
    assert.deepEqual((await page.evaluate(() => document.querySelector('.fc-room').look())).face, kept);
    const { wall, ...own } = await t.savedJson('tinytaps-faces');
    assert.deepEqual(own, kept);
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
    for (const id of ['care', 'pattern']) assert.ok(!ada.includes(id), `${id} reappeared`);
    // Only one of its two old games was hidden, so the merged one is there.
    assert.ok(ada.includes('numbers'), 'numbers went missing');
    assert.ok(ada.includes('puzzle'), 'Shapes was visible, so Puzzle Fit has to be');
    assert.ok(!ada.includes('shapes'));
    await t.page.locator('.more-card').filter({ hasText: 'My Games' }).tap();
    await t.page.locator('.child-chip').tap();
    await play(t, 'Ben');
    assert.deepEqual(await t.menuIds(), ['playhouse', 'care', 'music', 'bubblepop', 'hideseek', 'coloring', 'puzzle', 'babyboo', 'boocrew', 'homes']);
  }),

  check('merged games keep their progress, and the old entries stay as they were', async (t, page) => {
    const merged = new Set(Object.keys(MERGED));
    for (const suffix of ['', '::c2']) {
      const old = JSON.parse(FAMILY[`tinytaps-progress-v1${suffix}`]);
      const now = await t.savedJson(`tinytaps-progress-v1${suffix}`);
      for (const [id, game] of Object.entries(old.games)) if (!grown(id)) assert.deepEqual(now.games[id], game, `${id}${suffix} changed`);
      for (const [id, parts] of Object.entries(MERGED)) {
        const before = Object.entries(old.games).filter(([oldId]) => oldId in parts);
        const game = now.games[id];
        if (!before.length) { assert.ok(!game, `${id}${suffix} came from nowhere`); continue; }
        const sum = field => before.reduce((n, [, g]) => n + g[field], 0);
        assert.deepEqual([game.plays, game.wins, game.misses], [sum('plays'), sum('wins'), sum('misses')]);
        // The lowest level of all its old games; one never played counts as 1.
        assert.equal(game.level, Math.min(...Object.keys(parts).map(oldId => (old.games[oldId] || { level: 1 }).level)));
        for (const [oldId, g] of before) for (const [name, d] of Object.entries(g.details)) assert.deepEqual(game.details[parts[oldId] ? `${parts[oldId]}:${name}` : name], d);
      }
      assert.deepEqual([now.totalPlays, now.totalWins, now.totalMisses], [old.totalPlays, old.totalWins, old.totalMisses]);
      // Every id an older version of the app looks for is still in its lists.
      for (const list of ['hidden', 'home-games', 'more-games']) {
        const key = `tinytaps-${list}${suffix}`;
        if (FAMILY[key]) assert.deepEqual((await t.savedJson(key)).filter(id => !merged.has(id)), JSON.parse(FAMILY[key]).filter(id => !grown(id)), key);
      }
    }
    // It happens once: a parent who then shows the game does not lose it again.
    const hidden = (await t.savedJson('tinytaps-hidden')).filter(id => id !== 'care');
    await page.evaluate(list => localStorage.setItem('tinytaps-hidden', JSON.stringify(list)), hidden);
    await page.reload();
    await t.passIntro();
    await play(t, 'Ada');
    assert.ok((await t.allGames()).includes('care'), 'a game a parent showed again was hidden again');
  }),
]);
await browser.close();
server.close();

for (const [name, error] of results) console.log(error ? `✗ ${name}\n   ${error}` : `✓ ${name}`);
if (results.some(r => r[1])) process.exit(1);
