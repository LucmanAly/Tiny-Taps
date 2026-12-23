import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const files = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
}
walk(path.join(root, 'js'));

for (const file of files.filter(f => f.endsWith('.js'))) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    if (!match[1].startsWith('.')) continue;
    const target = path.resolve(path.dirname(file), match[1]);
    if (!fs.existsSync(target)) errors.push(`${path.relative(root, file)} imports missing ${match[1]}`);
  }
}

const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const versionSource = fs.readFileSync(path.join(root, 'js/data/version.js'), 'utf8');
const releaseVersion = (versionSource.match(/VERSION = '([^']+)'/) || [])[1];
if (!releaseVersion) errors.push('Could not read displayed release version');
else {
  const styles = fs.readdirSync(path.join(root, 'css/games')).map(name => `css/games/${name}`);
  for (const asset of ['css/main.css', ...styles, 'js/app.js']) {
    if (!indexHtml.includes(`"${asset}?v=${releaseVersion}"`)) {
      errors.push(`index.html does not use the ${releaseVersion} cache key for ${asset}`);
    }
    if (!sw.includes(`'${asset}'`)) errors.push(`${asset} is missing from the offline cache`);
  }
  if (!sw.includes(`tiny-taps-v${releaseVersion}`)) {
    errors.push(`Service-worker cache does not match displayed version ${releaseVersion}`);
  }
}
const assetBlock = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
if (!assetBlock) errors.push('Could not find service-worker ASSETS list');
else {
  // Strip `//` line comments before pairing quotes — an apostrophe or a
  // quoted phrase inside a comment (e.g. "the baby's four poses") would
  // otherwise be read as a string-literal delimiter and desync every
  // quote pairing after it.
  const withoutComments = assetBlock[1].replace(/\/\/[^\n]*/g, '');
  for (const match of withoutComments.matchAll(/['"]([^'"]+)['"]/g)) {
    const asset = match[1];
    if (asset === '.') continue;
    if (!fs.existsSync(path.join(root, asset))) errors.push(`Service worker references missing ${asset}`);
  }
}

const daddySharkAsset = 'assets/art/daddy-shark-coloring.svg';
const motuColoringAsset = 'assets/art/motu-coloring.svg';
const johnColoringAsset = 'assets/art/john-the-don-coloring.svg';
const patluColoringAsset = 'assets/art/patlu-coloring.svg';
const uploadedColoringAssets = [
  'assets/art/family-man-coloring.svg',
  'assets/art/family-woman-coloring.svg',
  'assets/art/family-baby-camera-coloring.svg',
  'assets/art/family-boy-coloring.svg',
  'assets/art/chingam-coloring.svg',
];
const externalColoringAssets = [
  daddySharkAsset,
  motuColoringAsset,
  johnColoringAsset,
  patluColoringAsset,
  ...uploadedColoringAssets,
  'assets/art/parrot-coloring.svg',
];
for (const required of externalColoringAssets) {
  if (!sw.includes(`'${required}'`)) errors.push(`Service worker does not cache ${required}`);
}

const coloringSource = ['coloring.js', 'coloring/pages.js', 'coloring/paints.js'].map(file => fs.readFileSync(path.join(root, 'js/games', file), 'utf8')).join('\n');
for (const required of externalColoringAssets) {
  if (!coloringSource.includes(`src: '${required}'`)) {
    errors.push(`Coloring game does not include ${required} as a page`);
  }
}

const daddySharkSvg = fs.readFileSync(path.join(root, daddySharkAsset), 'utf8');
const daddySharkRegions = [...daddySharkSvg.matchAll(/data-region="([^"]+)"/g)].map(match => match[1]);
const expectedDaddySharkRegions = [
  'head', 'muzzle', 'belly', 'right-fin-tail', 'mouth', 'left-fin', 'dorsal-fin',
];
if (daddySharkRegions.join(',') !== expectedDaddySharkRegions.join(',')) {
  errors.push('Daddy Shark SVG must expose exactly the seven expected coloring regions');
}
if (daddySharkSvg.includes('<image') || daddySharkSvg.includes('preserveAspectRatio="none"')) {
  errors.push('Daddy Shark SVG must remain editable vector art without distortion');
}
if (!daddySharkSvg.includes('data-fixed="true" pointer-events="none"')) {
  errors.push('Daddy Shark fixed face, tooth, and outline details must pass taps through');
}

const motuColoringSvg = fs.readFileSync(path.join(root, motuColoringAsset), 'utf8');
const motuRegions = [...motuColoringSvg.matchAll(/data-region="([^"]+)"/g)].map(match => match[1]);
const expectedMotuRegions = ['pants', 'shirt-body', 'skin', 'shirt-sleeves', 'shirt-sleeves', 'vest', 'vest', 'pants', 'skin', 'shoes', 'skin', 'shoes', 'collar'];
if (motuRegions.join(',') !== expectedMotuRegions.join(',')) {
  errors.push('Character SVG must expose the expected grouped coloring regions');
}
if (motuColoringSvg.includes('<image') || motuColoringSvg.includes('preserveAspectRatio="none"')) {
  errors.push('Character SVG must remain editable vector art without distortion');
}
if (!motuColoringSvg.includes('data-fixed="true" pointer-events="none"')) {
  errors.push('Character fixed outlines and facial details must pass taps through');
}

