// Persistent discoveries are independent of the session's pretend play.
// Each sticker is also a shortcut. Undiscovered ones lead to their room too.
export const moments = [
  ['teddy', 0, 'teddy', 'Cuddle Teddy'],
  ['peekaboo', 0, 'hide', 'Peekaboo'],
  ['hug', 0, 'reach', 'Cuddle together'],
  ['sleep', 0, 'moon', 'Bedtime'],
  ['bake', 1, 'muffin', 'Bake a muffin'],
  ['bubbles', 2, 'duck', 'Wash Ducky'],
  ['ride', 3, 'tractor', 'Tractor ride'],
  ['harvest', 3, 'bunny', 'Feed Bunny'],
];
export const ingredients = ['egg', 'milk', 'berry'];
export const produce = ['carrot', 'pumpkin', 'berry', 'flower'];
export const weather = ['sunshine', 'rain', 'rainbow', 'snow'];
export const bathSteps = ['soap', 'sponge', 'shower', 'towel'];
export const labels = {
  boy: 'Big brother', baby: 'Baby sister', can: 'Watering can', brush: 'Toothbrush',
  bottle: 'Milk bottle', berry: 'Strawberry', seed: 'Sprout', cloud: 'Weather',
  pot: 'Cooking pot', nap: 'Cot', picture: 'Sailboat picture', taps: 'Wash hands',
  buddy: 'Cuddle', night: 'Night light', fruit: 'Fruit', tree: 'Pick an apple',
  book: 'Storybook', bird: 'Birdhouse', rack: 'Towels', drive: 'Windmill',
  build: 'Blocks', music: 'Stacking rings', fridge: 'Refrigerator', window: 'Window',
};
export const label = id => labels[id] || id[0].toUpperCase() + id.slice(1);
export function newHouse(night = false, saved = []) {
  return {
    room: 0, night, nap: false, album: false, saved: new Set(Array.isArray(saved) ? saved : []),
    recipe: [], baked: false, fruit: 0, song: 0, wash: 0, suds: 0, floating: 'duck',
    sky: 0, growth: 0, crop: 0, picked: 0, blocks: 0, story: 0, wishes: 0,
  };
}
export function toys(s) {
  switch (s.room) {
    case 0: return ['teddy', 'ball', 'rattle', 'bottle'];
    case 1: return [...ingredients.map((v, i) => s.recipe.includes(v)
      ? ['apple', 'bananas', 'carrot'][i] : v), s.baked ? 'muffin' : s.recipe.length === 3 ? 'spoon' : 'bowl'];
    case 2: return ['soap', 'sponge', 'boat', 'towel'];
    case 3: return ['tractor', 'can', s.growth === 2 ? produce[s.crop] : 'seed', 'kite'];
  }
}
export function wish(s) {
  switch (s.room) {
    case 0: return s.nap ? null : ['teddy', 'rattle', 'bottle', 'ball'][s.wishes % 4];
    case 1: return s.baked ? 'muffin' : ingredients.find(v => !s.recipe.includes(v)) || 'spoon';
    case 2: return bathSteps[s.wash];
    case 3: return s.growth < 2 ? 'can' : produce[s.crop];
  }
}
export function enter(s, room) {
  s.album = false;
  s.room = room;
  if (room !== 0) s.nap = false;
}

