// Installs the offline copy, cuts the network, starts the app again and plays the
// whole browser test of one or more games on a phone.
//
//   npm run test:offline              Coloring
//   npm run test:offline -- care      any other game

import { DRIVERS } from './browser/drivers.mjs';
import { launch, openApp, serve } from './browser/harness.mjs';

const games = process.argv.slice(2);
let failed = 0;
const browser = await launch();
for (const id of games.length ? games : ['coloring']) {
  const site = await serve();
  const { t, page, context, errors } = await openApp(browser, site.url, { size: 'phone', seed: 6 });
  try {
    const installed = await page.evaluate(() => {
      navigator.serviceWorker.register('sw.js');
      const active = navigator.serviceWorker.ready.then(({ active: worker }) => worker.state === 'activated' || new Promise(done => worker.addEventListener('statechange', () => worker.state === 'activated' && done(true))));
      return Promise.race([active, new Promise(done => setTimeout(() => done(false), 60000))]);
    });
    if (!installed) throw new Error('the offline copy was not installed within a minute');
    await context.setOffline(true);
    site.close();
    errors.length = 0;
    await page.reload();
    await t.passIntro();
    await t.open(id);
    await DRIVERS[id](t);
    if (errors.length) throw new Error(errors.join('; '));
    console.log(`✓ ${id} plays to the end without a network`);
  } catch (error) {
    failed++;
    console.error(`✗ ${id} offline: ${error.message.split('\n')[0]}`);
  }
  await context.close();
}
await browser.close();
process.exitCode = failed ? 1 : 0;
