// Bits: small parts of the page that rooms and the workshop share.
import { COLOURS } from './pictures.js';
import { pictureOf } from './draw.js';
import { icon, make } from './dom.js';

/** A rule with a small picture in front of every thing it speaks of. */
export function ruleLine(rule, room, pictures) {
  const names = [...room.things.values()].flatMap(({ name, plural }) => [name, plural]).concat('exit');
  names.sort((a, b) => b.length - a.length);
  const parts = rule.split(new RegExp(`\\b(${names.join('|')})\\b`, 'gi'));
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const word = part.toLowerCase();
    const kind = word === 'exit' ? 'exit' : [...room.things.values()].find(({ name, plural }) => name === word || plural === word).name;
    return make('span', { class: 'thing' }, icon(pictureOf(pictures, kind), COLOURS), part);
  });
}

/** Arrow buttons, for phones and for people who do not swipe. */
export function padFor(player) {
  const button = (dir, sign, name) => make('button', { type: 'button', class: `pad-${dir}`, 'aria-label': name, onclick: () => player.move(dir) }, sign);
  return make('div', { class: 'pad' }, button('U', '▲', 'Up'), button('L', '◀', 'Left'), button('D', '▼', 'Down'), button('R', '▶', 'Right'));
}

/** Lets a rule light up for a moment when it acts. */
export function glow(line) {
  if (!line) return;
  line.classList.remove('acts');
  void line.offsetWidth; // starts the animation again
  line.classList.add('acts');
}
