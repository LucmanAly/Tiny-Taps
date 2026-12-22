// Opens and plays every game on the menu in a real browser, at phone and
// tablet size. For each game: it must launch, answer touches as its driver in
// scripts/browser/drivers.mjs expects, leave cleanly, and raise no error.
//   npm run test:games                 every game, phone and tablet
//   npm run test:games -- care puzzle  only these games
import { launch, openApp, serve } from './browser/harness.mjs';
import { DRIVERS } from './browser/drivers.mjs';

const only = process.argv.slice(2);
const started = Date.now();
const server = await serve();
const browser = await launch();
const failures = [];
let played = 0;

const storage = {
  'tinytaps-stickers': JSON.stringify(['dog', 'cat', 'toy:car', 'food:carrot']),
};

const probe = await openApp(browser, server.url, { storage });
const ids = await probe.t.allGames();
await probe.context.close();
for (const id of ids) if (!DRIVERS[id]) failures.push(`${id} has no driver in scripts/browser/drivers.mjs`);
for (const id of Object.keys(DRIVERS)) if (!ids.includes(id)) failures.push(`${id} has a driver but is not on the menu`);

const jobs = ['phone', 'tablet'].flatMap(size => ids
  .filter(id => DRIVERS[id] && (!only.length || only.includes(id)))
  .map(id => ({ size, id })));

async function worker(size) {
  const { context, errors, t } = await openApp(browser, server.url, { size, storage });
  for (;;) {
    const i = jobs.findIndex(j => j.size === size);
    if (i < 0) break;
    const { id } = jobs.splice(i, 1)[0];
    errors.length = 0;
    try {
      await t.open(id);
      await DRIVERS[id](t);
      await t.home();
      await t.sleep(250);       // a stale timer would raise its error here
      if (errors.length) throw new Error(errors.join(' | '));
      played++;
    } catch (e) {
      const [, line] = /drivers\.mjs:(\d+)/.exec(e.stack) || [];
      failures.push(`${id} (${size}): ${e.message.split('\n')[0]}${line ? ` (drivers.mjs:${line})` : ''}`);
      await t.page.reload();
      await t.passIntro();
    }
  }
  await context.close();
}
await Promise.all(['phone', 'phone', 'tablet', 'tablet'].map(worker));
await browser.close();
server.close();

const seconds = Math.round((Date.now() - started) / 1000);
if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`${failures.length} problem(s), ${played} game runs passed in ${seconds} s.`);
  process.exit(1);
}
console.log(`Played ${played} game runs (${ids.length} games, phone and tablet) without errors in ${seconds} s.`);
