// App: the front page and the rooms. #/ is the house, #/room/<file name> is a room.
import sentences from '../sentences/index.js';
import { readRoom } from './read.js';
import { drawHouse } from './house.js';
import { COLOURS } from './pictures.js';
import { pictureOf } from './draw.js';
import { announce, icon, make, memory } from './dom.js';
import { Player } from './player.js';
import { setSound, soundOn } from './sound.js';
import { REPO_URL, BRANCH, unpackRoom } from './settings.js';
import { glow, padFor, ruleLine } from './bits.js';
import { openWorkshop } from './workshop.js';
import { openEasel } from './easel.js';

const main = document.getElementById('main');
let house = null;
let leave = () => {};

async function openTheHouse() {
  const answer = await fetch('house.json');
  if (!answer.ok) throw new Error(`house.json: ${answer.status}`);
  const data = await answer.json();
  const rooms = data.rooms.map(({ id, text }) => ({ id, text, room: readRoom(text, sentences, id).room })).filter(({ room }) => room);
  return { ...data, rooms };
}

const finished = () => memory.read().done ?? {};
const personLink = (name) => make('a', { href: `https://github.com/${encodeURIComponent(name)}`, rel: 'noopener' }, name);

// ---- the front page ---------------------------------------------------------

function showHouse() {
  document.title = 'One More Room';
  const done = finished();
  const rooms = house.rooms.map(({ room }) => room);
  const next = rooms.find(({ id }) => !done[id]) ?? rooms[0];
  const lit = rooms.filter(({ id }) => done[id]).length;
  const people = [...new Set(rooms.map(({ by }) => by))];

  const picture = make('div', { class: 'facade' });
  const paint = () => {
    const across = innerWidth < 640 ? 3 : null;
    // drawHouse escapes every word it takes from a room file.
    picture.innerHTML = drawHouse(rooms, {
      lit: new Set(Object.keys(done)), across,
      linkTo: ({ id }) => `#/room/${id}`, buildLink: '#/workshop',
    });
  };
  paint();
  addEventListener('resize', paint);
  leave = () => removeEventListener('resize', paint);

  main.replaceChildren(
    make('section', { class: 'welcome' },
      make('h1', {}, 'A house that strangers keep building'),
      make('p', {}, 'Every window is a puzzle, and every room has its own rules. Find the way out and its light comes on.'),
      make('p', { class: 'buttons' },
        make('a', { class: 'big', href: `#/room/${next.id}` }, lit ? 'Go on playing' : 'Come in'),
        make('a', { class: 'big quiet', href: '#/workshop' }, 'Build a room')),
      make('p', { class: 'count' }, `${rooms.length} rooms by ${people.length} ${people.length === 1 ? 'person' : 'people'}. ${lit ? `You have lit ${lit}.` : 'All of them are dark for now.'}`)),
    picture,
    make('section', { class: 'makers' },
      make('h2', {}, 'Who built this'),
      make('p', {}, 'Rooms: ', people.flatMap((name, i) => [i ? ', ' : '', personLink(name)]), '. Pictures: ',
        [...new Set(Object.values(house.makers).filter(Boolean))].flatMap((name, i) => [i ? ', ' : '', personLink(name)]), '.')),
  );
}

// ---- a room -------------------------------------------------------------------

