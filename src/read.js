// Read: turns the text of a room into a room that can be played.
//
// Nothing in a room file is ever run as code. A rule either fits one of the
// sentences in the sentences/ folder, or it is reported as a mistake.

import { blanksOf, distance, kindCalled, patternFor, pluralOf } from './words.js';

export const LIMITS = { wide: 20, high: 14, things: 16, rules: 12, title: 32, story: 220, hint: 160, solution: 400, line: 420, file: 8000 };
export const PAINTS = ['plum', 'teal', 'brick', 'moss', 'navy', 'mustard', 'rose', 'slate', 'mint', 'rust'];

const BUILT_IN = { '#': ['wall'], '.': [], '>': ['exit'], '@': ['you'] };
const LINES = ['title', 'by', 'paint', 'story', 'hint', 'solution'];
const BLOCKS = ['map', 'things', 'rules'];

/**
 * Reads a room. Always gives back { room, mistakes }.
 * room is null when a mistake makes it impossible to play.
 * Each mistake is { line, message }, with line counted from 1 (0: the whole file).
 */
export function readRoom(text, sentences, id = 'room') {
  const mistakes = [];
  const wrong = (line, message) => mistakes.push({ line, message });
  if (text.length > LIMITS.file) {
    wrong(0, `This file is ${text.length} characters long. ${LIMITS.file} is the most.`);
    text = '';
  }
  const parts = split(text, wrong);

  const room = {
    id,
    title: '', by: '', paint: 'plum', story: '', hint: '', solution: '',
    wide: 0, high: 0, void: new Set(), start: [], door: -1,
    things: new Map(), symbols: new Map(), facing: new Map(),
    traits: new Map(), rules: [],
    whens: [], edges: [], timers: [], movers: [], keys: [], banned: new Set(),
    exitShut: false, exitOpensWhen: [], exitOnlyWhile: [],
    stepLimit: 0, sight: 0, rhythm: 1,
  };

  readLines(parts, room, wrong);
  readThings(parts.blocks.things ?? [], room, wrong);
  readMap(parts.blocks.map ?? [], room, wrong);
  if (room.things.size) for (const kind of room.things.keys()) if (!room.traits.has(kind)) room.traits.set(kind, new Set());
  room.traits.set('wall', new Set(['solid']));
  readRules(parts.blocks.rules ?? [], room, sentences, wrong);

  mistakes.sort((a, b) => a.line - b.line);
  const playable = room.door >= 0 && room.start.some((kinds) => kinds.includes('exit')) && !mistakes.length;
  return { room: playable ? room : null, draft: room, mistakes };
}

/** Cuts the file into its single lines (title: ...) and its blocks (map: ...). */
function split(text, wrong) {
  const single = {};
  const blocks = {};
  let block = null;
  text.replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => {
    const line = i + 1;
    if (raw.length > LIMITS.line) { wrong(line, 'This line is too long.'); return; }
    if (/[^\x20-\x7e\u00a1-\u024f\u2018-\u201d\u2026]/.test(raw)) {
      wrong(line, raw.includes('\t') ? 'Please use spaces here, not a tab.' : 'This line has a character that rooms cannot show.');
      raw = raw.replace(/\t/g, ' ');
    }
    const heading = /^([a-z]+):\s*(.*?)\s*$/i.exec(raw);
    const name = heading?.[1].toLowerCase();
    const close = heading && ![...LINES, ...BLOCKS].includes(name) && [...LINES, ...BLOCKS].find((word) => distance(word, name) <= 2);
    if (heading && LINES.includes(name)) {
      if (single[name]) wrong(line, `There are two "${name}:" lines. Keep one.`);
      single[name] = { line, text: heading[2] };
      block = null;
    } else if (heading && BLOCKS.includes(name)) {
      if (blocks[name]) wrong(line, `There are two "${name}:" parts. Keep one.`);
      block = blocks[name] = [];
      if (heading[2]) wrong(line, `Start the ${name} on the line below "${name}:".`);
    } else if (close) {
      wrong(line, `I don't know "${name}:". Did you mean "${close}:"?`);
      block = blocks[name] = [];
    } else if (block) {
      if (raw.trim() || block === blocks.map) block.push({ line, text: raw.replace(/\s+$/, '') });
    } else if (raw.trim()) {
      wrong(line, 'I don\'t know what this line belongs to. Lines start with a word such as "title:" or stand under "map:", "things:" or "rules:".');
    }
  });
  return { single, blocks };
}

