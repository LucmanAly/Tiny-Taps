'use strict';

(() => {
  const launch = $('#openQuiz'), room = $('#quizRoom'), home = $('#quizHome');
  const stars = $('#quizStars'), question = $('#quizQuestion'), pairs = $('#quizPairs');
  const listen = $('#hearClue'), again = $('#newQuiz'), sound = $('#sound');
  const message = $('#quizAnnouncement');
  const friends = Object.keys(booClues);
  const nameOf = id => id[0].toUpperCase() + id.slice(1);
  const count = 5;
  const shuffle = list => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Each picture must also be unambiguous for the secondary visual hints.
  const canPair = {
    witch:    'pumpkin ghost cat vampire skeleton werewolf owl mummy robot raven frog bunny dragon',
    vampire:  'mummy ghost bat pumpkin zombie owl spider witch cat unicorn fairy frog',
    pumpkin:  'ghost bat cat skeleton spider vampire mummy zombie pirate wizard robot unicorn',
    ghost:    'witch cat spider owl pumpkin frog bunny fox wizard unicorn',
    bat:      'pumpkin skeleton spider mummy zombie frog robot pirate fox scarecrow',
    cat:      'bat witch pumpkin ghost mummy skeleton owl zombie robot frog wizard fairy',
    skeleton: 'werewolf owl zombie pumpkin cat witch ghost bat unicorn wizard fox frog',
    spider:   'owl werewolf witch cat pumpkin mummy zombie bat frog robot wizard fox',
    mummy:    'pumpkin cat owl witch spider bat fox frog bunny unicorn',
    zombie:   'skeleton cat pumpkin ghost owl werewolf vampire mummy wizard robot bunny pirate',
    werewolf: 'skeleton ghost pumpkin mummy spider bat owl zombie frog robot unicorn fairy',
    owl:      'werewolf witch zombie cat bat pumpkin skeleton ghost robot dragon mummy fairy',
    dragon:   'witch spider pirate scarecrow robot fox ghost vampire cat owl mummy skeleton',
    pirate:   'dragon fairy ghost spider owl robot zombie pumpkin werewolf bunny frog',
    fairy:    'skeleton pumpkin bat vampire mummy dragon robot fox owl raven zombie',
    monster:  'pumpkin witch vampire skeleton mummy owl cat frog bunny fairy scarecrow',
    scarecrow:'ghost spider bat owl vampire unicorn wizard zombie fox robot mummy',
    robot:    'ghost pumpkin frog dragon unicorn owl bunny cat spider witch fairy',
    wizard:   'mummy zombie cat bat spider fox pirate vampire ghost dragon robot',
    frog:     'wizard owl mummy spider unicorn bat vampire pirate skeleton robot cat',
    fox:      'bat zombie wizard vampire skeleton pirate robot spider mummy raven frog',
    bunny:    'wizard pumpkin robot skeleton ghost zombie pirate vampire raven scarecrow',
    raven:    'ghost robot zombie werewolf spider skeleton vampire unicorn frog mummy bunny',
    unicorn:  'pumpkin robot owl wizard witch skeleton vampire spider cat scarecrow ghost'
  };

  // Interleave familiar and new friends. Each appears once per pass with a
  // different question each time, so short visits also reach all 72 clues.
  const storageKey = new URL(location.href).searchParams.get('child') || 'boo-crew-quiz-v2';
  function makeBag(intro) {
    const variants = Object.fromEntries(friends.map(id => [id, shuffle(['a','b','c'])]));
    const bag = [];
    for (let pass = 0; pass < 3; pass++) {
      const order = (ids, lead) => intro && !pass
        ? [...lead, ...shuffle(ids.filter(id => !lead.includes(id)))] : shuffle(ids);
      const familiar = order(friends.slice(0,12), ['vampire','witch']);
      const extra = order(friends.slice(12), ['dragon','frog','robot']);
      extra.forEach((id,i) => {
        for (const key of [id, familiar[i]]) {
          const list = variants[key];
          if (intro && !pass && i < 3) {
            const preferred = key === 'witch' || key === 'vampire' ? 'c' : 'a';
            list.push(list.splice(list.indexOf(preferred), 1)[0]);
          }
          bag.push({id:key,version:list.pop()});
        }
      });
    }
    return bag;
  }
  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(saved) && saved.length <= friends.length * 3 &&
          saved.every(c => friends.includes(c.id) && ['a','b','c'].includes(c.version))) return saved;
    } catch {}
    return makeBag(true);
  }
  let bag = restore();
  function remember() {
    // Only clue IDs are stored on this device. No names or scores.
    try { localStorage.setItem(storageKey,JSON.stringify(bag)); } catch {}
  }
  function deal() {
    const dealt = [], used = new Set();
    let lastSide = -1, streak = 0;
    while (dealt.length < count) {
      if (!bag.length) bag = makeBag(false);
      const i = bag.findIndex(c => !dealt.some(d => d.id === c.id));
      if (i < 0) { bag = makeBag(false); continue; }
      dealt.push(bag.splice(i,1)[0]);
    }
    for (const c of dealt) {
      const options = shuffle(canPair[c.id].split(' '));
      const foil = options.find(id => !used.has(id) && !dealt.some(d => d.id === id));
      used.add(foil);
      const side = streak === 2 ? 1 - lastSide : Math.floor(Math.random() * 2);
      streak = side === lastSide ? streak + 1 : 1;
      lastSide = side;
      c.choices = side === 0 ? [c.id, foil] : [foil, c.id];
    }
    remember();
    return dealt;
  }

  // Recordings are made ahead of time with a neural voice. Decode on the
  // porch's unlocked audio context so transitions need no second gesture.
  const buffers = new Map();
  function loadClip(key) {
    const ctx = soundscape.context;
    if (!ctx) return;
    if (!buffers.has(key)) {
      const pending = fetch('quiz/sounds/' + key + '.mp3')
        .then(res => {
          if (!res.ok) throw Error('Recording unavailable');
          return res.arrayBuffer();
        })
        .then(data => ctx.decodeAudioData(data))
        .catch(() => { buffers.delete(key); return null; });
      buffers.set(key, pending);
    }
    return buffers.get(key);
  }
  let speechId = 0, playing, watchdog;
  function hush() {
    speechId++;
    clearTimeout(watchdog);
    room.classList.remove('talking');
    if (!playing) return;
    playing.onended = null;
    if (playing.stop) playing.stop();
    else playing.pause();
    playing = null;
  }
  async function say(key, after, gap = 0) {
    hush();
    if (quiet || room.hidden || document.hidden) return;
    soundscape.wake();
    const seq = speechId, ctx = soundscape.context;
    const done = () => {
      if (seq !== speechId) return;
      hush();
      if (after) after();
    };
    // Offline or interrupted audio must never trap the player on an answer.
    watchdog = setTimeout(done, 4800);
    const buffer = await loadClip(key);
    if (seq !== speechId) return;
    try {
      if (buffer && ctx) {
        const source = ctx.createBufferSource();
        playing = source;
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.onended = done;
        source.start(ctx.currentTime + gap);
      } else {
        const audio = new Audio('quiz/sounds/' + key + '.mp3');
        playing = audio;
        audio.onended = done;
        audio.play().catch(() => { if (seq === speechId) watchdog = delayDone(done); });
      }
      room.classList.add('talking');
    } catch { watchdog = delayDone(done); }
  }
  function delayDone(fn) {
    clearTimeout(watchdog);
    return setTimeout(fn, 1350);
  }

  let deck = [], current = 0, phase = 'closed', timer, lastTry = 0;
  const answer = () => deck[current];
  const clip = (card, kind) => card.id + '-' + kind;
  const sheetFor = id => 'quiz/friends' + (1 + Math.floor(friends.indexOf(id) / 4)) + '.webp';
  const sheets = new Map();
  function prepareArt(choices) {
    for (const id of choices) {
      const url = sheetFor(id);
      if (sheets.has(url)) continue;
      const pic = new Image();
      pic.decoding = 'async';
      pic.src = url;
      sheets.set(url, pic);
    }
  }
  function warm() {
    if (quiet || !soundscape.context) return;
    const card = answer(), next = deck[current + 1];
    if (card) {
      for (const part of [card.version, 'h' + card.version, 'yes']) loadClip(clip(card, part));
      if (next) loadClip(clip(next, next.version));
      else loadClip('finish');
    } else {
      for (const {id} of deck) loadClip(id + '-name');
      loadClip('friends');
    }
  }

  const starShape = '<svg viewBox="-27 -27 54 54" aria-hidden="true"><use href="#star" stroke-linejoin="round" stroke-width="3.2"/><path d="M-2 -13L0 -17M-14 -5L-10 -6" stroke="#fff8cf" fill="none" stroke-width="3.4" stroke-linecap="round"/></svg>';
  function score(n) { stars.setAttribute('aria-label', n + ' of ' + count + ' stars'); }
  function earn(button) {
    const slot = stars.children[current];
    slot.classList.add('found');
    score(current + 1);
    const from = point(button.querySelector('.qArt'), .45), to = point(slot, .5);
    burst(from, 'star', 12);
    if (still.matches) return;
    const fly = document.createElement('span');
    fly.className = 'qFly';
    fly.innerHTML = starShape;
    fly.style.cssText = `left:${to.x}px;top:${to.y}px;width:${to.w}px`;
    fx.append(fly);
    const x = from.x - to.x, y = from.y - to.y;
    const a = anim(fly, [
      {transform:`translate(${x}px,${y}px) scale(.2) rotate(-16deg)`, opacity:0},
      {transform:`translate(${x*.85}px,${y*.55}px) scale(1.7) rotate(10deg)`,opacity:1,offset:.4},
      {transform:'translate(0,0) scale(1)',opacity:1}
    ], 650, 'ease-in-out');
    if (a) a.onfinish = () => fly.remove(); else fly.remove();
  }
  function heading(text) {
    // Accent the part a child or a reading partner can point to.
    const cut = text.match(/(?:orange hair|red bow tie|a curly stem|arms up|at night|whiskers|bony fingers|eight legs|hello|orange shoes|furry paws|orange beak|breathe fire|yellow belly|gold horns|an eye patch|a ship|a telescope|magic wand|pink wings|in her hair|one eye|orange horns|blue fur|a straw hat|birds away|overalls|square head|a red heart|white beard|magic stick|on his hat|a pond|a crown|orange fur|orange tail|warm scarf|a carrot|long ears|the garden|yellow beak|a red hat|rainbow hair|one horn|pink hooves|the dragon|the pirate|the fairy|the monster|a scarecrow|the robot|a wizard|the frog|the fox|a bunny|the raven|a unicorn|a broom|two long teeth|a pointy hat|a red cape|and orange|a glowing smile|“[^”]*”|no feet|purple wings|upside down|a little bell|of bones|a bow tie|a web|a pink bow|wrapped up|bandages|green skin|purple hair|the moon|a red shirt|a green scarf|five stars|the witch|the vampire|the cat|the ghost|the bat|the spider|the mummy|the werewolf|a pumpkin|a skeleton|a zombie|an owl)[?!]$/i);
    if (cut) {
      const emphasis = document.createElement('span');
      emphasis.textContent = cut[0];
      question.replaceChildren(text.slice(0, cut.index), emphasis);
    } else question.textContent = text;
    question.classList.toggle('long', text.length > 25);
    anim(question, [{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}], 230);
  }
  function makeFriend(id, i) {
    const pos = friends.indexOf(id);
    const button = document.createElement('button');
    button.className = 'qFriend';
    button.dataset.friend = id;
    button.style.setProperty('--order', i);
    button.setAttribute('aria-label', nameOf(id));
    button.innerHTML = `<span class="qStage" aria-hidden="true">
      <span class="qPool"></span>
      <span class="qFigure"><span class="qArt" style="background-image:url(${sheetFor(id)});background-position:${pos%2*100}% ${Math.floor(pos/2)%2*100}%"></span></span>
      <span class="qName">${nameOf(id)}</span>
    </span>`;
    return button;
  }
  function draw(choices) {
    prepareArt(choices);
    pairs.replaceChildren(...choices.map(makeFriend));
    if (deck[current + 1]) prepareArt(deck[current + 1].choices);
  }
  function speakClue() {
    if (phase !== 'ask' && phase !== 'hint') return;
    const c = answer();
    const key = (phase === 'hint' ? 'h' : '') + c.version;
    listen.lastElementChild.textContent = 'Hear again';
    say(clip(c, key));
    warm();
  }
  function setPhase(next) {
    phase = next;
    room.dataset.phase = next;
    clearTimeout(timer);
  }
  function ask(auto = true) {
    hush();
    if (current === count) { celebrate(); return; }
    setPhase('ask');
    const c = answer();
    message.textContent = '';
    heading(booClues[c.id][c.version]);
    draw(c.choices);
    lastTry = 0;
    listen.lastElementChild.textContent = 'Listen';
    if (auto && !quiet) speakClue();
    if (room.matches(':focus-within') === false && document.activeElement === document.body && auto)
      listen.focus({preventScroll:true});
  }
  function start(auto) {
    current = 0;
    deck = deal();
    stars.innerHTML = starShape.repeat(count);
    score(0);
    again.hidden = true;
    listen.hidden = false;
    ask(auto);
  }

  function nextIn(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (phase !== 'won' || document.hidden) return;
      current++;
      ask();
    }, ms);
  }
  function praise() {
    if (quiet) nextIn(1600);
    else say(clip(answer(), 'yes'), () => nextIn(550), .18);
  }
  function choose(button) {
    if (phase !== 'ask' && phase !== 'hint') return;
    const c = answer();
    const {id, version} = c;
    const right = button.dataset.friend === id;
    if (!right && performance.now() < lastTry) return;
    soundscape.wake();
    if (right) {
      setPhase('won');
      heading(booClues[id].yes);
      button.classList.remove('cueMe');
      button.classList.add('hooray');
      for (const item of pairs.children) item.setAttribute('aria-disabled', 'true');
      soundscape.fx('treat');
      earn(button);
      praise();
      return;
    }
    lastTry = performance.now() + 1000;
    setPhase('hint');
    soundscape.fx('tap');
    const target = pairs.querySelector('[data-friend="' + id + '"]');
    target.classList.add('cueMe');
    anim(button.querySelector('.qFigure'), [
      {transform:'translateY(0)'}, {transform:'translateY(-4%)'}, {transform:'translateY(0)'}
    ], 390);
    heading(booClues[id]['h' + version]);
    if (!quiet) speakClue();
  }
  function celebrate() {
    setPhase('party');
    heading('You found five stars!');
    listen.hidden = true;
    again.hidden = false;
    draw(deck.map(c => c.id));
    message.textContent = 'Tap a friend to hear their name.';
    again.focus({preventScroll:true});
    for (const slot of stars.children) burst(point(slot, .8), 'star', 6);
    soundscape.fx('win');
    say('finish', () => { if (phase === 'party') say('friends', null, .3); }, .28);
    warm();
  }
  function greet(button) {
    const id = button.dataset.friend;
    soundscape.wake();
    soundscape.fx('chime');
    say(id + '-name');
    burst(point(button.querySelector('.qArt')), 'heart', 6);
    message.textContent = nameOf(id);
    anim(button.querySelector('.qFigure'), [
      {transform:'translateY(0)'}, {transform:'translateY(-15%) rotate(6deg)'},
      {transform:'translateY(0)'}
    ], 560);
  }
  function replay() {
    if (phase !== 'ask' && phase !== 'hint') return;
    // The bright platform stays in place so the original clue can be
    // heard alongside the extra help, for as long as the child wants.
    if (phase === 'hint') {
      const c = answer();
      setPhase('ask');
      heading(booClues[c.id][c.version]);
    }
    if (quiet) { sound.click(); return; }
    soundscape.wake();
    speakClue();
  }
  pairs.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !pairs.contains(button)) return;
    if (phase === 'party') greet(button);
    else choose(button);
  });
  listen.addEventListener('click', replay);
  question.addEventListener('click', replay);
  sound.addEventListener('click', () => {
    if (room.hidden) return;
    if (quiet) {
      hush();
      listen.lastElementChild.textContent = 'Listen';
      if (phase === 'won') nextIn(1350);
    } else if (phase === 'party') say('finish');
    else if (phase === 'won') { clearTimeout(timer); praise(); }
    else speakClue();
  });
  again.addEventListener('click', () => {
    soundscape.wake();
    start(true);
    listen.focus({preventScroll:true});
  });
  home.append($('#goPlay svg').cloneNode(true));
  function enter(byHand) {
    if (byHand) {
      soundscape.wake();
      const url = new URL(location.href);
      url.searchParams.set('quiz','1');
      url.searchParams.delete('monster');
      try { history.pushState({fromPorch:true},'',url); } catch {}
    }
    pausePorch();
    game.classList.add('in-quiz');
    room.hidden = false;
    document.title = 'Picture Quiz • Boo Crew!';
    start(byHand || soundscape.context?.state === 'running');
    if (byHand) listen.focus({preventScroll:true});
  }
  function leave() {
    hush();
    setPhase('closed');
    room.hidden = true;
    game.classList.remove('in-quiz');
    fx.replaceChildren();
    if (!game.classList.contains('in-book')) {
      document.title = 'Boo Crew! • Knock Knock!';
      resumePorch();
      launch.focus({preventScroll:true});
    }
  }
  function goHome() {
    if (history.state?.fromPorch && new URL(location.href).searchParams.has('quiz')) {
      history.back();
      return;
    }
    const url = new URL(location.href);
    url.searchParams.delete('quiz');
    try { history.replaceState(null,'',url); } catch {}
    leave();
  }
  function route() {
    const show = new URL(location.href).searchParams.has('quiz') && !game.classList.contains('in-book');
    if (show && room.hidden) enter(false);
    else if (!show && !room.hidden) leave();
  }
  launch.addEventListener('click', () => enter(true));
  home.addEventListener('click', goHome);
  window.addEventListener('popstate', route);
  document.addEventListener('keydown', event => {
    if (room.hidden || event.repeat) return;
    if (event.key === 'Escape') goHome();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const choices = [...pairs.children];
      const step = event.key === 'ArrowRight' ? 1 : -1;
      const last = choices.indexOf(document.activeElement);
      choices[last === -1 ? (step > 0 ? 0 : choices.length - 1) : (last + step + choices.length) % choices.length].focus();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (room.hidden) return;
    if (document.hidden) { hush(); clearTimeout(timer); }
    else if (phase === 'won') nextIn(1100);
    else if (!quiet && soundscape.context?.state === 'running') speakClue();
  });
  route();
})();
