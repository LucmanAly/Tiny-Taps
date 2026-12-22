// Every number the app can say: the two decks of the number book, how a number
// is written and spelled, and where its recording is. Plain data, also read by
// scripts/generate-number-audio.mjs, which makes the recordings.

export const COUNTING_NUMBERS = Array.from({ length: 101 }, (_, index) => index);

export const BIG_NUMBER_SEQUENCE = [
  0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
  1_000, 10_000, 100_000, 1_000_000, 10_000_000, 100_000_000,
  1_000_000_000, 10_000_000_000, 100_000_000_000, 1_000_000_000_000,
];

const SMALL_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight',
  'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
  'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS_WORDS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty',
  'seventy', 'eighty', 'ninety'];
const SCALES = [
  [1_000_000_000_000, 'trillion'],
  [1_000_000_000, 'billion'],
  [1_000_000, 'million'],
  [1_000, 'thousand'],
];

function underThousand(value) {
  const words = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds) words.push(SMALL_WORDS[hundreds], 'hundred');
  if (rest < 20) {
    if (rest) words.push(SMALL_WORDS[rest]);
  } else {
    const tens = TENS_WORDS[Math.floor(rest / 10)];
    const ones = rest % 10;
    words.push(ones ? `${tens}-${SMALL_WORDS[ones]}` : tens);
  }
  return words.join(' ');
}

export function numberWords(value) {
  if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000_000_000) {
    throw new RangeError('Numbers supports whole numbers from zero to one trillion');
  }
  if (value < 20) return SMALL_WORDS[value];

  let remaining = value;
  const words = [];
  for (const [size, name] of SCALES) {
    if (remaining < size) continue;
    const amount = Math.floor(remaining / size);
    words.push(underThousand(amount), name);
    remaining %= size;
  }
  if (remaining) words.push(underThousand(remaining));
  return words.join(' ');
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(value);
}

export function numberSize(value) {
  const length = formatNumber(value).length;
  if (length >= 14) return 'smallest';
  if (length >= 11) return 'tiny';
  if (length >= 8) return 'smaller';
  if (length >= 6) return 'small';
  if (length >= 5) return 'compact';
  return 'large';
}

export function numberVoicePath(value) {
  return `assets/audio/numbers/${value}.mp3`;
}
