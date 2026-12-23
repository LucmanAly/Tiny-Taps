// One driver per game: how a child would play it, and what must happen.
// The test fails if a registered game has no driver, so adding a game means
// saying here how it is played. `t` comes from harness.mjs.
import assert from 'node:assert/strict';

// Scenes slow down on a busy machine (a frame never counts for more than 50 ms),
// so what follows an animation gets plenty of time.
const PATIENT = 20000;
const won = async (t, id, n = 1) => t.until(
  ([key, min]) => ((JSON.parse(localStorage.getItem('tinytaps-progress-v1') || '{}').games || {})[key] || {}).wins >= min,
  [id, n], PATIENT,
);

// Tap choices until the round is won, wrong ones first where possible.
async function choose(t, id, selector, isRight = null) {
  const before = (await t.progress(id)).wins;
  let list = await t.boxes(selector);
  assert.ok(list.length >= 2, `${id} should offer choices`);
  if (isRight) list = [...list].sort((a, b) => isRight(a) - isRight(b));
  for (const box of list) {
    assert.ok(await t.makesSound(() => t.tap(box)), `${id} stayed silent on a tap`);
    if ((await t.progress(id)).wins > before) return;
  }
  assert.fail(`${id}: no choice won the round`);
}

export const DRIVERS = {
  boocrew: async t => {
    const frame = t.page.frameLocator('iframe[title="Boo Crew"]');
    await frame.locator('body').waitFor();
    await t.sleep(900);
    await t.tapAt(t.w / 2, t.h * 0.58);
    await t.sleep(500);
    assert.ok(await t.page.locator('.home-btn').isHidden(), 'Boo Crew uses its own home button');
  },

  babyboo: async t => {
    await t.page.locator('.bb-loading').waitFor({ state: 'hidden' });
    const hit = name => t.page.locator(`.bb-hit[data-target="${name}"]`).tap({ force: true });
    await hit('basket');
    await t.until(() => document.querySelector('.bb-world').dataset.held === 'candy');
    await hit('monster');
    await t.until(() => document.querySelector('.bb-world').dataset.shared === 'true');
    assert.ok(await t.saved('tinytaps-babyboo-v1'), 'Baby Boo saves the adventure');
  },

  playhouse: async t => {
    await t.page.waitForSelector('canvas');
    await t.sleep(1800);
    assert.ok(await t.makesSound(() => t.tapAt(t.w * 0.15, t.h * 0.8)), 'tapping the brother is silent');
    await t.stroke([{ x: t.w * 0.8, y: t.h * 0.3 }, { x: t.w * 0.2, y: t.h * 0.3 }], { pause: 10 });
    await t.sleep(300);
  },

  // Level 1 finds somebody behind every tap. Then the game is opened again at
  // level 3, where a shadow and a voice ask for one animal: a wrong one first.
  hideseek: async t => {
    const places = () => t.page.$$eval('.hs-spot', nodes => nodes.map(n => {
      const r = n.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height * 0.6, w: r.width, animal: n.dataset.animal };
    }));
    const open = mode => t.until(m => {
      const { dataset } = document.querySelector('.hs') || { dataset: {} };
      return dataset.open === 'yes' && dataset.mode === m;
    }, mode, 12000);
    await open('peek');
    const hidden = await places();
    assert.ok(hidden.length >= 3, 'somebody should hide in several places');
    for (const place of hidden) {
      assert.ok(place.w > 130, 'a hiding place should be big');
      assert.ok(await t.makesSound(() => t.tap(place)), 'finding an animal was silent');
    }
    await won(t, 'hideseek');
    assert.equal((await t.progress('hideseek')).wins, 1, 'a whole peekaboo round is one win');
    await t.page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('tinytaps-progress-v1'));
      Object.assign(saved.games.hideseek, { level: 3, momentum: 0 });
      localStorage.setItem('tinytaps-progress-v1', JSON.stringify(saved));
    });
    await t.page.reload();
    await t.passIntro();
    await t.open('hideseek');
    for (const [i, mode] of ['shadow', 'sound'].entries()) {
      await open(mode);
      await t.sleep(700);
      const target = await t.page.$eval('.hs', n => n.dataset.target);
      const all = await places();
      if (!i) {
        assert.ok(await t.makesSound(() => t.tap(all.find(p => p.animal !== target))), 'a wrong animal was silent');
        await t.until(() => document.querySelector('.hs-spot[data-state="up"]'));
        await t.until(() => !document.querySelector('.hs-spot[data-state="up"]'));
        assert.equal((await t.progress('hideseek')).misses, 1);
      }
      assert.ok(await t.makesSound(() => t.tap(all.find(p => p.animal === target))), 'the right animal was silent');
      await won(t, 'hideseek', 2 + i);
    }
  },

  // Feed one shark until it flies off, then try the color level: a wrong
  // bubble comes back out, and the shark swells on the right ones.
  bubblepop: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.bp').look());
    const state = () => t.page.$eval('.bp', n => n.dataset.state);
    const count = name => t.page.$eval('.bp', (n, k) => Number(n.dataset[k] || 0), name);
    const seen = b => b.kind === 'plain' && b.y > 70 && b.y < t.h - 30;
    const hungry = round => t.until(r => {
      const n = document.querySelector('.bp');
      return n && n.dataset.state === 'hungry' && (!r || n.dataset.round === r) && n.look().eaters.every(e => e.x > 60 && e.x < innerWidth - 60);
    }, round, 12000);
    const feed = async () => {
      for (let i = 0; i < 90 && await state() === 'hungry'; i++) {
        const b = (await look()).bubbles.find(o => seen(o) && o.good);
        if (b) await t.tapAt(b.x, b.y);
        await t.sleep(70);
      }
    };

    await hungry('feast');
    const first = (await look()).bubbles.find(seen);
    assert.ok(first.r > 30, 'a bubble should be big');
    assert.ok(await t.makesSound(() => t.tapAt(first.x, first.y)), 'popping was silent');
    await t.until(() => Number(document.querySelector('.bp').dataset.fed) > 0);
    await feed();
    await t.until(() => document.querySelector('.bp').dataset.state === 'whizz', null, PATIENT);
    assert.equal((await t.progress('bubblepop')).wins, 1, 'one full shark is one win');

    await t.page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('tinytaps-progress-v1'));
      Object.assign(saved.games.bubblepop, { level: 2, momentum: 0 });
      localStorage.setItem('tinytaps-progress-v1', JSON.stringify(saved));
    });
    await t.page.reload();
    await t.passIntro();
    await t.open('bubblepop');
    await hungry('color');
    for (let i = 0; i < 20 && !await count('spat'); i++) {
      const wrong = (await look()).bubbles.find(b => seen(b) && !b.good);
      if (wrong) await t.tapAt(wrong.x, wrong.y);
      await t.sleep(350);
    }
    assert.ok(await count('spat') > 0, 'the wrong color should come flying back');
    assert.equal(await count('whizz'), 0);
    await feed();
    await won(t, 'bubblepop', 2);
    const colors = Object.keys((await t.progress('bubblepop')).details).filter(k => k.startsWith('color:'));
    assert.equal(colors.length, 1, 'the color it practiced should be remembered');
  },

  bigsmall: t => choose(t, 'bigsmall', '.options-row button'),
  pattern: t => choose(t, 'pattern', '.options-row button'),

  // Two trips: the first number with every kind of tap on the way, then a
  // number at level 2 with a wrong planet first. Then the number book.
  numbers: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.nm').look());
    const state = (name, ms = 16000) => t.until(s => document.querySelector('.nm')?.dataset.state === s, name, ms);
    const boarding = n => t.until(v => {
      const l = document.querySelector('.nm')?.look();
      return l && l.state === 'board' && l.n === v && !l.wiping && l.crowd.length === v;
    }, n, 12000);
    const launch = async presses => {
      await state('ready');
      await t.sleep(500);
      const { button } = await look();
      assert.ok(button.r > 50, 'the button should be big');
      for (let left = presses; left > 0; left--) {
        await t.until(v => document.querySelector('.nm').look().left === v, left);
        assert.ok(await t.makesSound(() => t.tapAt(button.x, button.y)), 'the countdown was silent');
        await t.sleep(340);
      }
      await state('lift');
      await state('fly');
    };

    await boarding(1);
    const [first] = (await look()).crowd;
    assert.ok(first.size > 100, 'one animal should be big');
    assert.ok(await t.makesSound(() => t.tapAt(first.x, first.y)), 'counting was silent');
    await launch(3);
    for (let i = 0; i < 12; i++) {
      await t.tapAt(t.w * (i % 2 ? 0.75 : 0.25), t.h * 0.6);
      await t.sleep(300);
    }
    assert.ok((await look()).caught > 0, 'the rocket should catch stars');
    await state('choose');
    await t.tapAt(t.w / 2, t.h * 0.3);
    await won(t, 'numbers');
    await state('party');

    await t.page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('tinytaps-progress-v1'));
      Object.assign(saved.games.numbers, { level: 2, momentum: 0 });
      localStorage.setItem('tinytaps-progress-v1', JSON.stringify(saved));
      localStorage.setItem('tinytaps-numbers-at', '4');
    });
    await t.page.reload();
    await t.passIntro();
    await t.open('numbers');
    await boarding(4);
    // One finger drawn across the crowd counts everybody it touches.
    const { crowd } = await look();
    await t.stroke(crowd.map(a => ({ x: a.x, y: a.y })), { step: 24 });
    for (const a of (await look()).crowd) await t.tapAt(a.x, a.y);
    await launch(5);
    assert.equal((await look()).counted, 4);
    await state('choose');
    await t.sleep(900);
    let { planets } = await look();
    assert.equal(planets.length, 2);
    const wrong = planets.find(p => !p.right);
    assert.ok(await t.makesSound(() => t.tapAt(wrong.x, wrong.y)), 'the wrong planet was silent');
    await t.until(() => document.querySelector('.nm').dataset.misses === '1');
    assert.equal((await t.progress('numbers')).wins, 1, 'a wrong planet is not a win');
    await state('choose');
    planets = (await look()).planets;
    const right = planets.find(p => p.right);
    assert.equal(right.n, 4);
    await t.tapAt(right.x, right.y);
    await state('party');
    assert.equal((await t.progress('numbers')).misses, 1);

    await t.tap('.view-switch');
    const number = () => t.page.locator('.number-book-number').textContent();
    assert.equal((await number()).trim(), '0');
    assert.ok(await t.makesSound(() => t.tap('.number-book-page')), 'the number was not spoken');
    await t.until(() => document.querySelector('.number-book-number').textContent.trim() === '1');
    await t.tap((await t.boxes('.number-book-tab'))[1]);
    await t.until(() => document.querySelector('.number-book-tab:nth-child(2)').classList.contains('selected'));
    assert.equal(await t.saved('tinytaps-number-book-mode'), 'big');
    await t.tap('.view-switch');
    await state('board');
    assert.equal(await t.page.locator('.number-book-page').count(), 0);
  },

  // Builds a toy (a wrong hole, a tap, drags), rides it through the wall, then
  // fills the animal bus.
  puzzle: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.pz').look());
    const state = (name, ms = 20000) => t.until(s => document.querySelector('.pz')?.dataset.state === s, name, ms);
    const count = name => t.page.$eval('.pz', (n, key) => Number(n.dataset[key] || 0), name);
    const ready = () => t.until(() => {
      const l = document.querySelector('.pz')?.look();
      return l && l.state === 'build' && !l.busy && l.pieces.length && l.pieces.every(p => p.state === 'home');
    }, null, 20000);
    const left = n => t.until(v => Number(document.querySelector('.pz').dataset.left) === v, n);
    const holeOf = (l, piece) => l.holes.find(h => h.d === piece.d);
    const fill = async () => {
      for (;;) {
        await ready();
        const l = await look(), [piece] = l.pieces, more = l.pieces.length - 1;
        await t.drag(piece, holeOf(l, piece));
        await left(more);
        if (!more) return;
      }
    };

    assert.equal(await t.page.$eval('.pz', n => n.dataset.mode), 'shapes', 'it should open on the shape toys');
    await ready();
    let l = await look();
    assert.ok(l.pieces.length >= 3 && l.pieces.length <= 6);
    for (const p of l.pieces) assert.ok(p.x > 0 && p.x < t.w && p.y > 0 && p.y < t.h, 'a piece lies off the screen');
    const total = l.pieces.length;

    // Into a hole of another shape: spat out again, and nothing is filled.
    const pairs = l.pieces.flatMap(piece => l.holes.filter(h => h.d !== piece.d).map(hole => ({ piece, hole, far: Math.min(...l.holes.filter(h => h.d === piece.d).map(h => Math.hypot(h.x - hole.x, h.y - hole.y))) })));
    const { piece: odd, hole: wrong } = pairs.sort((a, b) => b.far - a.far)[0];
    await t.tap(odd);
    await t.sleep(120);
    assert.ok(await t.makesSound(() => t.tap(wrong)), 'the wrong hole was silent');
    await t.until(() => document.querySelector('.pz').dataset.misses === '1');
    await ready();
    l = await look();
    assert.ok(l.holes.some(h => Math.hypot(h.x - wrong.x, h.y - wrong.y) < 3), 'a wrong hole was filled');
    // Now and then the piece flies right over its own hole and drops into it.
    assert.ok(l.pieces.length >= total - 1);

    // A tap on a piece and a tap on its hole; the rest is dragged.
    const [one] = l.pieces, open = l.pieces.length;
    assert.ok(await t.makesSound(() => t.tap(one)), 'a tapped piece was silent');
    await t.sleep(120);
    await t.tap(holeOf(l, one));
    await left(open - 1);
    await fill();
    await won(t, 'puzzle');
    const { details } = await t.progress('puzzle');
    assert.ok(Object.keys(details).some(k => k.startsWith('build:')) && Object.keys(details).some(k => k.startsWith('shape:')), 'the shapes it practiced should be remembered');

    // Off it goes. Taps jump or steer; friends come along; the wall breaks.
    await state('ride');
    for (let i = 0; i < 90 && (await look()).state === 'ride'; i++) {
      if (i === 0) assert.ok(await t.makesSound(() => t.tapAt(t.w * 0.5, t.h * 0.5)), 'a tap on the ride was silent');
      else if (i % 3 === 0) await t.tapAt(t.w * 0.5, t.h * (i % 2 ? 0.3 : 0.6));
      await t.sleep(300);
    }
    await state('party');
    assert.ok(await count('friends') > 0, 'nobody came along for the ride');
    assert.ok(await t.makesSound(() => t.tapAt(t.w * 0.5, t.h * 0.3)), 'a firework was silent');

    // The picture button: a bus that waits for its animals.
    await t.tap('.pz-switch');
    await t.until(() => document.querySelector('.pz').dataset.build === 'bus', null, 12000);
    assert.equal(await t.saved('tinytaps-puzzle-mode'), 'animals');
    await fill();
    await won(t, 'puzzle', 2);
    await state('ride');
    await t.tap('.pz-switch');
    await t.until(() => { const n = document.querySelector('.pz'); return n.dataset.mode === 'shapes' && n.dataset.build !== 'bus' && n.look().state === 'build'; }, null, 12000);
    assert.equal(await t.saved('tinytaps-puzzle-mode'), 'shapes');
  },

  // The whole story: wash (after one lazy tap), lunch and home, trying a
  // wrong answer first at each choice.
  care: async t => {
    const step = name => t.until(n => document.querySelector('.care').dataset.step === n, name);
    const mudLeft = () => t.page.$eval('.care', n => Number(n.dataset.mud ?? 0));
    await t.until(() => document.querySelector('.care-sponge.show'));
    const splats = await mudLeft();
    assert.ok(splats >= 4, 'the animal should arrive muddy');
    const box = await t.box('.care-actor');
    assert.ok(box.w > Math.min(t.w, t.h) * 0.6, 'the animal should fill the screen');
    assert.ok(await t.makesSound(() => t.tapAt(box.x, box.top + box.h * 0.5)), 'a tap on the animal was silent');
    const rows = Array.from({ length: 9 }, (_, i) => box.top + box.h * (0.06 + 0.085 * i));
    const zigzag = rows.flatMap((y, i) => (i % 2 ? [{ x: box.right - 6, y }, { x: box.left + 6, y }] : [{ x: box.left + 6, y }, { x: box.right - 6, y }]));
    // One long rub must clean it all: the idle hint once took the sponge out of
    // a hand that had been on it for nine seconds.
    if (t.size === 'tablet') {
      await t.stroke(zigzag, { step: 34, pause: 3, hold: 9500 });
      assert.equal(await mudLeft(), 0, 'the sponge stopped working under a finger that kept rubbing');
    }
    for (let pass = 0; pass < 3 && await mudLeft(); pass++) await t.stroke(zigzag, { step: 34, pause: 3 });
    assert.equal(await mudLeft(), 0, 'rubbing all over should clean the animal');

    // The shower comes down and waits: nothing pours until a child touches it.
    const suds = () => t.page.$eval('.care', n => n.dataset.suds);
    await t.until(() => document.querySelector('.care-shower.show'));
    await t.sleep(1500);
    assert.equal(await suds(), undefined, 'the shower ran by itself');
    assert.equal(await t.page.$eval('.care', n => n.dataset.step), 'wash', 'the wash finished by itself');
    assert.ok(await t.makesSound(() => t.tapAt(box.x, box.y)), 'the shower was silent');
    const across = Array.from({ length: 8 }, (_, i) => ({ x: i % 2 ? box.right : box.left, y: box.top + box.h * 0.2 }));
    await t.stroke(across, { step: 10, pause: 12 });

    await step('feed');
    await t.sleep(900);
    const name = await t.page.$eval('.care-actor img', n => n.alt);
    const outcomes = async kind => (await t.progress('care')).details[`${kind}:${name}`] || { wins: 0, misses: 0 };
    for (const food of await t.boxes('.care-food')) {
      assert.ok(await t.makesSound(() => t.drag(food, { x: food.x, y: food.y - t.h * 0.12 })), 'a dragged food was silent');
      await t.sleep(520);       // let it bounce back to its plate
      if ((await outcomes('feed')).wins) break;
      await t.tap(food);
      await t.sleep(700);
      if ((await outcomes('feed')).wins) break;
    }
    assert.equal((await outcomes('feed')).wins, 1, 'nothing was eaten');

    await step('home');
    await t.sleep(900);
    for (const place of await t.boxes('.care-place')) {
      await t.tap(place);
      await t.sleep(900);
      if ((await outcomes('home')).wins) break;
    }
    assert.equal((await outcomes('home')).wins, 1, 'no home took the animal');
    await step('wash');
  },

  homes: async t => {
    const live = Object.fromEntries((await import('../../js/games/homes/cast.js')).CAST.map(a => [a.id, a]));
    const waiting = '.homes-animal:not(.home):not(.leaving)';
    const next = async home => {
      await t.until(n => document.querySelectorAll('.homes-animal.home').length === n && document.querySelector('.homes-animal:not(.home):not(.leaving)'), home);
      await t.sleep(650);
      return live[await t.page.$eval(waiting, n => n.dataset.animal)];
    };
    const place = async (zone, i = 0) => (await t.boxes(`.homes-mark[data-zone="${zone}"]`))[i];
    let a = await next(0);
    const box = await t.box(waiting);
    assert.ok(box.w > Math.min(t.w, t.h) * 0.4, 'the animal should be big');

    // Every wrong place is a joke, by tap or by drag, and brings it back.
    for (const zone of ['farm', 'wild', 'water', 'air'].filter(z => z !== a.home)) {
      assert.ok(await t.makesSound(async () => t.tap(await place(zone))), `${zone} was silent`);
      await t.sleep(2300);
      const back = await t.box(waiting);
      assert.ok(Math.hypot(back.x - box.x, back.y - box.y) < 30, `${a.id} should come back from the ${zone}`);
    }
    const saved = async () => (await t.progress('homes')).details;
    assert.equal((await saved())[a.name].misses, 3);

    for (let i = 0; i < 4; i++) {
      a = await next(i);
      if (i % 2) await t.tap(await place(a.home));
      else await t.drag(await t.box(waiting), await place(a.home));
      await t.sleep(700);
      assert.ok((await saved())[a.name].wins, `${a.id} should live in the ${a.home}`);
    }
    await t.until(() => document.querySelector('.homes').dataset.party === 'on');
    assert.ok(await t.makesSound(async () => t.tap(await t.box('.homes-animal.home'))), 'a resident was silent');
    await t.until(() => document.querySelector('.homes').dataset.mood === 'sunset');
    await next(0);
  },

  // A page painted by hand with every tool, the picture that jumps off the paper,
  // all five surprises, the dance, another page and the album.
  coloring: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.cz').look());
    const at = state => t.until(s => document.querySelector('.cz')?.look().state === s, state, PATIENT);
    const page = async asked => { await t.page.evaluate(o => document.querySelector('.cz').play(o), asked); await t.sleep(250); await at('color'); await t.sleep(700); };
    const saved = async () => JSON.parse(await t.saved('tinytaps-gallery') || '[]').length;
    // A point well inside a part, away from its neighbors.
    const inside = name => t.page.evaluate(want => {
      const part = (x, y) => { const el = document.elementFromPoint(x, y)?.closest('.cz-page [data-region]'); return el && el.dataset.region; };
      let best = null, most = 0;
      for (const el of document.querySelectorAll(`.cz-page [data-region="${want}"]`)) {
        const r = el.getBoundingClientRect();
        for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
          const x = r.left + r.width * i / 12, y = r.top + r.height * j / 12;
          if (part(x, y) !== want) continue;
          let n = 1; for (const d of [5, 12]) for (let a = 0; a < 6; a++) if (part(x + Math.cos(a) * d, y + Math.sin(a) * d) === want) n++;
          if (n > most) { most = n; best = [x, y]; }
        }
      }
      return best;
    }, name);
    // Plays with the picture until it hangs on the line.
    const surprise = async kind => {
      await t.until(k => document.querySelector('.cz').dataset.act === k, kind, PATIENT);
      const states = new Set(); let count = 0;
      for (let i = 0; i < 130; i++) {
        const { act } = await look();
        if (!act) break;
        states.add(act.state); count = Math.max(count, act.count);
        if (act.busy) {
          const [x, y] = ['stamp', 'chain'].includes(kind) ? [t.w * (0.2 + 0.6 * ((i * 0.37) % 1)), t.h * (0.3 + 0.3 * ((i * 0.61) % 1))] : [act.x, act.y];
          await t.tapAt(Math.max(12, Math.min(t.w - 12, x)), Math.max(75, Math.min(t.h * 0.78, y)));
        }
        await t.sleep(190);
      }
      assert.ok(states.size >= 3 && count >= 3, `${kind} did not play: ${[...states]} ${count}`);
      await t.until(() => ['color', 'party'].includes(document.querySelector('.cz').look().state), null, PATIENT);
    };

    await at('color');
    const crayons = await t.boxes('.cz-crayon');
    assert.equal(crayons.length, 13);
    for (const c of crayons) assert.ok(c.w >= 48 && c.h >= 48 && c.x > 0 && c.x < t.w && c.y < t.h, 'a crayon is too small or off the screen');
    await page({ page: 'cat', act: 'chase' });
    const parts = (await look()).blank;
    assert.ok(parts.length >= 5 && await t.page.locator('.cz-done').isDisabled(), 'the page is new');
    for (const [i, name] of parts.entries()) {
      await t.tap(crayons[i === 1 ? 12 : i % 12]);
      await t.sleep(420); // it wobbles after every splash
      const p = await inside(name);
      assert.ok(await t.makesSound(() => t.tapAt(...p)), `${name} was silent`);
      const draft = (await t.savedJson('tinytaps-coloring-drafts', {})).cat;
      assert.ok(draft.some(([part]) => part === name), `${name} is not kept`);
      if (i === 1) {
        assert.ok(draft.some(([, color]) => color.startsWith('magic:')), 'the magic crayon paints with magic');
        await t.tap('.cz-undo');
        await t.until(n => document.querySelector('.cz').look().blank.includes(n), name);
        await t.sleep(450);
        await t.tapAt(...await inside(name));
      }
    }
    // A finger next to the picture rubs the world into color.
    const free = await t.page.evaluate(() => {
      const { floor } = document.querySelector('.cz').look(), taken = (x, y) => document.elementFromPoint(x, y).closest('.cz-page [data-region], button');
      for (let y = floor - 14; y > 80; y -= 12) for (let x = 14; x < innerWidth - 70; x += 12) if ([0, 25, 50].every(d => !taken(x + d, y) && !taken(x + d, y - 16) && !taken(x + d, y + 12))) return { x, y };
      return null;
    });
    await t.stroke([free, { x: free.x + 25, y: free.y }, { x: free.x + 50, y: free.y }]);
    assert.ok((await look()).rubbed, 'the world stays white');
    assert.equal((await look()).share, 1);
    const before = await saved();
    await t.tap('.cz-done');
    await surprise('chase');
    assert.equal(await saved(), before + 1, 'the picture is in the album');
    assert.ok(!(await t.savedJson('tinytaps-coloring-drafts', {})).cat, 'a finished page starts white again');
    assert.ok((await t.progress('coloring')).wins >= 1);

    for (const [i, act] of ['stamp', 'chain'].entries()) {
      await page({ page: ['dinosaur', 'butterfly'][i], act });
      await t.page.evaluate(() => document.querySelector('.cz').skip());
      await surprise(act);
    }
    // Three on the line, and they dance.
    await t.until(() => document.querySelector('.cz').look().party?.state === 'dance', null, PATIENT);
    for (let i = 0; i < 8; i++) { const { party } = await look(), p = party.people[i % party.size]; await t.tapAt(p[0], Math.max(75, p[1])); await t.sleep(260); }
    assert.ok((await look()).party.joined >= 2, 'nobody leaps');
    await t.until(() => document.querySelector('.cz').look().state === 'color', null, 30000);
    for (const [i, act] of ['kite', 'ball'].entries()) {
      await page({ page: ['parrot', 'frog'][i], act });
      await t.page.evaluate(() => document.querySelector('.cz').skip());
      await surprise(act);
    }

    await at('color');
    await t.sleep(500);
    await t.tap('.coloring-pictures-toggle');
    await t.page.waitForSelector('.coloring-picture-button');
    assert.ok(await t.page.locator('.coloring-picture-button').count() >= 20);
    const was = (await look()).page;
    await t.tap(`.coloring-picture-button[data-page="${was}"] + .coloring-picture-button`);
    await t.until(old => { const l = document.querySelector('.cz').look(); return l.state === 'color' && l.page !== old; }, was, PATIENT);
    assert.ok(await t.page.locator('.coloring-sidebar').isHidden(), 'the pages stay open');
    await t.tap('.gallery-btn');
    await t.page.waitForSelector('.gallery-overlay .gallery-cell');
    assert.equal(await t.page.locator('.gallery-cell').count(), await saved());
    await t.tap('.gallery-close');
    await t.sleep(300);
  },

  // Level 1: a pair that does not match, then every pair, the flight to the
  // moon, wiping the cream, and the next picnic.
  memory: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.mm').look());
    const calm = (extra = 'true') => t.until(`(() => { const l = document.querySelector('.mm').look(); return l.state === 'find' && !l.odd && !l.hugging && l.boxes.every(b => b.state !== 'in') && (${extra}); })()`, null, PATIENT);
    await calm();
    const { boxes, pairs } = await look();
    const by = id => boxes.filter(b => b.id === id), ids = [...new Set(boxes.map(b => b.id))];
    assert.equal(ids.length, pairs);
    for (const id of ids) assert.equal(by(id).length, 2, `${id} has no other half`);
    // Everybody fits on the screen and can be hit with a small finger.
    for (const b of boxes) assert.ok(b.s >= 90 && b.x - b.s * 0.45 > 0 && b.x + b.s * 0.45 < t.w && b.y > 60 && b.y < t.h, 'a box is too small or off the screen');

    assert.ok(await t.makesSound(() => t.tapAt(by(ids[0])[0].x, by(ids[0])[0].y)), 'a lid was silent');
    await t.until(() => document.querySelector('.mm').look().waiting !== null);
    await t.tapAt(by(ids[1])[0].x, by(ids[1])[0].y);
    await t.until(() => document.querySelector('.mm').look().odd);
    await calm('l.boxes.every(b => b.state === "shut")');
    assert.equal((await t.progress('memory')).misses, 0, 'a first look is not a mistake');

    for (const [n, id] of ids.entries()) {
      for (const b of by(id)) { await t.tapAt(b.x, b.y); await t.sleep(120); }
      await t.until(k => Number(document.querySelector('.mm').dataset.found) === k, n + 1, PATIENT);
      if (n + 1 < ids.length) await calm();
    }
    await won(t, 'memory');
    await t.until(() => (document.querySelector('.mm').look().flight || {}).up > 100, null, PATIENT);
    assert.ok(await t.makesSound(() => t.tapAt(t.w / 2, t.h / 2)), 'a tap in the air was silent');
    await t.until(() => (document.querySelector('.mm').look().flight || {}).bonked, null, PATIENT);
    await t.until(() => document.querySelector('.mm').dataset.state === 'cream' && document.querySelector('.mm').look().cream !== null, null, PATIENT);
    await t.sleep(500);
    await t.stroke([{ x: t.w * 0.2, y: t.h * 0.4 }, { x: t.w * 0.8, y: t.h * 0.5 }], { pause: 12 });
    assert.ok((await look()).cream > 0, 'a finger should wipe the cream off');
    await t.until(() => document.querySelector('.mm').look().licking, null, PATIENT);
    await t.until(() => Number(document.querySelector('.mm').dataset.round) === 2 && document.querySelector('.mm').dataset.state === 'find', null, PATIENT);
    assert.deepEqual(await t.page.evaluate(() => window.__spoken), [], 'Matching does not speak');
  },

  music: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.mz').look());
    const state = (name, ms = 25000) => t.until(s => document.querySelector('.mz')?.look?.().state === s, name, ms);
    // One instrument's turn, touched where it asks to be, until it is over.
    const turn = async (kind, band) => {
      await t.page.evaluate(([k, l]) => document.querySelector('.mz').skip(k, l), [kind, band]);
      for (const until = Date.now() + 30000; ;) {
        const l = await look(), what = l.turn || l.choir;
        if (!what) return;
        assert.ok(Date.now() < until, `${kind} never ended: ${JSON.stringify(what)}`);
        const at = what.next || (what.spots && what.spots[Math.floor(Math.random() * what.spots.length)]) || [t.w * (0.2 + 0.6 * Math.random()), t.h * (0.35 + 0.3 * Math.random())];
        await t.tapAt(...at);
        await t.sleep(200);
      }
    };
    await state('pick');

    if (t.w < 600) {
      // The band fills up, the song breaks loose, an instrument gets its turn.
      for (const until = Date.now() + 30000; (await look()).state === 'pick';) {
        assert.ok(Date.now() < until, 'the band never got whole');
        const { queue } = await look(), who = queue.find(q => q.ready && q.right);
        if (who) assert.ok(await t.makesSound(() => t.tapAt(who.x, who.y)), 'somebody joined without a sound');
        await t.sleep(250);
      }
      const { band, need } = await look();
      assert.equal(band.length, need);
      assert.equal(new Set(band.map(o => o.toy)).size, need, 'two with the same instrument');
      await state('song');
      assert.ok(await t.makesSound(() => t.tapAt(t.w * 0.5, t.h * 0.3)), 'a touch in the song was silent');
      for (const until = Date.now() + 40000; (await look()).state === 'song';) {
        assert.ok(Date.now() < until, 'the song never ended');
        await t.tapAt(t.w * (0.25 + 0.5 * Math.random()), t.h * 0.3);
        await t.sleep(220);
      }
      assert.ok((await look()).turn, 'nobody got a turn');
      const wins = (await t.progress('music')).wins;
      assert.equal(wins, need);
      await turn('drums', ['drums', 'guitar', 'mic']);
      await state('bow');

      // The quiet side: the xylophone, and a tune that is kept.
      await t.tap('.view-switch');
      await t.page.waitForSelector('.music-bar');
      for (const bar of (await t.boxes('.music-bar')).slice(0, 5)) {
        assert.ok(await t.makesSound(() => t.tap(bar)), 'a bar was silent');
      }
      const controls = await t.boxes('.music-ctl');
      await t.tap(controls[2]);
      await t.until(() => JSON.parse(localStorage.getItem('tinytaps-music-tunes') || '[]').length === 1);
      assert.ok(await t.makesSound(() => t.tap(controls[1])), 'replay was silent');
      await t.tap('.view-switch');
      await state('pick');
      return;
    }
    await turn('strings', ['guitar', 'maracas', 'piano']);
    await turn('blow', ['tuba', 'cymbals', 'xylo']);
    await turn('keys', ['piano', 'mic', 'drums']);
    await turn('record', ['mic', 'accordion', 'trumpet']);
    await turn('choir', ['drums', 'mic', 'piano']);
    await state('pick', 15000);
  },

  stickers: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.sb').look());
    const state = (name, ms = 25000) => t.until(s => document.querySelector('.sb')?.look?.().state === s, name, ms);
    const saved = async page => (await t.savedJson('tinytaps-sticker-scenes', {}))[page] || [];
    // The packet falls in; every tap tears it a little further.
    const unpack = async () => {
      for (const until = Date.now() + PATIENT; (await look()).state !== 'stick';) {
        const { packet } = await look();
        assert.ok(Date.now() < until, 'the packet never opened');
        if (packet) await t.tapAt(packet.x, packet.y);
        await t.sleep(170);
      }
    };
    const page = async asked => { await t.page.evaluate(o => document.querySelector('.sb').play(o), asked); await t.sleep(250); await state('pack'); await unpack(); };
    // Touches whoever takes part until the surprise is over.
    const surprise = async (kind, start) => {
      await start();
      await state('act');
      const steps = new Set();
      for (const until = Date.now() + 45000; ;) {
        const { act } = await look();
        if (!act) break;
        assert.equal(act.kind, kind);
        assert.ok(Date.now() < until, `${kind} never ended: ${JSON.stringify(act)}`);
        steps.add(act.state);
        const x = act.x ?? t.w / 2, y = act.y ?? t.h / 2;
        if (act.busy) await t.stroke([{ x: Math.max(20, Math.min(t.w - 20, x)), y: Math.max(80, Math.min(t.h * 0.8, y)) }, { x: t.w * (0.25 + 0.5 * Math.random()), y: t.h * (0.4 + 0.25 * Math.random()) }], { step: 40 });
        await t.sleep(150);
      }
      assert.ok(steps.size >= 2, `${kind} did not play: ${[...steps]}`);
    };

    await state('pack');
    const before = (await t.savedJson('tinytaps-stickers', [])).length, first = await look();
    await unpack();

    if (t.w < 600) {
      // A tap on the sheet sticks it, a pull puts it where the finger lets go.
      await t.tap(await t.box('.tray-sticker'));
      await t.until(([id, n]) => (JSON.parse(localStorage.getItem('tinytaps-sticker-scenes') || '{}')[id] || []).length === n + 1, [first.page, first.saved]);
      await t.sleep(1500);
      // Where nothing on the page would catch it.
      const { things } = await look(), grid = [0.2, 0.35, 0.5, 0.65, 0.8].flatMap(x => [0.35, 0.45, 0.55, 0.65, 0.75].map(y => ({ x: t.w * x, y: first.top + (first.floor - first.top) * y })));
      const room = p => Math.min(...things.map(o => Math.hypot(o.x - p.x, o.y - p.y) - o.r)), spot = grid.sort((p, q) => room(q) - room(p))[0];
      const wished = ((await look()).wish || []).map(o => o.id), chip = (await t.boxes('.tray-sticker')).find((o, i) => i && !wished.includes(o.id) && o.right < t.w);
      await t.stroke([chip, spot, ...Array(16).fill(spot)], { hold: 120, step: 20, pause: 12 });
      await t.until(([id, n]) => JSON.parse(localStorage.getItem('tinytaps-sticker-scenes'))[id].length === n + 2, [first.page, first.saved]);
      const put = (await saved(first.page)).at(-1), y = first.top + put.y * (first.floor - first.top);
      assert.ok(Math.abs(put.x * t.w - spot.x) < 60 && Math.abs(y - spot.y) < 90, `dropped at ${[spot.x, spot.y]}, it lands at ${[put.x * t.w, y]}`);
      // Everything printed on the page answers a finger.
      for (const o of (await look()).things) assert.ok(await t.makesSound(() => t.tapAt(Math.max(12, Math.min(t.w - 12, o.x)), o.y)), 'something on the page is silent');
      // Back on the sheet it is gone from the page.
      await t.until(id => { const b = document.querySelector('.sb').look().stickers.find(q => q.id === id); return b && !b.busy && !b.away; }, put.id, PATIENT);
      const b = (await look()).stickers.find(q => q.id === put.id), floor = { x: b.x, y: t.h - 30 };
      await t.stroke([b, floor, floor], { hold: 60, step: 24, pause: 12 });
      await t.until(([id, n]) => JSON.parse(localStorage.getItem('tinytaps-sticker-scenes'))[id].length === n + 1, [first.page, first.saved]);

      await surprise('sling', async () => { await t.page.evaluate(() => document.querySelector('.sb').play({ page: 'jungle', act: 'sling' })); await t.sleep(250); await state('pack'); await unpack(); await t.page.evaluate(() => document.querySelector('.sb').skip()); });
      // The page turns by itself.
      await state('pack');
      assert.equal((await look()).page, 'ocean');
      await page({ page: 'ocean', act: 'slam' });
      // Playing fills the corner of the page; a finger turns it into the surprise.
      for (let i = 0; !(await look()).ripe && i < 60; i++) { await t.tapAt(t.w * (0.15 + 0.7 * ((i * 0.37) % 1)), t.h * (0.2 + 0.5 * ((i * 0.61) % 1))); await t.sleep(200); }
      await surprise('slam', () => t.page.locator('.sb-corner').tap({ force: true }));
      await state('pack');

      // The collection: what is there in color, everything else as a shadow, and the pages.
      await t.tap('.sb-album-btn');
      const cells = await t.page.locator('.sticker-cell').count(), have = await t.page.locator('.sticker-cell.earned').count();
      assert.equal(cells, 52);
      assert.ok(have >= before && have < cells, `${have} of ${cells} stickers`);
      await t.page.locator('.sb-page').first().tap();
      await t.until(() => document.querySelector('.sb').look().page === 'farm', null, PATIENT);
    } else {
      // At level 2 a shadow on the page wishes for one sticker.
      await page({ page: 'farm', act: 'plane', level: 2 });
      await t.until(() => document.querySelector('.sb').look().wish, null, PATIENT);
      const { wish: [{ id }] } = await look(), wins = (await t.progress('stickers')).wins;
      await t.page.locator(`.tray-sticker[data-id="${id}"]`).tap();
      await won(t, 'stickers', wins + 1);
      await surprise('plane', () => t.page.evaluate(() => document.querySelector('.sb').skip()));
      for (const act of ['ball', 'twister']) {
        await page({ page: 'space', act, pit: act === 'twister' });
        await surprise(act, () => t.page.evaluate(() => document.querySelector('.sb').skip()));
      }
      // Now and then everybody falls into one big heap.
      await state('pit');
      for (let i = 0; (await look()).pit && i < 60; i++) { await t.tapAt(t.w * (0.2 + 0.6 * Math.random()), t.h * (0.4 + 0.45 * Math.random())); await t.sleep(250); }
      await state('pack');
    }
  },

  trace: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.tz').look());
    const state = (name, ms = 25000) => t.until(s => document.querySelector('.tz')?.look?.().state === s, name, ms);
    const at = ([x, y]) => ({ x, y });
    // Follows every stroke of what is there to its end.
    const trace = async () => {
      const { ride: { strokes } } = await look();
      for (let i = 0; i < strokes; i++) {
        await t.until(n => { const { ride } = document.querySelector('.tz').look(); return ride && ride.stroke === n && ride.ready; }, i, 12000);
        await t.stroke((await look()).path.map(at), { step: 12, pause: 0 });
      }
      await state('whole');
    };
    // Touches whatever an act or the party asks for, until it is over.
    const play = async (kind, over) => {
      for (const until = Date.now() + 40000; !await t.page.evaluate(over);) {
        const l = await look(), what = l.act || {};
        assert.ok(Date.now() < until, `${kind} never ended: ${JSON.stringify([l.state, what, l.party])}`);
        const p = what.pieces?.[0] || (what.x ? [what.x, what.y] : [t.w * (0.2 + 0.6 * Math.random()), t.h * (0.35 + 0.3 * Math.random())]);
        await t.stroke([at(p), { x: p[0] + 24, y: p[1] - 24 }], { hold: 60 });
        await t.sleep(130);
      }
    };
    await state('trace');

    if (t.w < 600) {
      // Neither a tap nor a jump to the end can finish a letter; following it does.
      await t.until(() => document.querySelector('.tz').look().ride.ready);
      const { path, item, ride: { total } } = await look(), end = path.at(-1);
      assert.equal(item, 'a');
      await t.tapAt(...path[0]);
      assert.ok(await t.makesSound(() => t.tapAt(...end)), 'a tap on the slide was silent');
      await t.stroke([at(path[0]), at(path[0])], { hold: 300 });
      const l = await look();
      assert.ok(l.state === 'trace' && l.ride.stroke === 0 && l.ride.len < total * 0.2, `tapping traced ${l.ride && l.ride.len} of ${total}`);
      assert.equal((await t.progress('trace')).wins, 0);
      // Half the way counts, and whoever let go can take hold again there.
      await t.stroke(path.slice(0, Math.ceil(path.length / 2)).map(at), { step: 12, pause: 0 });
      const half = await look();
      assert.ok(half.ride.stroke === 0 && half.ride.len > total * 0.3 && half.ride.len < total * 0.7, 'half a stroke is half a stroke');
      await t.stroke(path.slice(Math.floor(path.length / 2) - 1).map(at), { step: 12, pause: 0 });
      await t.until(() => (document.querySelector('.tz').look().ride || {}).stroke === 1);
      for (let i = 1; i < half.ride.strokes; i++) {
        await t.until(n => { const { ride } = document.querySelector('.tz').look(); return ride && ride.stroke === n && ride.ready; }, i, 12000);
        await t.stroke((await look()).path.map(at), { step: 12, pause: 0 });
      }
      await won(t, 'trace');
      // The race, a surprise, and the letter goes for a swim.
      await state('rush');
      await play('the race and the surprise', () => document.querySelector('.tz').look().toys === 1);
      await t.until(() => { const l = document.querySelector('.tz').look(); return l.state === 'trace' && l.item === 'b'; }, null, 25000);
      assert.equal((await t.savedJson('tinytaps-trace-place')).alphabet, 1, 'tomorrow starts with B');
    } else {
      // Another set, and every surprise once.
      await t.tap('.tz-switch');
      await t.tap('.tz-set[data-set="shapes"]');
      await t.until(() => { const l = document.querySelector('.tz')?.look?.(); return l && l.state === 'trace' && l.set === 'shapes'; }, null, 25000);
      assert.equal(await t.saved('tinytaps-trace-category'), 'shapes');
      await trace();
      for (const kind of ['stuck', 'snake', 'ice', 'whale', 'slurp']) {
        await t.page.evaluate(k => document.querySelector('.tz').play({ item: 'circle', act: k }), kind);
        await t.until(() => { const l = document.querySelector('.tz').look(); return l.state === 'trace' && l.item === 'circle' && l.toys === 0; }, null, 25000);
        await t.page.evaluate(k => document.querySelector('.tz').skip(k), kind);
        await t.until(k => (document.querySelector('.tz').look().act || {}).kind === k, kind, 12000);
        assert.ok(await t.makesSound(() => t.tapAt(t.w / 2, t.h * 0.45)), `a tap was silent: ${kind}`);
        await play(kind, () => document.querySelector('.tz').look().state === 'toy');
      }
      // The pool runs over, and a new park opens.
      await t.page.evaluate(() => document.querySelector('.tz').skip('party'));
      await t.until(() => document.querySelector('.tz').look().party?.state === 'play', null, 25000);
      assert.ok(await t.makesSound(() => t.tapAt(t.w / 2, t.h / 2)), 'a tap at the party was silent');
      await play('the party', () => document.querySelector('.tz').look().state !== 'party');
      await state('trace');
    }
    assert.deepEqual(await t.page.evaluate(() => window.__spoken), [], 'Trace It plays recordings');
  },

  animals: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.wf').look());
    const asked = turn => t.until(n => {
      const l = document.querySelector('.wf')?.look();
      return l && l.state === 'ask' && l.turn === n && l.waiting.length && l.waiting.every(o => o.y < innerHeight - 60);
    }, turn, 20000);
    await asked(0);
    const { words, level } = await look();
    let misses = 0;
    for (let turn = 0; turn < words.length; turn++) {
      await asked(turn);
      await t.sleep(500);
      const other = (await look()).waiting.find(o => !o.right);
      if (other && !misses) {
        // Not the word that was asked for: it says its own name and leaves.
        misses++;
        assert.ok(await t.makesSound(() => t.tapAt(other.x, other.y)), 'a wrong word was silent');
        await t.until(name => !document.querySelector('.wf').look().waiting.some(o => o.name === name), other.name, 6000);
        assert.equal((await look()).state, 'ask');
      }
      const { x, y } = (await look()).waiting.find(o => o.right);
      await t.tapAt(x, y);
      await t.until(n => Number(document.querySelector('.wf').dataset.found) === n + 1, turn, 40000);
    }
    const saved = await t.progress('animals');
    assert.equal(saved.misses, misses);
    assert.equal(saved.wins, words.length - (level === 1 ? 1 : 0), 'a word all alone is not practice');
    // Everybody rides, and is thrown into the bouncy castle.
    await t.until(() => document.querySelector('.wf').look().ride?.state === 'party', null, 70000);
    assert.equal((await look()).ride.riders.length, words.length);
    await t.until(() => document.querySelector('.wf').dataset.round === '2', null, 40000);

    // The quiet side: the picture cards.
    await t.tap('.view-switch');
    await t.page.waitForSelector('.animals-photo');
    await t.sleep(500);
    // Only the pictured object answers, so try a few spots on it.
    const photo = await t.box('.animals-photo'), heard = await t.sounds();
    for (const [x, y] of [[0, 0], [0, 0.15], [-0.15, 0.1], [0.15, 0.1], [0, -0.15]]) {
      if (await t.sounds() === heard) await t.tapAt(photo.x + photo.w * x, photo.y + photo.h * y);
      await t.sleep(120);
    }
    assert.ok(await t.sounds() > heard, 'the word was not spoken');
    const name = await t.page.locator('.animals-label').textContent();
    await t.stroke([{ x: t.w * 0.8, y: t.h * 0.5 }, { x: t.w * 0.2, y: t.h * 0.5 }]);
    await t.until(old => document.querySelector('.animals-label').textContent !== old, name);
    // Another deck. (Right after a swipe the browser swallows a click.)
    await t.sleep(300);
    await t.tap('.words-config-button');
    await t.page.locator('.words-category-button').nth(1).tap();
    await t.until(() => document.querySelector('.animals-label').textContent.includes('Shark'));
  },

  // Something goes wrong in town, the right vehicle is let out of the garage (a
  // wrong one first), and then the job is done with a finger. Between them the
  // two screen sizes do all nine jobs, and each sees one parade.
  vehicles: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.tg').look());
    const state = name => t.until(n => document.querySelector('.tg')?.look().state === n, name, 30000);
    const phone = t.w < 600;
    await state('call');
    if (phone) assert.equal((await look()).job, 'fire', 'the fire engine opens the game');
    let wins = 0, misses = 0;
    const play = jobs => t.page.evaluate(ids => document.querySelector('.tg').play(ids), jobs);
    const work = async (job, i) => {
      await t.until(([id, n]) => {
        const l = document.querySelector('.tg').look();
        return l.state === 'call' && l.job === id && l.round === n && l.bays.every(b => b.open) && l.asked;
      }, [job, i], 30000);
      const { bays } = await look(), other = bays.find(b => !b.right), helper = bays.find(b => b.right);
      if (other) {
        assert.ok(await t.makesSound(() => t.tapAt(other.x, other.y)), 'a wrong vehicle was silent');
        await t.sleep(300);
        assert.equal((await look()).state, 'call', 'a wrong vehicle ends nothing');
        misses++; wins++;
      }
      await t.tapAt(helper.x, helper.y);
      await state('drive');
      await t.tapAt(t.w / 2, t.h / 2);
      await state('job');
      const before = (await look()).left, until = Date.now() + 45000;
      for (;;) {
        const l = await look();
        if (l.state !== 'job' || l.ending) break;
        assert.ok(Date.now() < until, `${job}: still ${l.left} of ${before} to do`);
        const [spot] = l.targets;
        if (spot) await t.tapAt(Math.min(t.w - 4, Math.max(4, spot.x)), Math.min(t.h - 4, Math.max(90, spot.y)));
        await t.sleep(220);
      }
    };
    const round = phone ? ['fire', 'dig', 'lift'] : ['smash', 'flood', 'clouds'], more = phone ? ['tug'] : ['track', 'trash'];
    await play(round);
    for (const [i, job] of round.entries()) await work(job, i);
    await state('parade');
    assert.equal((await look()).crew.length, 3, 'all three vehicles are in the parade');
    assert.ok(await t.makesSound(() => t.tapAt(t.w / 2, t.h * 0.3)), 'the parade was silent');
    const saved = await t.progress('vehicles');
    assert.deepEqual([saved.wins, saved.misses], [wins, misses], 'one door alone is not practice');
    await play(more);
    for (const [i, job] of more.entries()) await work(job, i);
  },

  // A phone paints three animals, fights the paint battle and wipes the screen;
  // a tablet mixes the wrong color first, and paints on the paper.
  paintpots: async t => {
    const phone = t.w < 600, look = () => t.page.evaluate(() => document.querySelector('.pp').look());
    const state = (name, ms = 25000) => t.until(s => { const l = document.querySelector('.pp').look(); return l.state === s && !l.covered; }, name, ms);
    const inside = (x, y) => t.tapAt(Math.min(t.w - 4, Math.max(4, x)), Math.min(t.h - 4, Math.max(t.w < t.h ? 90 : 70, y)));
    const pour = async id => {
      await t.until(want => document.querySelector('.pp').look().paints.some(p => p.id === want && p.home), id, 8000);
      const before = (await look()).pot.inside.length, drop = (await look()).paints.find(p => p.id === id);
      assert.ok(await t.makesSound(() => t.tapAt(drop.x, drop.y)), 'a paint was silent');
      await t.until(n => document.querySelector('.pp').look().pot.inside.length > n, before, 8000);
    };
    const stir = async () => {
      const { pot } = await look();
      const round = Array.from({ length: 40 }, (_, i) => ({ x: pot.x + Math.cos(i * 0.5) * pot.rx * 0.6, y: pot.y + Math.sin(i * 0.5) * pot.rx * 0.24 }));
      await t.stroke(round, { step: 40 });
      for (let i = 0; i < 12 && (await look()).state === 'mix'; i++) { await t.tapAt(pot.x, pot.y); await t.sleep(90); }
    };
    const cover = async name => {
      const until = Date.now() + 40000;
      for (;;) {
        const l = await look();
        if (l.state !== name) return;
        assert.ok(Date.now() < until, `${name}: ${l.tool} never got done`);
        if (l.bare) {
          const [x, y] = l.bare;
          if (name === 'paint' && l.tool === 'shots') await t.tapAt(x, y);
          else await t.stroke([[0, 0], [22, 14], [-20, 28], [14, -12]].map(([dx, dy]) => ({ x: Math.min(t.w - 4, Math.max(4, x + dx)), y: Math.min(t.h - 4, Math.max(4, y + dy)) })), { step: 24 });
        }
        await t.sleep(60);
      }
    };
    if (phone) {
      await state('mix');
      const { card } = await look();
      assert.ok(await t.makesSound(() => t.tapAt(t.w * 0.1, t.h * 0.3)), 'the wall was silent');
      for (const [a, b, made] of [['red', 'yellow', 'orange'], ['yellow', 'blue', 'green'], ['blue', 'red', 'purple']]) {
        await state('mix');
        await pour(a);
        await pour(b);
        await stir();
        await state('paint');
        assert.equal((await look()).model.id, made, `${a} and ${b} make ${made}`);
        await cover('paint');
        await state('alive', 4000);
        assert.ok(await t.makesSound(() => t.tapAt(t.w / 2, t.h * 0.4)), 'a painted animal was silent');
      }
      await state('battle');
      const until = Date.now() + 45000;
      for (let i = 0; (await look()).state === 'battle'; i++) {
        assert.ok(Date.now() < until, 'the bomb never went off');
        const { targets: [spot] } = await look();
        await (spot ? inside(spot.x, spot.y) : inside(t.w * (0.2 + i * 0.37 % 0.6), t.h * (0.3 + i * 0.23 % 0.4)));
        await t.sleep(110);
      }
      await state('wipe');
      await cover('wipe');
      await state('mix');
      const after = await look();
      assert.notEqual(after.card, card, 'somebody else is waiting');
      assert.equal(after.hung.length, 0, 'the frames are empty again');
      assert.equal((await t.progress('paintpots')).wins, 3, 'every color made is one win');
      return;
    }
    // A wrong color is only a big sneeze.
    await t.page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('tinytaps-progress-v1'));
      Object.assign(saved.games.paintpots, { level: 2, momentum: 0 });
      localStorage.setItem('tinytaps-progress-v1', JSON.stringify(saved));
      document.querySelector('.pp').play({ tool: 'brush', act: 'pump' });
    });
    await t.until(() => { const l = document.querySelector('.pp').look(); return l.state === 'mix' && l.level === 2 && l.paints.every(p => p.home); }, null, 20000);
    const { ask } = await look(), parts = { orange: ['red', 'yellow'], green: ['yellow', 'blue'], purple: ['blue', 'red'] }[ask];
    assert.ok(parts, `level 2 asked for ${ask}`);
    await pour(parts[0]);
    await pour(parts[0]);
    await stir();
    await t.until(() => { const l = document.querySelector('.pp').look(); return l.state === 'mix' && l.slips === 1 && !l.covered; }, null, 20000);
    await pour(parts[0]);
    await pour(parts[1]);
    await stir();
    await state('paint');
    assert.equal((await look()).model.id, ask, 'the color it was hoping for');
    await cover('paint');
    const saved = await t.progress('paintpots');
    assert.deepEqual([saved.wins, saved.misses], [1, 1], 'one slip, one win');
    await t.tap('.view-switch');
    await t.until(() => document.querySelector('.pp-paper')?.look().pots.length === 4, null, 8000);
    await t.sleep(500);
    const paper = await t.page.evaluate(() => document.querySelector('.pp-paper').look()), color = (x, y) => t.page.evaluate(([a, b]) => document.querySelector('.pp-paper').colorAt(a, b), [x, y]);
    for (const [id, from, to] of [['red', [0.2, 0.3], [0.8, 0.3]], ['yellow', [0.5, 0.15], [0.5, 0.5]]]) {
      const pot = paper.pots.find(p => p.id === id);
      await t.tapAt(pot.x, pot.y);
      await t.sleep(120);
      await t.stroke([from, to].map(([x, y]) => ({ x: x * t.w, y: y * t.h })), { step: 30 });
    }
    assert.deepEqual([await color(t.w * 0.25, t.h * 0.3), await color(t.w * 0.5, t.h * 0.45), await color(t.w * 0.5, t.h * 0.3)], ['red', 'yellow', 'orange'], 'paints mix where they meet');
    await t.tapAt(paper.sponge.x, paper.sponge.y);
    await t.until(([x, y]) => document.querySelector('.pp-paper').colorAt(x, y) === null, [t.w * 0.25, t.h * 0.3], 6000);
  },

  faces: async t => {
    const look = () => t.page.evaluate(() => document.querySelector('.fc').look());
    const state = (name, ms = 25000) => t.until(s => document.querySelector('.fc').look().state === s, name, ms);
    const act = (name, ms = 25000) => t.until(s => document.querySelector('.fc').look().act?.state === s, name, ms);
    const inside = (x, y) => t.tapAt(Math.min(t.w - 4, Math.max(4, x)), Math.min(t.h - 4, Math.max(90, y)));
    // Everything somebody holds up is thrown until the face is whole.
    const dress = async () => {
      await state('dress');
      for (const until = Date.now() + 40000; (await look()).state === 'dress';) {
        assert.ok(Date.now() < until, 'the face never got whole');
        const { seats, busy, left } = await look(), seat = seats.find(o => o.part && o.right);
        if (seat && !busy && left.length) assert.ok(await t.makesSound(() => t.tapAt(seat.x, seat.y)), 'a thrown part was silent');
        await t.sleep(200);
      }
    };
    const whole = (base, ...parts) => t.page.evaluate(async ([base, parts]) => {
      const { PART } = await import('/js/games/faces/parts.js');
      return { base, parts: parts.map(id => ({ id, x: PART.get(id).at[0], y: PART.get(id).at[1] })) };
    }, [base, parts]);
    const play = wish => t.page.evaluate(o => document.querySelector('.fc').play(o), wish);
    const poke = async (done, ms = 30000) => {
      for (const until = Date.now() + ms; !(done(await look())); ) {
        assert.ok(Date.now() < until, `stuck: ${JSON.stringify((await look()).act)}`);
        const l = await look(), some = l.act?.little, at = some && some[Math.floor(Math.random() * some.length)];
        if (at) await inside(...at); else if (l.face) await inside(l.face.x, l.face.y);
        await t.sleep(180);
      }
    };
    const star = await whole('monster', 'eyes-googly', 'nose-clown', 'mouth-grin', 'hat-top');

    if (t.w < 600) {
      await t.page.evaluate(() => document.querySelector('.fc').next('sling'));
      await dress();
      await won(t, 'faces');
      await act('ready');
      const { face } = await look();
      await t.stroke([{ x: face.x, y: face.y }, { x: face.x - 40, y: face.y + 90 }, { x: face.x - 60, y: face.y + 180 }], { step: 40 });
      await act('glass');
      await poke(l => l.faces === 1);
      assert.equal((await t.savedJson('tinytaps-faces')).wall.length, 1, 'a face of the show is kept');
      // The third one eats until it bursts, and then the animals dress up too.
      await play({ faces: [star, star, star], act: 'feast' });
      await poke(l => l.state === 'party', 45000);
      for (const until = Date.now() + 30000; (await look()).party?.state === 'dress';) {
        assert.ok(Date.now() < until, 'the party never ended');
        const { left } = (await look()).party;
        if (left[0]) await inside(...left[0]);
        await t.sleep(120);
      }
      await t.until(() => Number(document.querySelector('.fc').dataset.shows) >= 1, null, 25000);
      await state('dress');
    } else {
      for (const kind of ['opera', 'sneeze', 'many']) {
        await play({ faces: [star, star, star], act: kind });
        await state('act');
        assert.equal((await look()).act.kind, kind);
        if (kind === 'opera') await t.stroke([[0.3, 0.7], [0.6, 0.4], [0.5, 0.12], [0.4, 0.5]].map(([x, y]) => ({ x: x * t.w, y: y * t.h })), { step: 60 });
        await poke(l => l.state !== 'act');
      }
    }

    // The dressing room.
    const wall = ((await t.savedJson('tinytaps-faces')) || {}).wall || [];
    await t.tap('.view-switch');
    await t.sleep(300);
    const kinds = await t.boxes('.fc-kind');
    assert.equal(kinds.length, 5);
    for (const n of [0, 1, 2]) {
      await t.tap(kinds[n]);
      await t.sleep(120);
      await t.tap((await t.boxes('.fc-item'))[0]);
      await t.sleep(120);
    }
    const room = () => t.page.evaluate(() => document.querySelector('.fc-room').look());
    const { parts } = await room();
    assert.equal(parts.length, 3);
    // Any part can be moved, and dropped on the tray to take it off.
    const nose = parts[1], tray = (await t.boxes('.fc-tray'))[0];
    await t.stroke([nose, { x: nose.x + 20, y: nose.y - 20 }, { x: nose.x + 40, y: nose.y - 40 }], { step: 30 });
    assert.ok((await room()).parts[1].x > nose.x + 20, 'the nose moved');
    const eyes = (await room()).parts[0];
    await t.stroke([{ x: eyes.x - 24, y: eyes.y }, { x: (eyes.x + tray.x) / 2, y: (eyes.y + tray.y) / 2 }, tray], { step: 30 });
    const kept = await t.savedJson('tinytaps-faces');
    assert.equal(kept.parts.length, 2, 'the eyes came off');
    assert.deepEqual(kept.wall || [], wall, 'the faces of the show stay');
    await t.tap('.view-switch');
    await state('dress');
    assert.equal((await look()).face.parts.length, 2, 'the face from the mirror opens the show');
  },

};