const additionalColoringRegions = new Map([
  [johnColoringAsset, ['shirt-body', 'pants', 'skin', 'sleeves', 'shoes', 'shoes', 'skin', 'sleeves', 'sleeves', 'trim', 'sleeves', 'skin', 'trim', 'skin', 'skin', 'trim', 'skin', 'trim', 'sleeves']],
  [patluColoringAsset, ['face', 'outfit', 'face', 'pants', 'pants', 'shoes', 'shoes', 'glasses-lenses', 'glasses-lenses', 'collar']],
]);
for (const [asset, expectedRegions] of additionalColoringRegions) {
  const svg = fs.readFileSync(path.join(root, asset), 'utf8');
  const regions = [...svg.matchAll(/data-region="([^"]+)"/g)].map(match => match[1]);
  if (regions.join(',') !== expectedRegions.join(',')) {
    errors.push(`${asset} must expose the expected grouped coloring regions`);
  }
  if (svg.includes('<image') || svg.includes('preserveAspectRatio="none"')) {
    errors.push(`${asset} must remain editable vector art without distortion`);
  }
  if (!svg.includes('data-fixed="true" pointer-events="none"')) {
    errors.push(`${asset} fixed outlines and facial details must pass taps through`);
  }
}

const uploadedColoringGroups = new Map([
  ['assets/art/family-man-coloring.svg', ['skin', 'shirt', 'pants', 'shoes', 'hair']],
  ['assets/art/family-woman-coloring.svg', ['skin', 'blouse', 'pants', 'hair']],
  ['assets/art/family-baby-camera-coloring.svg', ['skin', 'shirt', 'camera', 'camera-lens']],
  ['assets/art/family-boy-coloring.svg', ['skin', 'shirt', 'hair']],
  ['assets/art/chingam-coloring.svg', ['skin', 'uniform-shirt', 'uniform-pants', 'cap', 'belt', 'shoes']],
]);
for (const [asset, requiredGroups] of uploadedColoringGroups) {
  const svg = fs.readFileSync(path.join(root, asset), 'utf8');
  const groups = [...svg.matchAll(/data-region="([^"]+)"/g)].map(match => match[1]);
  for (const group of requiredGroups) {
    if (!groups.includes(group)) errors.push(`${asset} is missing grouped ${group} coloring paths`);
  }
  if (groups.length < requiredGroups.length * 2) {
    errors.push(`${asset} does not join enough split paths into logical coloring regions`);
  }
  if (svg.includes('<image') || svg.includes('preserveAspectRatio="none"')) {
    errors.push(`${asset} must remain editable vector art without distortion`);
  }
  if (!svg.includes('data-fixed="true" pointer-events="none"')) {
    errors.push(`${asset} fixed outlines and facial details must pass taps through`);
  }
}
// Uploaded parrot must remain paintable vector art with closed, separate parts.
const parrotSvg = fs.readFileSync(path.join(root, 'assets/art/parrot-coloring.svg'), 'utf8');
const parrotPaths = [...parrotSvg.matchAll(/<path\b[^>]*>/g)].map(match => match[0]);
const parrotGroups = new Set();
for (const element of parrotPaths) {
  const region = element.match(/data-region="([^"]+)"/);
  if (region) {
    parrotGroups.add(region[1]);
    const data = (element.match(/\bd="([^"]+)"/) || [])[1];
    if (!data || !/[zZ]\s*$/.test(data)) errors.push('Parrot coloring paths must be closed');
  } else if (!element.includes('data-fixed="true" pointer-events="none"')) {
    errors.push('Parrot fixed ink and eye details must pass taps through');
  }
}
if ([...parrotGroups].sort().join(',') !== 'beak,body,feet,head,tail,wing') {
  errors.push('Parrot must expose its six separate coloring regions');
}
if (parrotSvg.includes('<image') || parrotSvg.includes('preserveAspectRatio="none"')) {
  errors.push('Parrot must remain editable vector art without distortion');
}

for (const color of ['#8B5CF6', '#17B7D6', '#8B5A2B', '#D8A17D']) {
  if (!coloringSource.includes(color)) errors.push(`Coloring palette is missing ${color}`);
}
if (!coloringSource.includes("id: 'characters'") || !coloringSource.includes("id: 'all'")) {
  errors.push('Coloring game must expose All Pictures and Characters filters');
}

