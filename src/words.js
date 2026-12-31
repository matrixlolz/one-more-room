// Words: how a thing's name, its plural and a sentence with blanks are matched.

const ODD_PLURALS = {
  mouse: 'mice', person: 'people', child: 'children', foot: 'feet', goose: 'geese',
  knife: 'knives', leaf: 'leaves', shelf: 'shelves', wolf: 'wolves', loaf: 'loaves',
  sheep: 'sheep', fish: 'fish', ice: 'ice', water: 'water', fire: 'fire', glass: 'glass',
  lava: 'lava', mud: 'mud', grass: 'grass', snow: 'snow', honey: 'honey', smoke: 'smoke',
};

/** "candle box" -> "candle boxes". Only the last word changes. */
export function pluralOf(name) {
  const words = name.split(' ');
  const last = words.pop();
  let many;
  if (ODD_PLURALS[last]) many = ODD_PLURALS[last];
  else if (/(s|x|z|ch|sh)$/.test(last)) many = last + 'es';
  else if (/[^aeiou]y$/.test(last)) many = last.slice(0, -1) + 'ies';
  else many = last + 's';
  return [...words, many].join(' ');
}

export const DIRECTIONS = { up: 'U', down: 'D', left: 'L', right: 'R' };
export const ARROWS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
export const OPPOSITE = { U: 'D', D: 'U', L: 'R', R: 'L' };

const LITTLE_WORDS = '(?:(?:a|an|the|every|each|any|all|some)\\s+)?';
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Turns a sentence with blanks, such as "{thing} can be pushed", into a pattern
 * that fits this room's own things.
 *
 * Blanks: {thing} and {other} are things, {number} is a number, {direction} is
 * up, down, left or right. {event}, {condition} and {action} are smaller
 * sentences, which are read on their own afterwards.
 */
export function patternFor(say, things) {
  const names = [];
  for (const thing of things.values()) names.push(thing.name, thing.plural);
  names.sort((a, b) => b.length - a.length);
  const thingWords = names.map((name) => escape(name).replace(/ /g, '\\s+')).join('|') || '(?!)';
  const source = say
    .replace(/ /g, '\\s+')
    .replace(/\{(\w+)\}/g, (_, blank) => {
      if (blank === 'thing' || blank === 'other') return `${LITTLE_WORDS}(?<${blank}>${thingWords})`;
      if (blank === 'number') return '(?<number>\\d{1,3})';
      if (blank === 'direction') return '(?<direction>up|down|left|right)';
      return `(?<${blank}>.+?)`;
    });
  return new RegExp(`^${source}$`, 'i');
}

/** Reads the blanks of one match: names become kinds, numbers become numbers. */
export function blanksOf(match, things) {
  const blanks = {};
  for (const [blank, text] of Object.entries(match.groups ?? {})) {
    if (text === undefined) continue;
    if (blank === 'thing' || blank === 'other') blanks[blank] = kindCalled(text, things);
    else if (blank === 'number') blanks[blank] = Number(text);
    else if (blank === 'direction') blanks[blank] = DIRECTIONS[text.toLowerCase()];
    else blanks[blank] = text.toLowerCase();
  }
  return blanks;
}

/** The kind that a word stands for, whether it is written as one or many. */
export function kindCalled(text, things) {
  const word = text.toLowerCase().replace(/\s+/g, ' ');
  for (const thing of things.values()) {
    if (thing.name === word || thing.plural === word) return thing.name;
  }
  return null;
}

/** A sentence as people read it: "(is|are)" shows its first choice. */
export function readable(say) {
  return say
    .replace(/\(\?:/g, '(')
    .replace(/\(([^()|]+)\|[^()]*\)\??/g, '$1')
    .replace(/\{thing\}/g, '[thing]')
    .replace(/\{other\}/g, '[other thing]')
    .replace(/\{(\w+)\}/g, '[$1]');
}

/** How many letters have to change to turn one word into another. */
export function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}
