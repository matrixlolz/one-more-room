// House: draws the whole house from outside, at night, as one SVG picture.
// Every room is a window. The app puts it on the front page, and the build puts
// the same picture into the README.

import { PAINT } from './paint.js';

const WINDOW = { wide: 118, high: 86 };
const GAP = 22;
const STOREY = WINDOW.high + 52;

const safe = (text) => String(text).replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

/** The same "random" numbers every time, so that the house stays where it is. */
function dice(seed) {
  let n = seed * 7919 + 17;
  return () => {
    n = (n * 48271) % 2147483647;
    return n / 2147483647;
  };
}

/** Small pictures of the rooms, cut to fit a window. */
function view(room, lit, x, y) {
  const paint = PAINT[room.paint] ?? PAINT.plum;
  const size = Math.min(WINDOW.wide / room.wide, WINDOW.high / room.high);
  const left = x + (WINDOW.wide - room.wide * size) / 2;
  const top = y + (WINDOW.high - room.high * size) / 2;
  let marks = '';
  room.start.forEach((kinds, square) => {
    if (room.void.has(square) || kinds.includes('wall')) return;
    const kind = kinds.at(-1);
    const px = (left + (square % room.wide) * size).toFixed(1);
    const py = (top + Math.floor(square / room.wide) * size).toFixed(1);
    marks += `<rect x="${px}" y="${py}" width="${(size + 0.3).toFixed(1)}" height="${(size + 0.3).toFixed(1)}" fill="${lit ? '#ffd98a' : '#1d1a3a'}"/>`;
    if (!kind) return;
    if (kind === 'exit') marks += `<rect x="${px}" y="${py}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" fill="${lit ? '#fff6d8' : '#4d4a7c'}"/>`;
    else marks += `<rect x="${(Number(px) + size * 0.2).toFixed(1)}" y="${(Number(py) + size * 0.2).toFixed(1)}" width="${(size * 0.6).toFixed(1)}" height="${(size * 0.6).toFixed(1)}" fill="${lit ? paint.front : '#3a3766'}"/>`;
  });
  return `<rect x="${x}" y="${y}" width="${WINDOW.wide}" height="${WINDOW.high}" fill="${lit ? paint.top : '#2c2950'}"/>${marks}`;
}

function shorten(text, most) {
  return text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text;
}

/**
 * rooms: readRoom rooms, easiest first. lit: a set of room ids, or 'all'.
 * linkTo(room) and buildLink make windows clickable; without them it is only a picture.
 * across is the number of windows side by side.
 */