const animals = fs.readFileSync(path.join(root, 'js/data/animals.js'), 'utf8');
for (const match of animals.matchAll(/(?:art|photo|sound):\s*['"]([^'"]+)['"]/g)) {
  if (!fs.existsSync(path.join(root, match[1]))) errors.push(`Animal data references missing ${match[1]}`);
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
for (const icon of manifest.icons || []) {
  if (!fs.existsSync(path.join(root, icon.src))) errors.push(`Manifest references missing ${icon.src}`);
}
const pwaIcons = new Map([
  ['icons/tiny-taps-touch-180.png', 180],
  ['icons/tiny-taps-touch-192.png', 192],
  ['icons/tiny-taps-touch-512.png', 512],
]);
function pngDimensions(file) {
  const data = fs.readFileSync(file);
  if (data.toString('ascii', 1, 4) !== 'PNG') return null;
  return [data.readUInt32BE(16), data.readUInt32BE(20)];
}
for (const [asset, size] of pwaIcons) {
  const full = path.join(root, asset);
  if (!fs.existsSync(full)) {
    errors.push(`Tiny Taps icon set is missing ${asset}`);
    continue;
  }
  const dimensions = pngDimensions(full);
  if (!dimensions || dimensions[0] !== size || dimensions[1] !== size) {
    errors.push(`${asset} must be exactly ${size}x${size}`);
  }
  if (!sw.includes(`'${asset}'`)) errors.push(`Service worker does not cache ${asset}`);
}
if (!indexHtml.includes('icons/tiny-taps-touch-180.png')
    || !indexHtml.includes('icons/tiny-taps-touch-192.png')) {
  errors.push('HTML must use the new Tiny Taps touch icon for Apple and browser icons');
}
const manifestIconSources = (manifest.icons || []).map(icon => icon.src);
if (manifestIconSources.join(',') !==
    'icons/tiny-taps-touch-192.png,icons/tiny-taps-touch-512.png') {
  errors.push('PWA manifest must use the new Tiny Taps touch icon set');
}

// Computer speech during gameplay is restricted to two game modules: Big/Small
// round start and Play House interaction cues. Every other game that says a word
// uses bundled Piper audio.
const voiceGames = new Set([
  'js/games/bigsmall.js',
  'js/games/playhouse.js',
]);
for (const file of files.filter(f => f.includes(`${path.sep}games${path.sep}`))) {
  // Forward slashes on every OS, so Windows paths match the list above.
  const rel = path.relative(root, file).split(path.sep).join('/');
  const source = fs.readFileSync(file, 'utf8');
  if (source.includes('speakWord(') && !voiceGames.has(rel)) {
    errors.push(`${rel} uses the restricted computer-speech channel`);
  }
}

for (const rel of voiceGames) {
  const source = fs.readFileSync(path.join(root, rel), 'utf8');
  const calls = [...source.matchAll(/\.speakWord\(/g)].length;
  if (calls !== 1) errors.push(`${rel} must contain exactly one computer-speech trigger (found ${calls})`);
}
const exactVoiceCalls = new Map([
  ['js/games/bigsmall.js', "ctx.speech.speakWord(target.size === 'big' ? 'Big' : 'Small')"],
  ['js/games/playhouse.js', 'speech.speakWord(word'],
]);
for (const [rel, expected] of exactVoiceCalls) {
  const source = fs.readFileSync(path.join(root, rel), 'utf8');
  if (!source.includes(expected)) errors.push(`${rel} does not use its required single-name voice value`);
}

const [
  { ANIMALS },
  { TRACE_ANIMALS },
  { nextPathPoint },
  { FIRST_WORD_CATEGORIES },
  {
    COUNTING_NUMBERS,
    BIG_NUMBER_SEQUENCE,
    numberWords,
    formatNumber,
    numberSize,
    numberVoicePath,
  },
  {
    DEFAULT_PAGE_DELAY,
    normalizePageDelay,
    pageDelayLabel,
  },
] = await Promise.all([
  import('../js/data/animals.js'),
  import('../js/data/trace-items.js'),
  import('../js/games/trace/follow.js'),
  import('../js/data/words.js'),
  import('../js/data/numbers.js'),
  import('../js/games/numbers/book.js'),
]);
if (COUNTING_NUMBERS.length !== 101 || COUNTING_NUMBERS.some((value, index) => value !== index)) {
  errors.push('Number Book counting mode must contain every whole number from 0 through 100');
}
const expectedBigNumbers = [
  0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
  1_000, 10_000, 100_000, 1_000_000, 10_000_000, 100_000_000,
  1_000_000_000, 10_000_000_000, 100_000_000_000, 1_000_000_000_000,
];
if (BIG_NUMBER_SEQUENCE.join(',') !== expectedBigNumbers.join(',')) {
  errors.push('Number Book big-number mode must contain tens and place values through one trillion');
}
const spokenNumberChecks = new Map([
  [0, 'zero'],
  [42, 'forty-two'],
  [100, 'one hundred'],
  [1_000, 'one thousand'],
  [100_000, 'one hundred thousand'],
  [1_000_000_000_000, 'one trillion'],
]);
for (const [value, expected] of spokenNumberChecks) {
  if (numberWords(value) !== expected) errors.push(`Number Book says ${value} incorrectly`);
}
if (formatNumber(1_000_000_000_000) !== '1,000,000,000,000') {
  errors.push('Number Book must group large display numbers with commas');
}
const numberSizeChecks = new Map([
  [100, 'large'],
  [1_000, 'compact'],
  [10_000, 'small'],
  [1_000_000, 'smaller'],
  [100_000_000, 'tiny'],
  [1_000_000_000_000, 'smallest'],
]);
for (const [value, expected] of numberSizeChecks) {
  if (numberSize(value) !== expected) errors.push(`Number Book sizes ${value} incorrectly`);
}
if (!fs.readFileSync(path.join(root, 'js/games/numbers/book.js'), 'utf8').includes("title: '10s & Big Numbers'")) {
  errors.push('Number Book must use the complete 10s & Big Numbers mode name');
}
// Line endings normalized, so a CRLF checkout (Windows) passes the same checks.
const numberbookSource = fs.readFileSync(path.join(root, 'js/games/numbers/book.js'), 'utf8').replace(/\r\n/g, '\n');
if (numberbookSource.includes('.speakWord(') || !numberbookSource.includes('audio.play(numberVoiceKey(value)')) {
  errors.push('Number Book must play bundled Piper clips instead of browser speech');
}
if (DEFAULT_PAGE_DELAY !== 0.25
    || normalizePageDelay(null) !== DEFAULT_PAGE_DELAY
    || normalizePageDelay(-1) !== 0
    || normalizePageDelay(0.37) !== 0.25
    || normalizePageDelay(5) !== 2
    || pageDelayLabel(0) !== 'Instant'
    || pageDelayLabel(1) !== '1 second') {
  errors.push('Number Book page delay must support remembered quarter-second choices from Instant to 2 seconds');
}
if (!numberbookSource.includes('PAGE_DELAY_STORAGE_KEY')
    || !numberbookSource.includes('cancelPendingTurn(true)')
    || !numberbookSource.includes('render();\n    });')) {
  errors.push('Number Book must remember page timing and switch modes without a delayed page turn');
}
// The rockets count, count down and name planets with the same recordings.
const tripSource = fs.readFileSync(path.join(root, 'js/games/numbers/trip.js'), 'utf8');
if (!tripSource.includes('audio.playVoice(`number:${value}`') || !tripSource.includes('numberVoicePath(i)')) {
  errors.push('Numbers must count with bundled Piper clips');
}
const expectedNumberAudioValues = [...new Set([...COUNTING_NUMBERS, ...BIG_NUMBER_SEQUENCE])];
if (expectedNumberAudioValues.length !== 111) {
  errors.push('Number Book must have exactly 111 unique spoken values');
}
for (const value of expectedNumberAudioValues) {
  const asset = numberVoicePath(value);
  if (!fs.existsSync(path.join(root, asset))) errors.push(`Number Book is missing Piper clip ${asset}`);
}
if (!sw.includes('...NUMBER_AUDIO_ASSETS')) {
  errors.push('Service worker must include the complete generated Number Book audio collection');
}
if (TRACE_ANIMALS.length !== ANIMALS.length) errors.push('Trace animal catalog does not cover every animal');
const traceSignatures = new Set();
for (const item of TRACE_ANIMALS) {
  if (!item.paths?.length) errors.push(`Trace animal ${item.id} has no outline`);
  traceSignatures.add((item.paths || []).join('|'));
}
if (traceSignatures.size !== TRACE_ANIMALS.length) errors.push('Trace animals must have distinct outlines');

// A stationary contact cannot advance, a closed path cannot jump from its
// overlapping start to its endpoint, and sampled movement along a line does
// reach the end reliably.
const closed = { pts: Array.from({ length: 101 }, (_, i) => ({
  x: i === 100 ? 0 : i, y: 0, len: i,
})) };
if (nextPathPoint(closed, 0, { x: 0, y: 0 }, 0) !== 0) errors.push('Trace advances without movement');
if (nextPathPoint(closed, 0, { x: 0, y: 0 }, 6) >= 100) errors.push('Trace can jump across a closed path');
const line = { pts: Array.from({ length: 101 }, (_, i) => ({ x: i, y: 0, len: i })) };
let linePoint = 0;
for (let x = 6; x <= 102; x += 6) linePoint = nextPathPoint(line, linePoint, { x: Math.min(x, 100), y: 0 }, 6);
if (linePoint !== 100) errors.push('Trace does not follow valid sampled movement to completion');

// Sticker Book: every page is drawn at every shape of screen and has four things that
// answer, every surprise is there, and every animal's face is known.
{
  const [{ STICKER_SETS: BOOK, STARTERS, sticker }, { PAGES: LEAVES }, { FACES, deal, fits, kindOf }, { ACTS: PLAYS }, { WORLD_ART, backdrop, THING_ART }, { NEEDS }, { measure: measurePage }] = await Promise.all([
    import('../js/engine/stickers.js'), import('../js/games/stickers/scenes.js'), import('../js/games/stickers/cast.js'), import('../js/games/stickers/acts.js'),
    import('../js/games/stickers/art.js'), import('../js/games/stickers/things.js'), import('../js/games/stickers/layout.js'),
  ]);
  const all = BOOK.flatMap(set => set.items.map(item => item.id));
  if (LEAVES.length < 4 || PLAYS.length < 5) errors.push('Sticker Book needs four pages and five surprises');
  for (const id of LEAVES) {
    if (!fs.existsSync(path.join(root, `js/games/stickers/things/${id}.js`)) || !NEEDS[id]?.every(name => THING_ART[name])) errors.push(`Sticker Book: the things on the ${id} page are missing`);
    if (all.filter(name => fits(id, name)).length < 10) errors.push(`Sticker Book: too few stickers belong on the ${id} page`);
    const dealt = deal(id, new Set(STARTERS), 5);
    if (dealt.length !== 5 || new Set(dealt).size !== 5 || !dealt.every(name => STARTERS.includes(name))) errors.push(`Sticker Book: the first packet for the ${id} page is wrong`);
    for (const [w, h] of [[390, 844], [844, 390], [820, 1180]]) {
      const L = measurePage(w, h, { top: 0, bottom: 0, left: 0, right: 0 }), layers = WORLD_ART[id].pieces(L);
      if (layers.length < 3 || /NaN|undefined/.test(JSON.stringify([backdrop(id, L), layers]))) errors.push(`Sticker Book: the ${id} page is not drawn at ${w} by ${h}`);
    }
  }
  for (const kind of [...PLAYS, 'drift']) if (!fs.existsSync(path.join(root, `js/games/stickers/acts/${kind}.js`))) errors.push(`Sticker Book: ${kind} is not there`);
  for (const id of all) if (kindOf(id) === 'animal' && !FACES[id]) errors.push(`Sticker Book: nobody knows where the face of ${id} is`);
  if (STARTERS.length < 6 || !STARTERS.every(id => sticker(id))) errors.push('Sticker Book: every child needs six stickers to start with');
}

// Coloring: every page ships offline and has parts to fill, every world is drawn at
// every shape of screen, and every surprise is there. Real people stay smooth.
const [coloringPages, coloringPaints, { ACTS: PAPER_ACTS, GENTLE }, { WORLDS: DOODLES, worldArt, TOP }, { measure: measureRoom }] = await Promise.all([
  import('../js/games/coloring/pages.js'), import('../js/games/coloring/paints.js'), import('../js/games/coloring/acts.js'),
  import('../js/games/coloring/art.js'), import('../js/games/coloring/layout.js'),
]);
if (new Set(coloringPages.PAGES.map(p => p.id)).size !== coloringPages.PAGES.length) errors.push('Coloring has two pages with one id');
for (const page of coloringPages.PAGES) {
  if (page.src && (!fs.existsSync(path.join(root, page.src)) || !sw.includes(`'${page.src}'`))) errors.push(`Coloring: ${page.src} is missing or not kept offline`);
  const drawing = page.src ? fs.readFileSync(path.join(root, page.src), 'utf8') : page.svg;
  if (new Set([...drawing.matchAll(/data-region="([^"]+)"/g)].map(m => m[1])).size < 3) errors.push(`Coloring: ${page.id} has fewer than three parts`);
}
{
  const { spare } = await import('../js/games/coloring/store.js');
  const album = names => names.split(' ').map(name => ({ name }));
  if (spare(album('cat dog cat fish dog dog')) !== 1 || spare(album('cat dog fish')) !== 0) errors.push('Coloring: a full album must give up a repeated picture first');
}
for (const id of ['man-portrait', 'family-man', 'family-woman', 'family-baby-camera', 'family-boy']) if (!coloringPages.PAGES.find(p => p.id === id)?.person) errors.push(`Coloring: ${id} is a real person and must be marked so`);
if (GENTLE.includes('ball') || GENTLE.includes('chase') || GENTLE.length < 3) errors.push('Coloring: a drawing of a real person must not be crumpled up or fall over');
if (coloringPaints.PALETTE.length !== 12 || coloringPaints.MAGIC.length < 6) errors.push('Coloring needs its twelve colors and six magic ones');
if (DOODLES.length < 4 || PAPER_ACTS.length < 5) errors.push('Coloring needs four worlds and five surprises');
for (const kind of [...PAPER_ACTS, 'sway']) if (!fs.existsSync(path.join(root, `js/games/coloring/acts/${kind}.js`))) errors.push(`Coloring: ${kind} is not there`);
for (const [w, h] of [[390, 844], [844, 390], [820, 1180]]) {
  const L = measureRoom(w, h, { top: 0, bottom: 0, left: 0, right: 0 });
  if (Math.min(L.cell, L.row) < 48) errors.push(`Coloring: the crayons are too small at ${w} by ${h}`);
  for (const id of DOODLES) for (const colored of [false, true]) if (!TOP[id] || /NaN|undefined/.test(JSON.stringify(worldArt(id, L, colored)))) errors.push(`Coloring: ${id} is not drawn at ${w} by ${h}`);
}

// Trace It: every thing to trace has a line and a recorded name, every park its
// own picture, water and pool animals, and every surprise somebody to happen to.
const [{ TRACE_CATEGORIES }, traceCast, { parkArt, SNACKS }, { measure: measurePark }, { STYLES: PARTY_STYLES }] = await Promise.all([
  import('../js/data/trace-items.js'), import('../js/games/trace/cast.js'), import('../js/games/trace/art.js'),
  import('../js/games/trace/layout.js'), import('../js/engine/audio/songs.js'),
]);
if (Object.keys(TRACE_CATEGORIES).join(',') !== 'alphabet,shapes,numbers,animals') errors.push('Trace It must keep its four sets, whose names children have saved');
for (const [set, { items }] of Object.entries(TRACE_CATEGORIES)) for (const item of items) {
  if (!item.paths?.length || !['glyph', 'shape', 'animal'].includes(item.kind)) errors.push(`Trace It: ${set} ${item.id} has nothing to trace`);
  for (const file of [item.voice, item.art, item.sound]) {
    if (file && !fs.existsSync(path.join(root, file))) errors.push(`Trace It misses ${file}`);
    if (file && !file.includes('/numbers/') && !sw.includes(`'${file}'`)) errors.push(`Service worker does not precache ${file}`);
  }
  if (!item.voice) errors.push(`Trace It: ${set} ${item.id} has no recorded name`);
}
for (const [w, h] of [[390, 844], [844, 390], [820, 1180]]) {
  const L = measurePark(w, h, { top: 0, bottom: 0, left: 0, right: 0 });
  for (const park of traceCast.PARKS) if (/NaN|undefined/.test(parkArt(park, L).body)) errors.push(`Trace It: ${park.id} is not drawn at ${w} by ${h}`);
}
for (const park of traceCast.PARKS) {
  if (!SNACKS[park.snack]) errors.push(`Trace It: nothing to collect in ${park.id}`);
  if (!PARTY_STYLES[park.style]) errors.push(`Trace It: no music for ${park.id}`);
}
if (traceCast.PARKS.length < 4 || traceCast.ACTS.length < 5) errors.push('Trace It needs four parks and five surprises');
for (const kind of traceCast.ACTS) if (!fs.existsSync(path.join(root, `js/games/trace/acts/${kind}.js`))) errors.push(`Trace It: ${kind} is not there`);
for (const level of [1, 2, 3]) if (!traceCast.LEVELS[level]) errors.push(`Trace It has no level ${level}`);
if (traceCast.company(11).length < 11) errors.push('Trace It needs eleven animals that slide');
for (const who of [...traceCast.RIDERS, ...traceCast.HEAVY, ...traceCast.DIVERS, traceCast.WHALE]) for (const file of [who.art, who.sound].filter(Boolean)) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Trace It misses ${file}`);
  if (!sw.includes(`'${file}'`)) errors.push(`Service worker does not precache ${file}`);
}

const firstWordCategoryNames = Object.keys(FIRST_WORD_CATEGORIES);
if (firstWordCategoryNames.join(',') !== 'animals,shark-family,objects') {
  errors.push('My First Words categories must be Animals, Shark Family, and Objects');
}
const animalWordIds = FIRST_WORD_CATEGORIES.animals.map(item => item.id);
const sharkFamilyIds = FIRST_WORD_CATEGORIES['shark-family'].map(item => item.id);
const objectWordIds = FIRST_WORD_CATEGORIES.objects.map(item => item.id);
if (!animalWordIds.includes('shark')) errors.push('Generic shark is missing from the Animals deck');
if (sharkFamilyIds.includes('shark') || sharkFamilyIds.length !== 5) {
  errors.push('Shark Family must contain only the five colored family sharks');
}
const allFirstWordIds = [...animalWordIds, ...sharkFamilyIds, ...objectWordIds];
if (allFirstWordIds.length !== 73 || new Set(allFirstWordIds).size !== allFirstWordIds.length) {
  errors.push('My First Words categories must partition all 73 cards exactly once');
}
// At the fair every word comes to life: it needs an act, a cut-out picture and
// its clips, all of them offline.
const fair = await import('../js/games/words/cast.js');
const actSource = fs.readFileSync(path.join(root, 'js/games/words/acts.js'), 'utf8');
const actNames = new Set([...actSource.matchAll(/^ {4}([a-z]+): \{ end:/gm)].map(match => match[1]));
for (const word of fair.CAST) {
  if (![1, 2, 3].includes(word.hard)) errors.push(`Word ${word.id} has no level`);
  for (const act of word.acts) if (!actNames.has(act)) errors.push(`Word ${word.id} has no act called ${act}`);
  for (const file of [word.art, word.voice, word.sound].filter(Boolean)) {
    if (!fs.existsSync(path.join(root, file))) errors.push(`Word ${word.id} misses ${file}`);
    if (!sw.includes(`'${file}'`)) errors.push(`Service worker does not precache ${file}`);
  }
}
for (const act of actNames) if (!fair.CAST.some(word => word.acts.includes(act))) errors.push(`No word uses the act ${act}`);
for (const [level, { choices }] of Object.entries(fair.PLAN)) {
  if (fair.wordsFor(Number(level)).length < choices.length * 3) errors.push(`My First Words level ${level} needs more words`);
}

// In town every trouble needs its job, its vehicle and its sound.
const [town, { JOBS }, { FLEET }, townSounds] = await Promise.all([
  import('../js/games/vehicles/cast.js'), import('../js/games/vehicles/jobs/index.js'),
  import('../js/games/vehicles/fleet.js'), import('../js/engine/audio/effects.js'),
]);
if (Object.keys(JOBS).sort().join() !== Object.keys(town.HELPERS).sort().join()) errors.push('Things That Go: every job needs a helper, and every helper a job');
for (const id of [...Object.values(town.HELPERS), ...Object.values(town.ALIKE).flat(), ...town.CLEAR]) if (!FLEET[id]) errors.push(`Things That Go has no vehicle called ${id}`);
for (const [id, vehicle] of Object.entries(FLEET)) if (typeof townSounds[vehicle.sound] !== 'function') errors.push(`Things That Go: ${id} has no sound called ${vehicle.sound}`);
for (const [id, job] of Object.entries(JOBS)) if (typeof job.create !== 'function' || !(job.friends || job.cast)) errors.push(`Things That Go: the job ${id} is incomplete`);
for (const who of [...Object.values(town.EVERYBODY), ...town.SEA, ...town.DINOS]) {
  for (const file of [who.art, who.sound].filter(Boolean)) {
    if (!fs.existsSync(path.join(root, file))) errors.push(`Things That Go: ${who.id} misses ${file}`);
    if (!sw.includes(`'${file}'`)) errors.push(`Service worker does not precache ${file}`);
  }
}

// In the studio every two paints must make something, and everybody who can be
// painted needs a picture and, if they have one, their sound.
const studio = await import('../js/games/paintpots/cast.js');
const { paints: allPaints } = studio.LEVELS[3];
for (const a of allPaints) for (const b of allPaints) if (!studio.COLORS[studio.mixOf(a, b)]) errors.push(`Paint Pots: ${a} and ${b} make nothing`);
for (const [level, { paints, asks }] of Object.entries(studio.LEVELS)) {
  for (const ask of asks || []) if (!studio.partsOf(ask).every(part => paints.includes(part)) || studio.mixOf(...studio.partsOf(ask)) !== ask) errors.push(`Paint Pots level ${level} cannot make ${ask}`);
}
if (new Set(studio.MODELS.map(model => model.id)).size !== studio.MODELS.length || studio.MODELS.length < 12) errors.push('Paint Pots needs many different animals');
for (const file of [
  ...studio.MODELS.flatMap(model => [model.art, model.sound]),
  ...Object.values(studio.COLORS).map(({ word }) => word && `assets/audio/animals/${word}.mp3`),
].filter(Boolean)) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Paint Pots misses ${file}`);
  if (!sw.includes(`'${file}'`)) errors.push(`Service worker does not precache ${file}`);
}

// Silly Faces: a saved face must always find its head and its parts again, and
// everybody in the front row needs a picture and, if they have one, their sound.
const [{ FANS, LEVELS: SHOW_LEVELS, SHOWS, needs }, { HEADS }, { PARTS, KINDS, partsOf: partsOfKind }] = await Promise.all([
  import('../js/games/faces/cast.js'), import('../js/games/faces/heads.js'), import('../js/games/faces/parts.js'),
]);
const OLD_FACE_IDS = ['kid', 'monster', 'potato', 'robot',
  'eyes-round', 'eyes-googly', 'eyes-sleepy', 'eyes-cyclops', 'eyes-stars', 'nose-button', 'nose-clown', 'nose-carrot', 'nose-pig',
  'mouth-smile', 'mouth-open', 'mouth-grin', 'mouth-tongue', 'hat-top', 'hat-party', 'hat-crown', 'hat-cap', 'hair-curly',
  'extra-glasses', 'extra-moustache', 'extra-blush', 'extra-bunny', 'extra-bow'];
const faceIds = [...HEADS, ...PARTS].map(o => o.id);
for (const id of OLD_FACE_IDS) if (!faceIds.includes(id)) errors.push(`Silly Faces no longer knows ${id}, which children have saved`);
if (new Set(faceIds).size !== faceIds.length) errors.push('Silly Faces has two things with one name');
for (const kind of KINDS) if (partsOfKind(kind).length < 6) errors.push(`Silly Faces needs more to choose from: ${kind}`);
for (const [level, { choices }] of Object.entries(SHOW_LEVELS)) if (choices > 4 || needs(Number(level)).some(kind => !KINDS.includes(kind))) errors.push(`Silly Faces level ${level} asks for too much`);
if (SHOWS.length < 4) errors.push('Silly Faces needs four theatres');
for (const file of FANS.flatMap(fan => [fan.art, fan.sound]).filter(Boolean)) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Silly Faces misses ${file}`);
  if (!sw.includes(`'${file}'`)) errors.push(`Service worker does not precache ${file}`);
}

// Music: every song must fill its bars, every instrument needs its picture, its
// sound in the band and a turn, and everybody who comes to a festival a picture.
const [{ PLAYERS, SINGERS, TOYS, TURN, TURNS, LEVELS: BAND_LEVELS, SHOWS: FESTIVALS, toys: choose }, { TUNES, STYLES, arrange }, { HOLD, INSTRUMENT_ART }] = await Promise.all([
  import('../js/games/music/cast.js'), import('../js/engine/audio/songs.js'), import('../js/games/music/instruments.js'),
]);
const bandSource = fs.readFileSync(path.join(root, 'js/engine/audio/band.js'), 'utf8');
for (const toy of TOYS) {
  if (!TURNS.includes(TURN[toy])) errors.push(`Music: ${toy} has no turn`);
  if (!HOLD[toy]) errors.push(`Music: nobody knows how to hold ${toy}`);
  if (HOLD[toy] && !INSTRUMENT_ART[HOLD[toy].icon]) errors.push(`Music: ${toy} has no picture`);
}
for (const tune of TUNES) for (const style of Object.keys(STYLES)) {
  const song = arrange(tune, style, 0);
  if (song.steps !== tune.bars * 16) errors.push(`Music: ${tune.id} does not fill its bars`);
  if (tune.notes.length < tune.choir) errors.push(`Music: ${tune.id} is too short for the choir`);
  for (const [name, steps] of Object.entries(song.parts)) for (const note of steps.flat()) if (note && note.s && !new RegExp(`\\b${note.s}: `).test(bandSource)) errors.push(`Music: the band has no ${note.s} for ${name}`);
}
for (const { style } of FESTIVALS) if (!STYLES[style]) errors.push(`Music: no way to play ${style}`);
for (const [level, { band, choices }] of Object.entries(BAND_LEVELS)) if (band > 5 || choices > 4 || new Set(choose(choices, [], TOYS[0])).size !== choices) errors.push(`Music level ${level} asks for too much`);
if (SINGERS.length < 6) errors.push('Music needs six animals that can sing');
for (const file of PLAYERS.flatMap(p => [p.art, p.sound]).filter(Boolean)) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Music misses ${file}`);
  if (!sw.includes(`'${file}'`)) errors.push(`Service worker does not precache ${file}`);
}

