// Draw: paints a room and everything in it. It only ever uses filled rectangles,
// so that the same code can also make picture files without a browser.

import { COLOURS, SIZE } from './pictures.js';
import { PAINT } from './paint.js';

const NAME_COLOURS = ['#c9713f', '#4f86d9', '#5fa857', '#8659b5', '#3fa7a0', '#b3862b', '#d9483b', '#5a6275'];

export const pictureName = (kind) => kind.replace(/ /g, '-');

/** A tile for a thing nobody has drawn yet: a plain block with a face of its own. */
export function plainPicture(kind) {
  let sum = 0;
  for (const letter of kind) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  const rows = [];
  for (let y = 0; y < SIZE; y++) {
    let row = '';
    for (let x = 0; x < SIZE; x++) {
      const edge = x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1;
      const corner = (x === 0 || x === SIZE - 1) && (y === 0 || y === SIZE - 1);
      const half = x < SIZE / 2 ? x : SIZE - 1 - x;
      const mark = half >= 2 && y >= 2 && y <= 9 && ((sum >> ((half * 3 + y) % 11)) & 1);
      row += corner ? '.' : edge ? 'k' : mark ? 'w' : '*';
    }
    rows.push(row);
  }
  return { rows, main: NAME_COLOURS[sum % NAME_COLOURS.length] };
}

export function pictureOf(pictures, kind) {
  return pictures[pictureName(kind)] ?? plainPicture(kind);
}

/** Pictures without see-through edges, such as ice, cover the whole square. */
function isWholeSquare({ rows }) {
  return !rows[0].includes('.') && !rows[SIZE - 1].includes('.') && rows.every((row) => row[0] !== '.' && row[SIZE - 1] !== '.');
}

/** Paints one picture. flip looks the other way, fade goes from 0 to 1. */
export function drawPicture(ctx, picture, x, y, size, { flip = false, fade = 1 } = {}) {
  ctx.globalAlpha = fade;
  picture.rows.forEach((row, j) => {
    const top = Math.round(y + (j * size) / SIZE);
    const bottom = Math.round(y + ((j + 1) * size) / SIZE);
    let i = 0;
    while (i < SIZE) {
      const letter = row[flip ? SIZE - 1 - i : i];
      let end = i + 1;
      while (end < SIZE && row[flip ? SIZE - 1 - end : end] === letter) end++;
      if (letter !== '.') {
        const left = Math.round(x + (i * size) / SIZE);
        ctx.fillStyle = letter === '*' ? picture.main : COLOURS[letter];
        ctx.fillRect(left, top, Math.round(x + (end * size) / SIZE) - left, bottom - top);
      }
      i = end;
    }
  });
  ctx.globalAlpha = 1;
}

/**
 * Paints a room.
 * at(id, square) may say where a thing is drawn while it moves: { x, y } in squares.
 * extras are things on their way out: [{ kind, x, y, fade }].
 */