function readLines({ single, blocks }, room, wrong) {
  for (const name of ['title', 'by', 'story']) if (!single[name]?.text) wrong(single[name]?.line ?? 0, `The room needs a "${name}:" line.`);
  for (const name of ['map', 'rules']) if (!blocks[name]?.length) wrong(0, `The room needs a "${name}:" part.`);
  for (const name of LINES) if (single[name]) room[name] = single[name].text;
  for (const name of ['title', 'story', 'hint', 'solution']) {
    if (room[name].length > LIMITS[name]) wrong(single[name].line, `The ${name} is ${room[name].length} characters long. ${LIMITS[name]} is the most.`);
  }
  for (const name of ['title', 'story', 'hint']) {
    if (/https?:|www\.|\w\.(com|net|org|io|dev|xyz)\b/i.test(room[name])) wrong(single[name].line, `Please leave links out of the ${name}.`);
  }
  if (room.by && !/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(room.by)) wrong(single.by.line, '"by:" takes one GitHub user name, without the @.');
  if (single.paint && !PAINTS.includes(room.paint)) wrong(single.paint.line, `I don't have that paint. Pick one of: ${PAINTS.join(', ')}.`);
  room.solution = room.solution.toUpperCase().replace(/\s+/g, '');
  if (/[^UDLR]/.test(room.solution)) wrong(single.solution.line, 'The solution is written with U, D, L and R only.');
}

/** "c = chair", "m = moose / moose" (its plural), "C = chair on a plate". */
function readThings(lines, room, wrong) {
  const stacks = [];
  for (const { line, text } of lines) {
    const match = /^\s*(\S)\s*=\s*(.+?)\s*$/.exec(text);
    if (!match) { wrong(line, 'Write a thing as one character, "=" and its name, such as "c = chair".'); continue; }
    const [, symbol, rest] = match;
    if (BUILT_IN[symbol]) { wrong(line, `"${symbol}" already means ${{ '#': 'a wall', '.': 'the floor', '>': 'the exit', '@': 'you' }[symbol]}. Pick another character.`); continue; }
    if (room.symbols.has(symbol) || stacks.some((one) => one.symbol === symbol)) { wrong(line, `"${symbol}" is used twice. Pick another character.`); continue; }
    if (/ on /i.test(rest)) { stacks.push({ line, symbol, rest }); room.symbols.set(symbol, null); continue; }
    const [name, plural = pluralOf(name.toLowerCase())] = rest.split(/\s*\/\s*/);
    const kind = name.toLowerCase();
    if (!/^[a-z]+( [a-z]+){0,2}$/.test(kind) || kind.length > 20 || !/^[a-z ]+$/i.test(plural)) { wrong(line, 'A name is one to three plain words, up to 20 letters.'); continue; }
    if (['wall', 'exit', 'you', 'it', 'floor', 'everything', 'both'].includes(kind)) { wrong(line, `"${kind}" already means something. Pick another name.`); continue; }
    if ([...room.things.values()].some((one) => one.name === kind || one.plural === kind || one.name === plural.toLowerCase())) { wrong(line, `There are two things called "${kind}". Pick another name.`); continue; }
    room.things.set(kind, { name: kind, plural: plural.toLowerCase(), symbol, line });
    room.symbols.set(symbol, [kind]);
  }
  if (room.things.size > LIMITS.things) wrong(0, `This room has ${room.things.size} kinds of things. ${LIMITS.things} is the most.`);
  const known = withWalls(room.things);
  for (const { line, symbol, rest } of stacks) {
    const names = rest.toLowerCase().split(/\s+on\s+/).map((part) => part.replace(/^(a|an|the)\s+/, ''));
    const kinds = names.map((name) => (name === 'you' ? 'you' : kindCalled(name, known)));
    const missing = names[kinds.indexOf(null)];
    if (missing !== undefined) wrong(line, `I don't know the thing "${missing}". Give it its own line first.`);
    else room.symbols.set(symbol, kinds.reverse());
  }
}

