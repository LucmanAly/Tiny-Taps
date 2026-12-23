// Every check and every browser test, side by side: npm run test:all. It takes
// about six minutes on four cores. Four things run at once, but never more than
// three of the long games, or slow computers miss moments a finger would catch.
//
//   npm run test:all -- care    plays Animal Care, not Coloring, without a network

import { spawn } from 'node:child_process';
import { DRIVERS } from './browser/drivers.mjs';

const LONG = ['coloring', 'trace', 'music', 'vehicles', 'paintpots', 'faces', 'animals', 'memory', 'stickers'];
const games = Object.keys(DRIVERS);
const play = id => [id, 'scripts/test-games-browser.mjs', id];
const long = [...LONG.filter(id => games.includes(id)).map(play), ['offline', 'scripts/test-offline-browser.mjs', process.argv[2] || 'coloring']];
const short = [['check', 'scripts/check.mjs'], ['check Baby Boo', 'scripts/check-babyboo.mjs'], ['saved data', 'scripts/test-migration-browser.mjs'], ...games.filter(id => !LONG.includes(id)).map(play)];

const failures = [], started = Date.now();
function run([name, file, ...args]) {
  return new Promise(done => {
    const from = Date.now(), child = spawn(process.execPath, [file, ...args], { cwd: new URL('..', import.meta.url) });
    let text = '';
    child.stdout.on('data', part => { text += part; });
    child.stderr.on('data', part => { text += part; });
    child.on('close', code => {
      if (code) failures.push([name, text]);
      console.log(`${code ? '✗' : '✓'} ${name} (${Math.round((Date.now() - from) / 1000)} s)`);
      done();
    });
  });
}
async function worker(...queues) { for (const queue of queues) while (queue.length) await run(queue.shift()); }
await Promise.all([worker(long, short), worker(long, short), worker(short, long), worker(short)]);

for (const [name, text] of failures) console.error(`\n== ${name}\n${text.trim().split('\n').slice(-12).join('\n')}`);
console.log(`\n${failures.length ? `${failures.length} failed` : 'Everything passed'} in ${Math.round((Date.now() - started) / 1000)} s.`);
process.exitCode = failures.length ? 1 : 0;
