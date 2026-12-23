// What a real device holds after months with Tiny Taps 5.33: two children
// with their own keepsakes, menus and progress, in the exact shapes that
// version saved. Child one uses plain keys, child two the "::c2" suffix.

const j = JSON.stringify;
const picture = color => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="${color}"/></svg>`;
const played = (plays, wins, misses, level, details = {}, lastPlayed = 1797000000000) =>
  ({ plays, wins, misses, level, momentum: 1, lastPlayed, details });

// Things a child made or earned. No update may ever change or lose these.
export const KEEPSAKES = {
  'tinytaps-stickers': j(['dog', 'cat', 'cow', 'toy:car', 'toy:boat', 'food:carrot']),
  'tinytaps-wins': '34',
  'tinytaps-sticker-scenes': j({ farm: [{ id: 'dog', x: 0.2, y: 0.6 }, { id: 'toy:car', x: 0.7, y: 0.8 }], jungle: [], ocean: [{ id: 'cat', x: 0.5, y: 0.5 }] }),
  'tinytaps-gallery': j([{ svg: picture('#ff8a70'), name: 'Dog' }, { svg: picture('#73b9ff'), name: 'Cat' }]),
  'tinytaps-coloring-drafts': j({ parrot: [['body', '#1E88E5'], ['wing', '#E53935']] }),
  'tinytaps-coloring-last': 'parrot',
  'tinytaps-music-tunes': j([{ inst: 'bars', notes: [[0, 0], [1, 300], [2, 300], [4, 250]] }, { inst: 'dog', notes: [[3, 0], [5, 400]] }]),
  'tinytaps-faces': j({ base: 'monster', parts: [{ id: 'eyes-round', x: 100, y: 92 }, { id: 'nose-button', x: 100, y: 120 }, { id: 'mouth-smile', x: 100, y: 154 }] }),
  'tinytaps-playhouse-photos': j(['teddy', 'hug', 'ride']),
  'tinytaps-playhouse-outfit': '1',
  'tinytaps-babyboo-v1': j({ version: 1, scene: 'home', held: null, items: { leaf: 'path', candy: 'basket', flower: 'path' }, dropped: {}, boat: { phase: 'none', cargo: null, progress: 0 }, memories: { shared: true, boat: true, home: false, flower: false, peekaboo: true, music: false } }),
  'tinytaps-count-max': '10',
  'tinytaps-trace-width': 'wide',
};
// The garden keeps growing while nobody looks, so only parts of it are fixed.
export const GARDEN = {
  v: 1, at: 1797000000000,
  plots: [{ k: 'pumpkin', g: 5, w: 0.4 }, { k: 'tulip', g: 5, w: 0.2 }, { w: 0 }, { w: 0 }],
  heap: ['carrot', 'tomato', 'apple'], grown: ['carrot', 'tomato', 'pumpkin'],
};

const CHILD_ONE = {
  ...KEEPSAKES,
  'tinytaps-playhouse-garden': j(GARDEN),
  'tinytaps-profile': 'early',
  'tinytaps-hidden': j(['wash', 'feedme', 'sort', 'pattern', 'puzzle', 'numberbook']),
  'tinytaps-puzzle-mode': 'shapes',
  'tinytaps-progress-v1': j({
    totalPlays: 60, totalWins: 80, totalMisses: 12, recent: ['wash', 'colors', 'playhouse', 'sort', 'music'],
    games: {
      wash: played(6, 9, 0, 3, { dog: { wins: 2, misses: 0 }, cow: { wins: 1, misses: 0 } }),
      feedme: played(4, 7, 3, 2, { dog: { wins: 3, misses: 2 } }, 1797500000000),
      sort: played(2, 3, 1, 2, { duck: { wins: 1, misses: 1 } }),
      peekaboo: played(8, 40, 0, 3), sounds: played(5, 6, 2, 2, { cow: { wins: 2, misses: 2 } }),
      bigsmall: played(4, 8, 2, 3, { round: { wins: 8, misses: 2 } }), pattern: played(2, 3, 1, 2, { round: { wins: 3, misses: 1 } }),
      colors: played(9, 12, 5, 2, { teal: { wins: 1, misses: 3 } }),
      shapes: played(3, 5, 4, 2, { oval: { wins: 0, misses: 2 } }),
      puzzle: played(7, 11, 3, 3, { 'build:car': { wins: 4, misses: 1 }, 'animal:Dog': { wins: 2, misses: 0 } }, 1797400000000),
      counting: played(5, 9, 0, 2, { 3: { wins: 4, misses: 0 } }),
      animals: played(3, 4, 2, 1, { Camel: { wins: 0, misses: 2 } }),
      playhouse: played(20, 30, 0, 3),
    },
  }),
};

// Child two has a menu a parent arranged by hand and only some data.
const CHILD_TWO = {
  'tinytaps-stickers': j(['lion', 'toy:rocket']),
  'tinytaps-wins': '11',
  'tinytaps-music-tunes': j([{ inst: 'bars', notes: [[7, 0], [6, 200]] }]),
  'tinytaps-playhouse-photos': j(['duck']),
  'tinytaps-profile': 'custom',
  'tinytaps-home-games': j(['playhouse', 'feedme', 'music', 'bubbles', 'peekaboo', 'coloring', 'puzzle', 'babyboo', 'boocrew']),
  'tinytaps-more-games': j(['sounds', 'colors', 'shapes', 'counting', 'numberbook', 'memory', 'stickers', 'shadow', 'bigsmall', 'pattern', 'sort', 'wash', 'trace', 'animals', 'vehicles', 'paintpots', 'faces']),
  'tinytaps-hidden': j(['wash', 'shadow', 'bigsmall']),
  'tinytaps-progress-v1': j({
    totalPlays: 5, totalWins: 6, totalMisses: 1, recent: ['feedme', 'music'],
    games: { feedme: played(3, 6, 1, 2, { pig: { wins: 2, misses: 1 } }), music: played(2, 0, 0, 1) },
  }),
};

export const FAMILY = {
  'tinytaps-children': j({ active: 'c1', list: [{ id: 'c1', name: 'Ada', avatar: 'bunny' }, { id: 'c2', name: 'Ben', avatar: 'bear' }] }),
  'tinytaps-volume': '0.6',
  'tinytaps-celebrations': 'gentle',
  'tinytaps-tap-place': '1',
  'tinytaps-voice': '',
  ...CHILD_ONE,
  ...Object.fromEntries(Object.entries(CHILD_TWO).map(([key, value]) => [`${key}::c2`, value])),
};