/** Rules may also speak of walls and of the exit. */
function withWalls(things) {
  return new Map([...things, ['wall', { name: 'wall', plural: 'walls' }], ['exit', { name: 'exit', plural: 'exits' }]]);
}

function readMap(lines, room, wrong) {
  while (lines.length && !lines[0].text.trim()) lines.shift();
  while (lines.length && !lines.at(-1).text.trim()) lines.pop();
  if (!lines.length) return;
  const indent = Math.min(...lines.filter((one) => one.text.trim()).map((one) => /^ */.exec(one.text)[0].length));
  const rows = lines.map(({ line, text }) => ({ line, text: text.slice(indent) }));
  room.high = rows.length;
  room.wide = Math.max(...rows.map((row) => row.text.length));
  if (room.wide > LIMITS.wide || room.high > LIMITS.high) {
    wrong(rows[0].line, `The map is ${room.wide} wide and ${room.high} high. ${LIMITS.wide} by ${LIMITS.high} is the most.`);
    return;
  }
  let doors = 0;
  let exits = 0;
  rows.forEach(({ line, text }, y) => {
    for (let x = 0; x < room.wide; x++) {
      const symbol = text[x] ?? ' ';
      const square = y * room.wide + x;
      if (symbol === ' ') { room.void.add(square); room.start.push([]); continue; }
      const kinds = BUILT_IN[symbol] ?? room.symbols.get(symbol);
      if (!kinds) {
        if (!room.symbols.has(symbol)) wrong(line, `"${symbol}" is on the map, but not under "things:".`);
        room.start.push([]);
        continue;
      }
      if (kinds.includes('you')) { room.door = square; doors++; }
      if (kinds.includes('exit')) exits++;
      room.start.push(kinds.filter((kind) => kind !== 'you'));
    }
  });
  if (doors !== 1) wrong(rows[0].line, doors ? `"@" is on the map ${doors} times. You can only start in one place.` : 'The map needs one "@", which is where you start.');
  if (exits !== 1) wrong(rows[0].line, exits ? 'The map has more than one exit.' : 'The map needs one ">", which is the exit.');
}

function readRules(lines, room, sentences, wrong) {
  const reader = makeReader(room, sentences);
  let count = 0;
  for (const { line, text } of lines) {
    const said = text.trim().replace(/^[-*]\s+/, '');
    count++;
    try {
      reader.rule(said.replace(/\s*\.$/, ''));
      room.rules.push(said);
    } catch (error) {
      if (!(error instanceof Unclear)) throw error;
      wrong(line, error.message);
    }
  }
  if (count > LIMITS.rules) wrong(0, `This room has ${count} rules. ${LIMITS.rules} is the most, and fewer is nicer.`);
}

class Unclear extends Error {}