export function drawHouse(rooms, { lit = 'all', linkTo = null, buildLink = null, across = null } = {}) {
  const spots = rooms.length + 1; // one window is always waiting
  across ??= Math.max(3, Math.min(8, Math.round(Math.sqrt(spots * 2))));
  const storeys = Math.ceil(spots / across);
  const body = across * WINDOW.wide + (across + 1) * GAP;
  const wide = body + 190;
  const roof = 120;
  const ground = 92;
  const high = roof + 60 + storeys * STOREY + ground;
  const night = dice(rooms.length + 3);
  const out = [];

  out.push(`<rect width="${wide}" height="${high}" fill="#15122b"/>`);
  for (let i = 0; i < 70; i++) {
    const size = night() < 0.15 ? 3 : 1.6;
    out.push(`<rect x="${(night() * wide).toFixed(0)}" y="${(night() * high * 0.8).toFixed(0)}" width="${size}" height="${size}" fill="#f6f1e4" opacity="${(0.25 + night() * 0.6).toFixed(2)}"/>`);
  }
  out.push(`<circle cx="${wide - 62}" cy="66" r="30" fill="#f6e7b4"/><circle cx="${wide - 74}" cy="58" r="26" fill="#15122b"/>`);

  // Storeys are stacked by people who never met, so none of them sit quite straight.
  const base = high - ground;
  const shifts = Array.from({ length: storeys }, (_, i) => (i ? (dice(i * 31 + 5)() - 0.5) * 46 : 0));
  const paints = Object.values(PAINT);
  for (let storey = 0; storey < storeys; storey++) {
    const left = (wide - body) / 2 + shifts[storey];
    const top = base - (storey + 1) * STOREY;
    const colour = paints[(storey * 3 + 4) % paints.length];
    out.push(`<rect x="${left}" y="${top}" width="${body}" height="${STOREY}" fill="${colour.front}"/>`);
    for (let brick = 0; brick < across * 3; brick++) {
      const roll = dice(storey * 100 + brick + 1);
      out.push(`<rect x="${(left + 8 + roll() * (body - 40)).toFixed(0)}" y="${(top + 14 + Math.floor(roll() * 9) * 12).toFixed(0)}" width="22" height="7" fill="${colour.top}" opacity="0.55"/>`);
    }
    out.push(`<rect x="${left - 9}" y="${top + STOREY - 9}" width="${body + 18}" height="9" fill="${colour.line}"/>`);
  }

  const topShift = shifts.at(-1);
  const eaves = base - storeys * STOREY;
  const roofLeft = (wide - body) / 2 + topShift - 24;
  const roofWide = body + 48;
  out.push(`<rect x="${roofLeft + roofWide * 0.72}" y="${eaves - roof + 4}" width="34" height="76" fill="#74322a"/><rect x="${roofLeft + roofWide * 0.72 - 5}" y="${eaves - roof}" width="44" height="10" fill="#a24b3c"/>`);
  out.push(`<path d="M${roofLeft} ${eaves} L${roofLeft + roofWide * 0.2} ${eaves - roof + 26} L${roofLeft + roofWide * 0.8} ${eaves - roof + 26} L${roofLeft + roofWide} ${eaves} Z" fill="#2b2447"/>`);
  for (let row = 1; row < 5; row++) {
    const y = eaves - roof + 26 + row * 19;
    const inset = roofWide * 0.2 * (1 - (row * 19) / (roof - 26));
    out.push(`<rect x="${(roofLeft + inset).toFixed(0)}" y="${y}" width="${(roofWide - 2 * inset).toFixed(0)}" height="3" fill="#443a68"/>`);
  }
  out.push(`<text x="${roofLeft + roofWide / 2}" y="${eaves - 32}" text-anchor="middle" font-size="34" font-weight="700" letter-spacing="2" fill="#f7c948" font-family="Georgia, 'Times New Roman', serif">One More Room</text>`);

  for (let i = 0; i < storeys * across; i++) {
    const storey = Math.floor(i / across);
    const x = (wide - body) / 2 + shifts[storey] + GAP + (i % across) * (WINDOW.wide + GAP);
    const y = base - (storey + 1) * STOREY + 16;
    const room = rooms[i];
    const wrap = (inside, link, label) => (link ? `<a href="${safe(link)}" aria-label="${safe(label)}">${inside}</a>` : `<g>${inside}</g>`);
    const frame = (colour) => `<rect x="${x - 5}" y="${y - 5}" width="${WINDOW.wide + 10}" height="${WINDOW.high + 10}" fill="none" stroke="${colour}" stroke-width="5"/><rect x="${x - 11}" y="${y + WINDOW.high + 5}" width="${WINDOW.wide + 22}" height="6" fill="${colour}"/>`;
    const words = (line, colour, dy, size, weight = 400) => `<text x="${x + WINDOW.wide / 2}" y="${y + WINDOW.high + dy}" text-anchor="middle" font-size="${size}" font-weight="${weight}" fill="${colour}" font-family="Georgia, 'Times New Roman', serif">${safe(line)}</text>`;
    if (room) {
      const isLit = lit === 'all' || lit.has(room.id);
      const inside = `${view(room, isLit, x, y)}${frame(isLit ? '#f6f1e4' : '#a9a3c9')}${words(shorten(room.title, 25), '#ffffff', 23, room.title.length > 19 ? 10 : 11.5, 700)}`;
      out.push(wrap(inside, linkTo?.(room), `${room.title} by ${room.by}${isLit && lit !== 'all' ? ', finished' : ''}`));
    } else if (i === rooms.length) {
      const inside = `<rect x="${x}" y="${y}" width="${WINDOW.wide}" height="${WINDOW.high}" fill="#15122b"/><rect x="${x - 3}" y="${y - 3}" width="${WINDOW.wide + 6}" height="${WINDOW.high + 6}" fill="none" stroke="#f7c948" stroke-width="3" stroke-dasharray="9 7"/><text x="${x + WINDOW.wide / 2}" y="${y + 47}" text-anchor="middle" font-size="40" fill="#f7c948" font-family="Georgia, serif">+</text>${words('Your room', '#f7c948', 23, 12.5, 700)}`;
      out.push(wrap(inside, buildLink, 'Build your own room'));
    } else {
      out.push(`<rect x="${x}" y="${y}" width="${WINDOW.wide}" height="${WINDOW.high}" fill="#000" opacity="0.18"/>`);
    }
  }

  const middle = wide / 2;
  out.push(`<rect y="${high - ground}" width="${wide}" height="${ground}" fill="#1f2b2a"/><rect y="${high - ground}" width="${wide}" height="6" fill="#40582b"/>`);
  out.push(`<rect x="${middle - 60}" y="${high - ground + 6}" width="120" height="${ground - 6}" fill="#6f6785"/><rect x="${middle - 60}" y="${high - ground + 34}" width="120" height="4" fill="#4a4458"/><rect x="${middle - 60}" y="${high - ground + 62}" width="120" height="4" fill="#4a4458"/>`);
  for (const side of [-1, 1]) out.push(`<rect x="${middle + side * 92 - 3}" y="${high - ground + 34}" width="6" height="46" fill="#4a4458"/><circle cx="${middle + side * 92}" cy="${high - ground + 30}" r="19" fill="#f7c948" opacity="0.18"/><circle cx="${middle + side * 92}" cy="${high - ground + 30}" r="8" fill="#ffe9a8"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} ${high}" ${linkTo ? '' : 'role="img" '}aria-label="A crooked house at night with ${rooms.length} lit windows, one for every room">${out.join('')}</svg>`;
}