const [{ BUILDS, VISITORS }, { ANIMALS: puzzleAnimals }, { TOKENS, WORDS: SHAPE_WORDS, busBuild }, effects] = await Promise.all([
  import('../js/data/builds.js'),
  import('../js/data/animals.js'),
  import('../js/games/puzzle/cast.js'),
  import('../js/engine/audio/effects.js'),
]);
const toySource = fs.readFileSync(path.join(root, 'js/games/puzzle/toy.js'), 'utf8');
const toyKinds = new Set(['prop', 'rocket', ...[...toySource.matchAll(/case '([a-z]+)':/g)].map(match => match[1])]);
const SCENES = ['road', 'rails', 'grass', 'snow', 'sea', 'under', 'sky', 'space'];
const soundAnimal = id => puzzleAnimals.find(a => a.id === id && a.sound);
if (new Set(BUILDS.map(build => build.id)).size !== BUILDS.length) errors.push('Shape Builder build ids must be unique');
if (BUILDS.filter(build => build.level === 1).length < 5) errors.push('Shape Builder needs at least five level-1 builds');
for (const build of [...BUILDS, busBuild(1), busBuild(2), busBuild(3)]) {
  const loose = build.parts.filter(part => !part.fixed);
  if (loose.length < (build.animals ? 2 : 3) || loose.length > 6) errors.push(`Shape build ${build.id} must have 3–6 pieces`);
  if (![1, 2, 3].includes(build.level)) errors.push(`Shape build ${build.id} has an invalid level`);
  if (!toyKinds.has(build.go.kind)) errors.push(`Shape build ${build.id} uses unhandled go kind ${build.go.kind}`);
  if (!SCENES.includes(build.scene)) errors.push(`Shape build ${build.id} has no world called ${build.scene}`);
  if (!(build.seat && build.seat.every(Number.isFinite))) errors.push(`Shape build ${build.id} needs a seat for its friends`);
  if (build.scene !== 'under' && build.ground == null) errors.push(`Shape build ${build.id} needs to stand on something`);
  if (build.go.kind === 'balloons' && (!build.peek || !build.strings || !build.parts.some(part => part.door))) {
    errors.push(`Shape build ${build.id} needs a door, a peek anchor and strings`);
  }
  if (build.go.kind === 'rocket' && !build.flame) errors.push(`Shape build ${build.id} needs a flame anchor`);
  if (build.scene === 'rails' && !build.puff) errors.push(`Shape build ${build.id} needs a smoke anchor`);
  const { sound = '' } = build.go;
  if (sound.startsWith('animal:') ? !soundAnimal(sound.slice(7)) : typeof effects[sound] !== 'function') errors.push(`Shape build ${build.id} has no sound called ${sound}`);
  for (const part of build.parts) {
    if (!part.d || !(part.w > 0) || !(part.h > 0) || !Number.isFinite(part.x) || !Number.isFinite(part.y) || !/^#[0-9a-f]{6}$/i.test(part.color)) {
      errors.push(`Shape build ${build.id} has an incomplete piece`);
    }
    if (!part.animal && !SHAPE_WORDS[part.shape]) errors.push(`Shape build ${build.id} has a ${part.shape} without a recorded word`);
  }
}
for (const id of VISITORS) {
  if (!soundAnimal(id)) errors.push(`Shape Builder visitor ${id} needs an animal recording`);
}
if (TOKENS.length !== 6) errors.push('Puzzle Fit collects six different shapes');
const picnic = await import('../js/games/memory/cast.js');
for (const animal of picnic.CAST) {
  if (!animal.face || !animal.mouth) errors.push(`Matching needs to know where the face and mouth of ${animal.id} are`);
}
for (const [level, { pairs }] of Object.entries(picnic.PLAN)) {
  // Below level 3 no two pairs may look alike, so the cast must have enough strangers.
  const strangers = picnic.CAST.reduce((list, one) => list.some(other => picnic.alike(one, other)) ? list : [...list, one], []);
  if (Math.max(...pairs) > (level > 2 ? picnic.CAST : strangers).length) errors.push(`Matching level ${level} asks for more pairs than there are animals`);
  if (Math.max(...pairs) * 2 > picnic.LIDS.length) errors.push(`Matching level ${level} needs more lid colors`);
}
for (const word of Object.values(SHAPE_WORDS)) {
  const clip = `assets/audio/animals/${word}.mp3`;
  if (!fs.existsSync(path.join(root, clip))) errors.push(`Recorded shape word missing: ${clip}`);
  if (!sw.includes(`'${clip}'`)) errors.push(`Service worker does not precache ${clip}`);
}