/** Knows how to read a rule of this room, and the smaller sentences inside it. */
function makeReader(room, sentences) {
  const things = withWalls(room.things);
  const ready = {};
  for (const [part, list] of Object.entries(sentences)) {
    ready[part] = list.map((sentence) => ({ sentence, pattern: patternFor(sentence.say, things) }));
  }

  const find = (part, text) => {
    for (const { sentence, pattern } of ready[part]) {
      const match = pattern.exec(text.trim());
      if (match) return { sentence, blanks: blanksOf(match, things) };
    }
    return null;
  };

  const reader = {
    condition(text) {
      const found = find('conditions', text);
      if (!found) throw new Unclear(help(text, 'conditions'));
      return (world) => Boolean(found.sentence.holds(world, found.blanks));
    },

    /** One action, or several joined by "and". */
    action(text) {
      const found = find('actions', text);
      if (found) return (world, moment) => found.sentence.act(world, found.blanks, moment);
      for (const joint of text.matchAll(/,?\s+and\s+/g)) {
        const first = find('actions', text.slice(0, joint.index));
        if (!first) continue;
        const rest = reader.action(text.slice(joint.index + joint[0].length));
        return (world, moment) => {
          first.sentence.act(world, first.blanks, moment);
          rest(world, moment);
        };
      }
      throw new Unclear(help(text, 'actions'));
    },

    rule(text) {
      const when = /^when\s+(.+?),\s*(?:then\s+)?(.+)$/i.exec(text);
      if (when) {
        const act = reader.action(when[2]);
        const event = find('events', when[1]);
        if (event) {
          const { hears, fits } = event.sentence;
          room.whens.push({ rule: room.rules.length, hears, fits: (moment) => fits(moment, event.blanks), act });
          return;
        }
        if (find('conditions', when[1])) {
          room.edges.push({ rule: room.rules.length, holds: reader.condition(when[1]), act });
          return;
        }
        throw new Unclear(help(when[1], 'events', 'conditions'));
      }
      if (/^when\b/i.test(text)) throw new Unclear('A "When" rule needs a comma: "When this happens, that happens."');
      const every = /^(?:after\s+every\s+step|every\s+(\d{1,2})\s+steps),\s*(.+)$/i.exec(text);
      if (every) {
        const count = Number(every[1] ?? 1);
        if (!count) throw new Unclear('Every 0 steps is never.');
        room.timers.push({ rule: room.rules.length, every: count, act: reader.action(every[2]) });
        room.rhythm = leastCommon(room.rhythm, count);
        return;
      }
      const fact = find('facts', text);
      if (!fact) throw new Unclear(help(text, 'facts'));
      fact.sentence.set(room, fact.blanks, reader);
    },
  };

  /** Says what is unclear, and what the reader does understand. */
  function help(text, ...parts) {
    const known = new Set('when after every steps step then and a an the it both'.split(' '));
    for (const { say } of Object.values(sentences).flat()) {
      for (const word of say.replace(/\{\w+\}/g, ' ').toLowerCase().match(/[a-z']+/g) ?? []) known.add(word);
    }
    const names = new Set();
    for (const thing of things.values()) for (const word of `${thing.name} ${thing.plural}`.split(' ')) names.add(word);
    const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
    const strange = words.find((word) => !names.has(word) && !known.has(word));
    const choices = parts.flatMap((part) => sentences[part]);
    const score = ({ say }) => {
      const its = new Set(say.toLowerCase().match(/[a-z']+/g));
      return words.filter((word) => its.has(word)).length;
    };
    const near = [...choices].sort((a, b) => score(b) - score(a)).slice(0, 3).map(({ example }) => `"${example}"`);
    const advice = `Sentences like this that I know: ${near.join(' ')}`;
    if (strange) {
      const close = [...names, ...known]
        .map((word) => ({ word, far: distance(word, strange) })).sort((a, b) => a.far - b.far)[0];
      const guess = close && close.far <= Math.max(1, Math.floor(strange.length / 3)) ? ` Did you mean "${close.word}"?` : ' If it is a thing, give it a line under "things:".';
      return `I don't know the word "${strange}".${guess} ${advice}`;
    }
    return `I know the words, but not the sentence "${text}". ${advice}`;
  }

  return reader;
}

function leastCommon(a, b) {
  const divide = (x, y) => (y ? divide(y, x % y) : x);
  return (a * b) / divide(a, b);
}