export function drawRoom(ctx, room, state, pictures, { size, at = null, extras = [], open = true, stamp = drawPicture } = {}) {
  const paint = PAINT[room.paint] ?? PAINT.plum;
  const isWall = (x, y) => x >= 0 && y >= 0 && x < room.wide && y < room.high && state.cells[y * room.wide + x].some(({ kind }) => kind === 'wall');
  const isRoom = (x, y) => x >= 0 && y >= 0 && x < room.wide && y < room.high && !room.void.has(y * room.wide + x);
  const box = (colour, x, y, w, h) => {
    ctx.fillStyle = colour;
    const left = Math.round(x * size);
    const top = Math.round(y * size);
    ctx.fillRect(left, top, Math.round((x + w) * size) - left, Math.round((y + h) * size) - top);
  };

  // The floor, and the shade that walls throw on it.
  for (let y = 0; y < room.high; y++) {
    for (let x = 0; x < room.wide; x++) {
      if (!isRoom(x, y) || isWall(x, y)) continue;
      box((x + y) % 2 ? paint.tile : paint.floor, x, y, 1, 1);
    }
  }

  const you = at?.('you', state.you) ?? { x: state.you % room.wide, y: Math.floor(state.you / room.wide) };
  const flat = [];
  const tall = [];
  state.cells.forEach((things, square) => {
    for (const thing of things) {
      if (thing.kind === 'wall') continue;
      const place = at?.(thing.id, square) ?? { x: square % room.wide, y: Math.floor(square / room.wide) };
      const stands = ['solid', 'pushable', 'walks', 'carried'].some((trait) => room.traits.get(thing.kind)?.has(trait));
      (stands ? tall : flat).push({ kind: thing.kind, dir: thing.dir, fade: 1, ...place });
    }
  });
  for (const extra of extras) tall.push(extra);
  tall.push({ kind: 'you', dir: state.face, fade: 1, ...you });
  tall.sort((a, b) => a.y - b.y);

  const put = ({ kind, x, y, dir, fade, lift = 0 }) => {
    const name = kind === 'exit' && !open ? 'exit-shut' : kind;
    const picture = pictureOf(pictures, name);
    if (isWholeSquare(picture)) {
      stamp(ctx, picture, Math.round(x * size), Math.round(y * size), Math.round(size), { fade });
      return;
    }
    const inner = size * 0.86;
    const edge = (size - inner) / 2;
    stamp(ctx, picture, x * size + edge, y * size + edge - lift * size, inner, { fade, flip: dir === 'L' && kind !== 'exit' });
  };
  flat.forEach(put);

  for (let y = 0; y < room.high; y++) {
    for (let x = 0; x < room.wide; x++) {
      if (!isRoom(x, y) || isWall(x, y)) continue;
      ctx.globalAlpha = 0.16;
      if (isWall(x, y - 1)) box('#1b1626', x, y, 1, 0.22);
      if (isWall(x - 1, y)) box('#1b1626', x, y, 0.1, 1);
      ctx.globalAlpha = 1;
    }
  }

  // Small shadows, then everything that stands up, back to front.
  for (const one of tall) {
    ctx.globalAlpha = 0.18 * one.fade;
    box('#1b1626', one.x + 0.14, one.y + 0.84, 0.72, 0.1);
    ctx.globalAlpha = 1;
  }
  tall.forEach(put);

  // The walls: a flat top, and a front where the wall faces you.
  for (let y = 0; y < room.high; y++) {
    for (let x = 0; x < room.wide; x++) {
      if (!isWall(x, y)) continue;
      box(paint.top, x, y, 1, 1);
      if (!isWall(x, y - 1)) box(paint.line, x, y, 1, 0.08);
      if (!isWall(x - 1, y)) box(paint.line, x, y, 0.08, 1);
      if (!isWall(x + 1, y)) box(paint.front, x + 0.92, y, 0.08, 1);
      if (!isWall(x, y + 1)) {
        box(paint.front, x, y + 0.56, 1, 0.44);
        box(paint.line, x, y + 0.56, 1, 0.05);
        box('#1b1626', x, y + 0.95, 1, 0.05);
        ctx.globalAlpha = 0.35;
        for (const spot of [0.2, 0.7]) box(paint.line, x + spot, y + 0.73, 0.1, 0.1);
        ctx.globalAlpha = 1;
      }
    }
  }

  // In the dark you only see what is near you.
  if (room.sight) {
    for (let y = 0; y < room.high; y++) {
      for (let x = 0; x < room.wide; x++) {
        if (!isRoom(x, y)) continue;
        const far = Math.max(Math.abs(x - you.x), Math.abs(y - you.y)) - room.sight;
        if (far <= 0) continue;
        ctx.globalAlpha = Math.min(0.97, 0.45 + far * 0.6);
        box('#0f0c1f', x, y, 1, 1);
        ctx.globalAlpha = 1;
      }
    }
  }
}