// Rules are synchronous, even when the response is animated. No timeout can
// advance a recipe, undo a second tap, or wake a child in a different room.
export function play(s, key, target = '') {
  const a = { key, sound: 'pop', word: label(key), effect: 'stars', to: target };
  const react = (effect, sound, word, voice, memory) =>
    Object.assign(a, { effect, sound, word, voice, memory });

  if (key === wish(s)) s.wishes++;
  if (key === 'baby' && s.nap) key = 'nap';
  if (key === 'baby' && target === 'nap' && !s.nap) key = 'nap';
  if (key === 'lamp' || key === 'night') {
    s.night = !s.night;
    if (!s.night) s.nap = false;
    return react('shine', 'chime', s.night ? 'Moon' : 'Sun');
  }
  if (key === 'nap' || key === 'mobile') {
    s.nap = !s.nap;
    s.night = s.nap;
    return s.nap ? react('lullaby', 'bell', 'Moon', 'yawn', 'sleep')
      : react('happy', 'chime', 'Morning', 'coo');
  }
  if (key === 'buddy' || (key === 'boy' && target === 'baby') || (key === 'baby' && target === 'boy')) {
    s.nap = false;
    return react('hug', 'gentleGift', 'Hug', 'delight', 'hug');
  }
  if (key === 'boy') return react('wave', 'clapClap', 'Brother', 'boy');
  if (key === 'baby') return react('peek', 'pop', 'Baby', 'laugh', 'peekaboo');
  if (key === 'cloud' || key === 'window') {
    s.sky = (s.sky + 1) % weather.length;
    if (s.sky === 1 && s.room === 3) s.growth = Math.min(2, s.growth + 1);
    return react('weather', 'shimmer', weather[s.sky]);
  }
  if (key === 'bird') return react('flight', 'chirp', 'Bird');
  if (key === 'music' || key === 'pans' || key === 'pot') {
    s.song = (s.song + 1) % 8;
    return react('notes', 'bell', '');
  }
  if (s.room === 0) {
    switch (key) {
      case 'teddy': return react('hold', 'gentleGift', 'Teddy', 'coo', 'teddy');
      case 'bottle': return react('hold', 'glug', 'Milk', 'gulp');
      case 'ball': return react('bounce', 'boing', 'Ball', 'boy');
      case 'rattle': return react('shake', '', 'Rattle', 'rattle');
      case 'train': return react('train', 'toot', 'Train');
      case 'picture': return react('sail', 'foghorn', 'Boat');
      case 'build':
        s.blocks = s.blocks % 4 + 1;
        return react('tower', 'thud', 'Blocks');
      case 'book':
        s.story = (s.story + 1) % 4;
        return react('read', 'rustle', 'Book');
    }
  }
  if (s.room === 1) {
    if (key.startsWith('recipe')) key=ingredients[Number(key.slice(6))];
    if (key === 'fridge' || key === 'herbs') {
      a.item = ['apple', 'bananas', 'carrot', 'berry'][s.fruit++ % 4];
      return react('eat', 'crunch', label(a.item), 'laugh');
    }
    if (['apple', 'carrot', 'bananas'].includes(key)) return react('eat', 'chomp', label(key), 'coo');
    if (s.baked) {
      s.baked = false;
      s.recipe = [];
      a.item = 'muffin';
      return react('eat', 'chomp', 'Muffin', 'delight', 'bake');
    }
    if (s.recipe.length === 3) {
      s.baked = true;
      return react('cook', 'chime', 'Muffin');
    }
    a.item = ingredients.includes(key) && !s.recipe.includes(key) ? key : wish(s);
    s.recipe.push(a.item);
    return react('mix', a.item === 'milk' ? 'glug' : 'pop', label(a.item));
  }
  if (s.room === 2) {
    if (key.startsWith('bubble')) {
      s.suds &= ~(1 << Number(key.slice(6)));
      return react('stars','pop','',s.suds ? null : 'laugh');
    }
    if (key === 'brush' || key === 'mirror') return react('brush', 'rustle', 'Teeth', 'boy');
    if (key === 'taps') return react('water', 'trickle', 'Water');
    if (key === 'boat') {
      s.floating = s.floating === 'duck' ? 'boat' : 'duck';
      return react('sail', 'splash', label(s.floating));
    }
    if (key === 'rack') key = 'towel';
    if (key === 'tub' || key === 'duck') key = wish(s);
    s.floating = 'duck';
    if (key === 'soap') {
      s.suds = 7; s.wash = 1;
      return react('foam', 'quack', 'Soap');
    }
    if (key === 'sponge') {
      s.suds = 7; s.wash = 2;
      return react('scrub', 'squeak', 'Sponge');
    }
    if (key === 'shower') {
      s.suds = 0; s.wash = 3;
      return react('rinse', 'splash', 'Water');
    }
    if (key === 'towel') {
      s.suds = 0; s.wash = 0;
      return react('dry', 'quack', 'Towel', 'laugh', 'bubbles');
    }
  }
  if (s.room === 3) {
    if (key === 'butterfly') return react('flutter','sparkle','Butterfly');
    if (key === 'tree') {
      s.picked = (s.picked + 1) % 5;
      a.item = 'apple';
      return react('eat', 'crunch', 'Apple', 'coo');
    }
    if (key === 'tractor') return react('drive', 'puttPutt', 'Tractor', 'boy', 'ride');
    if (key === 'kite') return react('fly', 'whoosh', 'Kite');
    if (key === 'drive') return react('spin', 'rumble', 'Windmill');
    if (key === 'bunny' && s.growth<2) return react('hop','boing','Bunny');
    if (s.growth === 2) {
      a.item = produce[s.crop];
      s.growth = 0;
      s.crop = (s.crop + 1) % produce.length;
      return react('harvest', 'pluck', label(a.item), 'delight', 'harvest');
    }
    s.growth++;
    return react('pour', s.growth === 1 ? 'trickle' : 'sprout', s.growth === 1 ? 'Water' : label(produce[s.crop]));
  }
  return a;
}