// Play House children's voices: every clip the game asks for exists and
// works offline.
const { VOICE_FILES } = await import('../js/games/playhouse/voices.js');
for (const file of VOICE_FILES) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Play House voice clip missing: ${file}`);
  if (!sw.includes(`'${file}'`)) errors.push(`Service worker does not precache ${file}`);
}

// Every storybook cutout must ship offline. Coloring deliberately retains
// its original sketches; other games continue using the new animal library.
const { ANIMAL_ART_IDS } = await import('../js/data/animal-art.js');
for (const deck of ['animals', 'shark-family']) {
  for (const card of FIRST_WORD_CATEGORIES[deck]) {
    if (!card.photo.startsWith('assets/animal-art/')) errors.push(`Animal card ${card.id} bypasses the new illustration library`);
  }
}
for (const id of ANIMAL_ART_IDS) {
  const asset = 'assets/animal-art/' + id + '.webp';
  if (!fs.existsSync(path.join(root, asset))) errors.push('Missing new animal art: ' + id);
  if (!sw.includes("'" + asset + "'")) errors.push('New animal art is not offline: ' + id);
}
if (coloringSource.includes('assets/animal-art/coloring/') || sw.includes('assets/animal-art/coloring/')) {
  errors.push('Coloring must use the restored original sketches');
}
const legacyAnimalPath = /assets\/animals-photos\/|assets\/art\/(?:dog|cat|cow|duck|sheep|horse|rooster|pig|lion|elephant|frog|owl|bear|bee|bunny|butterfly|dinosaur|fish|giraffe|monkey|shark|turtle|zebra|food-fish)\.svg/;
for (const file of files.filter(f => f.endsWith('.js'))) {
  if (legacyAnimalPath.test(fs.readFileSync(file, 'utf8'))) errors.push('Legacy animal art remains in ' + path.relative(root, file));
}
if (legacyAnimalPath.test(sw)) errors.push('Legacy animal artwork remains in the offline cache');

// Exercise an outdoor flock: its first flying bird used to throw while the
// sky was drawing, leaving the house and garden invisible on every frame.
const { createGarden } = await import('../js/games/playhouse/garden.js');
const gardenEvents = new Map();
const gardenWorld = {
  t: 6, dayT: 0, cam: { x: 1800, viewW: 1600 },
  sky: { weather: 'clear' }, img: {}, audio: {}, fx: {}, dropTargets: [], entities: [],
  add(e) { this.entities.push(e); return e; },
  on(name, fn) { gardenEvents.set(name, fn); },
};
createGarden(gardenWorld);
gardenEvents.get('rainbow')();
const gardenBirds = gardenWorld.entities.filter(e => e.state === 'fly');
if (gardenBirds.length !== 3) errors.push('Play House garden flock did not spawn');
for (const reduce of [false, true]) {
  // quietMotion reads the device preference; these globals exist only here.
  globalThis.window = { matchMedia: () => ({ matches: reduce }) };
  const birdCanvas = { save() {}, restore() {}, translate() {}, scale() {}, rotate() {} };
  try {
    for (const bird of gardenBirds) bird.draw(birdCanvas);
  } catch (err) {
    errors.push(`Play House outdoor birds fail to draw (reduced motion ${reduce}): ${err.message}`);
  } finally {
    delete globalThis.window;
  }
}

// Merged games: the old modules are gone, and menus follow the rules.
const { MERGED, mergeMenu } = await import('../js/engine/migrate.js');
const registrySource = fs.readFileSync(path.join(root, 'js/games/index.js'), 'utf8');
for (const [id, parts] of Object.entries(MERGED)) {
  if (!registrySource.includes(`'./${id}.js'`)) errors.push(`Merged game ${id} is not registered`);
  for (const old of Object.keys(parts)) if (old !== id && registrySource.includes(`'./${old}.js'`)) errors.push(`${old} was merged into ${id} but is still registered`);
}
const menuCases = [
  [{ hidden: ['a', 'b'], home: null, more: null }, { hidden: ['a', 'b', 'n'], home: null, more: null }],
  [{ hidden: ['a'], home: ['x', 'a', 'y'], more: ['b'] }, { hidden: ['a'], home: ['x', 'a', 'y'], more: ['n', 'b'] }],
  [{ hidden: null, home: ['x', 'b', 'a'], more: [] }, { hidden: null, home: ['x', 'n', 'b', 'a'], more: [] }],
  [{ hidden: ['a', 'b'], home: ['x'], more: ['b', 'a'] }, { hidden: ['a', 'b', 'n'], home: ['x'], more: ['n', 'b', 'a'] }],
];
for (const [before, after] of menuCases) {
  if (JSON.stringify(mergeMenu(before, 'n', ['a', 'b'])) !== JSON.stringify(after)) errors.push(`Merged games are placed wrongly for ${JSON.stringify(before)}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Tiny Taps check passed: ${files.filter(f => f.endsWith('.js')).length} modules and all offline assets verified.`);