function showRoom(id) {
  const at = house.rooms.findIndex((one) => one.id === id);
  if (at < 0) return showLost(`There is no room called "${id}" in this house yet.`);
  const { room } = house.rooms[at];
  const next = house.rooms[(at + 1) % house.rooms.length].room;
  document.title = `${room.title} · One More Room`;

  const canvas = make('canvas', { 'aria-label': `The room ${room.title}. Move with the arrow keys.`, role: 'img' });
  const stage = make('div', { class: 'stage' }, canvas);
  const end = make('div', { class: 'end', hidden: true });
  const rules = make('ol', { class: 'rules' }, room.rules.map((rule) => make('li', {}, ruleLine(rule, room, house.pictures))));
  const count = make('span', { class: 'moves' });
  const bag = make('span', { class: 'bag' });
  const hint = make('p', { class: 'hint', hidden: true }, room.hint);
  const undo = make('button', { type: 'button', onclick: () => player.undo() }, 'Undo', make('kbd', {}, 'Z'));
  const again = make('button', { type: 'button', onclick: () => player.restart() }, 'Start again', make('kbd', {}, 'R'));

  const player = new Player(canvas, house.pictures, (now, moments) => {
    const { over, bag: carried, steps } = now.state;
    count.textContent = room.stepLimit ? `${room.stepLimit - steps} steps left` : `${now.moves.length} move${now.moves.length === 1 ? '' : 's'}`;
    const things = Object.entries(carried).filter(([, many]) => many > 0);
    bag.replaceChildren(...things.map(([kind, many]) => make('span', { class: 'thing' }, icon(pictureOf(house.pictures, kind), COLOURS, kind), `× ${many}`)));
    undo.disabled = again.disabled = !now.moves.length;
    for (const { type, rule } of moments) if (type === 'rule') glow(rules.children[rule]);
    if (moments.some(({ type }) => type === 'exit opens')) announce('The exit is open.');
    end.hidden = !over;
    if (over === 'won') celebrate(now.moves);
    else if (over) {
      end.replaceChildren(make('p', { class: 'headline' }, over), make('p', { class: 'buttons' },
        make('button', { type: 'button', class: 'big', onclick: () => player.undo() }, 'Undo that'),
        make('button', { type: 'button', class: 'big quiet', onclick: () => player.restart() }, 'Start again')));
      announce(over);
    }
  });

  function celebrate(moves) {
    const done = finished();
    const best = Math.min(done[id] ?? Infinity, moves.length);
    memory.write({ done: { ...done, [id]: best } });
    const { length } = room.solution;
    const praise = moves.length < length ? `${moves.length} moves. That is shorter than the way ${room.by} wrote down!`
      : moves.length === length ? `${moves.length} moves, the same as ${room.by}.` : `${moves.length} moves. It can be done in ${length}.`;
    end.replaceChildren(make('p', { class: 'headline' }, 'You are out, and the light is on.'), make('p', {}, praise), make('p', { class: 'buttons' },
      make('a', { class: 'big', href: `#/room/${next.id}` }, `Next: ${next.title}`),
      make('a', { class: 'big quiet', href: '#/' }, 'See the house')));
    announce(`You are out. ${praise}`);
  }

  main.replaceChildren(
    make('article', { class: 'room' },
      make('div', { class: 'play' }, stage, end, padFor(player),
        make('div', { class: 'tools' }, undo, again,
          room.hint && make('button', { type: 'button', onclick: () => { hint.hidden = !hint.hidden; } }, 'Hint'),
          count, bag), hint),
      make('aside', { class: 'sign' },
        make('h1', {}, room.title),
        make('p', { class: 'by' }, 'Built by ', personLink(room.by)),
        make('p', { class: 'story' }, room.story),
        make('h2', {}, 'House rules'), rules,
        make('p', { class: 'more' },
          make('a', { href: `#/workshop/${id}` }, 'See how it is written'), ' · ',
          make('a', { href: `${REPO_URL}/blob/${BRANCH}/rooms/${encodeURIComponent(id)}.txt`, rel: 'noopener' }, 'On GitHub')))),
  );
  player.load(room);

  const onKey = (event) => {
    if (event.target.closest?.('input, textarea, select')) return;
    if (player.state.over === 'won' && event.key === 'Enter' && !event.target.closest?.('a, button')) { location.hash = `#/room/${next.id}`; return; }
    player.key(event);
  };
  const onSize = () => { player.fit(); player.draw(); };
  addEventListener('keydown', onKey);
  addEventListener('resize', onSize);
  leave = () => { removeEventListener('keydown', onKey); removeEventListener('resize', onSize); player.leave(); };
}

function showLost(message) {
  document.title = 'One More Room';
  main.replaceChildren(make('p', { class: 'wait' }, message, ' ', make('a', { href: '#/' }, 'Back to the house')));
}

// ---- finding the way --------------------------------------------------------------

function go() {
  leave();
  leave = () => {};
  const [, place = '', id = ''] = location.hash.split('/').map((part) => { try { return decodeURIComponent(part); } catch { return part; } });
  if (place === 'room') showRoom(id);
  else if (place === 'workshop') leave = openWorkshop(main, house, sentences, house.rooms.find((one) => one.id === id));
  else if (place === 'try') {
    try {
      leave = openWorkshop(main, house, sentences, { text: unpackRoom(id), visitor: true });
    } catch { showLost('This link has lost its room on the way.'); }
  }
  else if (place === 'easel') leave = openEasel(main, house, id);
  else showHouse();
  scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

const sound = document.getElementById('sound');
const showSound = () => { sound.textContent = soundOn ? 'Sound on' : 'Sound off'; sound.setAttribute('aria-pressed', String(soundOn)); };
sound.addEventListener('click', () => { setSound(!soundOn); showSound(); });
showSound();
document.getElementById('code-link').href = REPO_URL;

openTheHouse().then((ready) => {
  house = ready;
  addEventListener('hashchange', go);
  go();
}).catch((error) => {
  console.error(error);
  showLost('The door is stuck. Reload the page to try again.');
});
