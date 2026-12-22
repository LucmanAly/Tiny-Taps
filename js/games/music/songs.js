// What the band plays: old songs that belong to everybody, written down once,
// and four ways to play them. arrange() works out what each instrument does, so
// that any few of them together already sound like music.

import { cycler } from '../../engine/rand.js';

const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const CHORD = { C: [0, 4, 7], D: [2, 5, 9], F: [5, 9, 12], G: [7, 11, 14], A: [9, 12, 16] };

// Notes: a letter, ' for higher or , for lower, and how many counts it lasts;
// - is a rest. `chords` has two for every bar. `count` is how many of the four
// beats of a bar one count takes. `choir` is how many notes the last choir sings.
const BOOK = [
  { id: 'twinkle', count: 1, choir: 14, tune: 'C C G G A A G2 F F E E D D C2 G G F F E E D2 G G F F E E D2 C C G G A A G2 F F E E D D C2', chords: 'CC FC FC GC CF CG CF CG CC FC FC GC' },
  { id: 'macdonald', count: 1, choir: 12, tune: "C' C' C' G A A G2 E' E' D' D' C'3 G C' C' C' G A A G2 E' E' D' D' C'3 G.5 G.5 C' C' C' G.5 G.5 C' C' C'2 C'.5 C'.5 C' C'.5 C'.5 C' C'.5 C'.5 C'.5 C'.5 C' C' C' C' C' G A A G2 E' E' D' D' C'4", chords: 'CC FC CG CC CC FC CG CC CC CC CC CC CC FC CG CC' },
  { id: 'jingle', count: 0.5, choir: 11, tune: "E E E2 E E E2 E G C1.5 D.5 E4 F F F1.5 F.5 F E E E.5 E.5 E D D E D2 G2 E E E2 E E E2 E G C1.5 D.5 E4 F F F1.5 F.5 F E E E.5 E.5 G G F D C4", chords: 'CC CC FC GG CC CC FC GC' },
  { id: 'saints', count: 0.5, choir: 13, tune: '- C E F G4 - C E F G4 - C E F G2 E2 C2 E2 D4 - E E D C3 C E2 G2 G F3 - - E F G2 E2 C2 D2 C4 -4', chords: 'CC CC CC CG CC CF FC GC' },
  { id: 'jacques', count: 1, choir: 14, tune: "C D E C C D E C E F G2 E F G2 G.5 A.5 G.5 F.5 E C G.5 A.5 G.5 F.5 E C C G, C2 C G, C2", chords: 'CC CC CG CG CC CC CC CC' },
  { id: 'joy', count: 1, choir: 15, tune: 'E E F G G F E D C C D E E1.5 D.5 D2 E E F G G F E D C C D E D1.5 C.5 C2', chords: 'CG CC CG CG CG CC CG GC' },
];
export const TUNES = BOOK.map(b => {
  const notes = [];
  let beat = 0;
  for (const word of b.tune.split(' ')) {
    const [, letter, mark, count] = word.match(/^([A-G-])([',]?)([\d.]*)$/), len = Number(count || 1) * b.count;
    if (letter !== '-') notes.push({ step: Math.round(beat * 4), len: len * 4, tone: LETTER[letter] + (mark === "'" ? 12 : mark === ',' ? -12 : 0) });
    beat += len;
  }
  const chords = b.chords.split(' ').flatMap(pair => pair.split('')).map(c => CHORD[c]);
  return { id: b.id, notes, chords, bars: chords.length / 2, choir: b.choir };
});
export const TUNE = new Map(TUNES.map(t => [t.id, t]));
export const nextTune = cycler(TUNES);

// Sixteen steps of a bar for each hand of the band. x is loud, o softer; for the
// tuba r is the chord's root, 5 its fifth and 8 the root above.
export const STYLES = {
  rock: { bpm: 126, kick: 'x.....x.x.x.....', snare: '....x.......x..o', hat: 'x.o.x.o.x.o.x.o.', tuba: 'r.r...r.r.r.5.8.', guitar: 'x..x..x.x..x..x.', chop: '....x.......x...', piano: '..x...x...x...x.', cymbals: '....x.......x...', shaker: 'x.ooX.oox.ooX.oo' },
  calypso: { bpm: 114, swing: 0.12, kick: 'x...x...x...x...', snare: '...x..x....x..o.', hat: '..x...x...x...x.', tuba: 'r.....5.r..5..8.', guitar: '..x..x....x..x..', chop: '..x...x...x...x.', piano: 'x..x..x.x..x..x.', cymbals: '......x.......x.', shaker: 'X.oox.oxX.oox.ox' },
  hoedown: { bpm: 132, kick: 'x...x...x...x...', snare: '..x...x...x...xx', hat: 'x.xxx.xxx.xxx.xx', tuba: 'r...5...r...5...', guitar: '..x.x.x...x.x.x.', chop: '..x...x...x...x.', piano: 'x.x.x.x.x.x.x.x.', cymbals: '..x...x...x...x.', shaker: 'xoXoxoXoxoXoxoXo' },
  parade: { bpm: 116, kick: 'x...x...x...x...', snare: 'x.xxx.x.x.xxxxxx', hat: '..x...x...x...x.', tuba: 'r...5...r...5.8.', guitar: 'x...x..xx...x...', chop: 'x.......x.......', piano: '..x...x...x.x.x.', cymbals: 'x.......x.......', shaker: 'X.x.X.x.X.x.X.x.' },
};

// Who else can play the tune, and how much higher or lower.
export const LEADS = { piano: 12, guitar: 0, accordion: 12, tuba: -12 };

// Moves a tone into the octave that starts at `low`.
const into = (tone, low) => low + (((tone - low) % 12) + 12) % 12;

// Everything a song needs to be played (band.js): the notes of each instrument
// at each step. `key` moves the whole song up or down.
export function arrange(tune, styleId, key = 0) {
  const style = STYLES[styleId], steps = tune.bars * 16, parts = {};
  const add = (name, step, note) => { ((parts[name] ||= [])[step] ||= []).push(note); };
  const chordAt = step => tune.chords[Math.floor(step / 8) % tune.chords.length].map(t => t + key);
  for (let step = 0; step < steps; step++) {
    const k = step % 16, chord = chordAt(step), hit = name => { const c = style[name][k]; return c === '.' ? 0 : c === 'o' ? 0.55 : c === 'X' ? 1.2 : 1; };
    if (hit('kick')) add('drums', step, { s: 'kick' });
    if (hit('snare')) add('drums', step, { s: 'snare', vol: hit('snare') });
    if (hit('hat')) add('drums', step, { s: 'hat', vol: hit('hat'), quiet: true });
    // The last bar of four rolls over into the next.
    if (Math.floor(step / 16) % 4 === 3 && k >= 12) add('drums', step, { s: 'tom', midi: 57 - (k - 12) * 3, vol: 0.8 });
    // The crowd stamps and claps along.
    if (k % 8 === 4) add('claps', step, { s: 'clap' }); else if (k % 8 === 0) add('claps', step, { s: 'kick', vol: 0.5 });
    if (hit('shaker')) add('maracas', step, { s: 'shaker', vol: hit('shaker') });
    if (step % 64 === 0) add('cymbals', step, { s: 'crash' }); else if (hit('cymbals')) add('cymbals', step, { s: 'crash', len: 0.6, vol: 0.55 });
    const low = style.tuba[k];
    if (low !== '.') add('tuba', step, { s: 'tuba', midi: low === '5' ? into(chord[2], 34) : into(chord[0], 34) + (low === '8' ? 12 : 0), len: 1.7 });
    if (hit('guitar')) { const root = into(chord[0], 45); for (const [i, up] of [0, 7, 12].entries()) add('guitar', step, { s: 'guitar', midi: root + up, vol: 0.8 - i * 0.12, len: 2.4, quiet: i > 0 }); }
    if (hit('chop')) for (const [i, t] of chord.entries()) add('accordion', step, { s: 'accordion', midi: into(t, 58), len: styleId === 'parade' ? 6 : 2.2, quiet: i > 0 });
    if (hit('piano')) { if (styleId === 'hoedown' || styleId === 'calypso') add('piano', step, { s: 'piano', midi: into(chord[[0, 1, 2, 1][(step >> 1) % 4]], 60) + ((step >> 1) % 4 === 3 ? 12 : 0) }); else for (const [i, t] of chord.entries()) add('piano', step, { s: 'piano', midi: into(t, 60), vol: 0.75, quiet: i > 0 }); }
  }
  for (const n of tune.notes) {
    const midi = 60 + key + n.tone;
    // Anybody else can lead too, and if nobody can, the crowd sings.
    for (const [toy, up] of Object.entries(LEADS)) add(`tune:${toy}`, n.step, { s: toy, midi: midi + up, len: n.len * 0.9, tune: true });
    add('tune:crowd', n.step, { voice: true, midi, len: n.len, tune: true });
    add('trumpet', n.step, { s: 'trumpet', midi: midi + 12, len: n.len * 0.86, tune: true });
    add('mic', n.step, { voice: true, midi: midi, len: n.len, tune: true });
    // The bells ring every note, and long ones again.
    for (let s = 0; s < Math.max(1, Math.floor(n.len / 4)) * 4; s += 4) add('xylo', n.step + s, { s: 'xylo', midi: midi + 24, vol: s ? 0.6 : 1, tune: true });
    if (n.len >= 4) add('xylo', n.step + 2, { s: 'xylo', midi: into(chordAt(n.step)[2], 84), vol: 0.45, quiet: true });
  }
  return { steps, speed: style.bpm / 60 * 4, swing: style.swing || 0, parts, chordAt, key };
}

// Notes that always fit: those of the chord that is playing, higher and higher.
export function ladder(song, step, i) {
  const chord = song.chordAt(((Math.floor(step) % song.steps) + song.steps) % song.steps), n = chord.length, k = ((i % 9) + 9) % 9, sorted = chord.map(t => into(t, 67)).sort((a, b) => a - b);
  return sorted[k % n] + 12 * Math.floor(k / n);
}
