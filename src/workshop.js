// Workshop: write a room, play it at once, and send it to GitHub.
import { readRoom } from './read.js';
import { COLOURS } from './pictures.js';
import { pictureName, pictureOf } from './draw.js';
import { exampleRoom } from './example.js';
import { announce, icon, make, memory } from './dom.js';
import { Player } from './player.js';
import { newFileUrl, packRoom, SITE_URL } from './settings.js';
import { glow, padFor, ruleLine } from './bits.js';

const FIRST_ROOM = `title: My First Room
by: your-github-name
paint: teal
story: One or two sentences to set the scene.

map:
#########
#@..#..>#
#.c.#.#.#
#..c....#
#...#...#
#########

things:
c = chair

rules:
Chairs can be pushed.

hint: A small push in the right direction.
solution:
`;

const fileNameOf = (title) => title.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'my-room';

const pathOf = (draft) => `rooms/${fileNameOf(draft.title)}.txt`;

/** model: a room to look at, { text }, or nothing to go on with your own. */
export function openWorkshop(main, house, sentences, model = null) {
  document.title = 'Build a room · One More Room';
  const modelTitle = model && (readRoom(model.text, sentences).draft.title || 'this room');
  let text = model ? model.text : memory.read().draft ?? FIRST_ROOM;
  let timer = 0;
  let ticket = 0;
  let verdict = null;
  let mistakes = [];
  let played = false;

  const paper = make('textarea', { class: 'paper', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'The text of your room', rows: '30' });
  paper.value = text;
  const canvas = make('canvas', { role: 'img', 'aria-label': 'Your room. Click it, then move with the arrow keys.', tabindex: '0' });
  const stage = make('div', { class: 'stage' }, canvas);
  const rules = make('ol', { class: 'rules' });
  const news = make('div', { class: 'news' });
  const send = make('a', { class: 'big', target: '_blank', rel: 'noopener', role: 'link', 'aria-disabled': 'true', onclick: sendIt }, 'Send it to the house');
  const share = make('button', { type: 'button', onclick: async () => {
    try {
      await navigator.clipboard.writeText(`${SITE_URL}#/try/${packRoom(text)}`);
      share.textContent = 'Link copied';
    } catch { share.textContent = 'The browser did not let me copy'; }
    setTimeout(() => { share.textContent = 'Copy a link to this room'; }, 2500);
  } }, 'Copy a link to this room');
  const after = make('div', { class: 'after', hidden: true });

  const player = new Player(canvas, house.pictures, (now, moments) => {
    for (const { type, rule } of moments) if (type === 'rule') glow(rules.children[rule]);
    if (!now.state.over) return;
    if (now.state.over === 'won') writeSolution(now.moves);
    else announce(now.state.over);
    tell();
  });

  let worker = null;
  try {
    worker = new Worker(new URL('./judge-worker.js', import.meta.url), { type: 'module' });
    worker.addEventListener('message', ({ data }) => { if (data.ticket === ticket) { verdict = data; tell(); } });
  } catch { /* an old browser: the checks on GitHub will do it */ }

  /** Beating your own room is the proof that it can be done. */
  function writeSolution(moves) {
    played = true;
    const line = `solution: ${moves}`;
    if (paper.value.includes(line)) return;
    paper.value = /^solution:.*$/im.test(paper.value) ? paper.value.replace(/^solution:.*$/im, line) : `${paper.value.trimEnd()}\n${line}\n`;
    announce('You are out. Your moves are written down as the solution.');
    look(true);
  }

  /** Reads the paper again. keep: only the solution changed, so go on playing. */
  function look(keep = false) {
    text = paper.value;
    if (!model) memory.write({ draft: text });
    const read = readRoom(text, sentences, 'my-room');
    const { room, draft } = read;
    mistakes = read.mistakes;
    verdict = null;
    ticket++;
    if (room && !keep) {
      player.load(room);
      rules.replaceChildren(...room.rules.map((rule) => make('li', {}, ruleLine(rule, room, house.pictures))));
    }
    stage.classList.toggle('old', !room);
    if (room) worker?.postMessage({ text, ticket });
    tell(draft);
  }

  function tell(draft = readRoom(text, sentences).draft) {
    const lines = [];
    const problem = ({ line, message }) => make('li', { class: 'problem' }, line ? make('button', { type: 'button', onclick: () => jumpTo(line) }, `Line ${line}`) : null, line ? ' ' : '', message);
    if (mistakes.length) lines.push(...mistakes.slice(0, 6).map(problem));
    else if (player.state?.over && player.state.over !== 'won') lines.push(make('li', {}, player.state.over, ' ', make('button', { type: 'button', onclick: () => { player.undo(); tell(); } }, 'Undo that')));
    if (!mistakes.length && verdict) {
      const unplayed = ({ message }) => message.includes('"solution:" line');
      if (verdict.problems.some(unplayed)) lines.push(make('li', {}, 'Now play it to the end. Your moves are written down for you.'));
      lines.push(...verdict.problems.filter((one) => !unplayed(one)).map(problem));
      if (verdict.shortest) lines.push(make('li', { class: 'fine' }, `It can be finished. The shortest way takes ${verdict.shortest.length} moves.`));
      else if (!verdict.sure) lines.push(make('li', {}, 'This room is too big for me to try every way. Your own solution is the proof.'));
      lines.push(...verdict.notes.map((note) => make('li', {}, note)));
    } else if (!mistakes.length) lines.push(make('li', {}, worker ? 'Trying every way through…' : 'Play it to the end once, and your moves are written down.'));
    const plain = [...draft.things.keys()].filter((kind) => !house.pictures[pictureName(kind)]);
    for (const kind of plain) lines.push(make('li', {}, icon(pictureOf(house.pictures, kind), COLOURS), ` Nobody has drawn "${kind}" yet. `, make('a', { href: `#/easel/${encodeURIComponent(pictureName(kind))}` }, 'Draw it')));
    news.replaceChildren(make('ul', {}, lines));
    const ready = !mistakes.length && (verdict ? !verdict.problems.length : !worker && played) && draft.by !== 'your-github-name';
    send.setAttribute('aria-disabled', String(!ready));
    if (ready) send.href = newFileUrl(pathOf(draft), text);
    else send.removeAttribute('href');
    if (!mistakes.length && draft.by === 'your-github-name') news.append(make('p', {}, 'Put your GitHub name on the "by:" line, so that people know who built it.'));
  }

  function jumpTo(line) {
    const from = paper.value.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
    const to = paper.value.indexOf('\n', from);
    paper.focus();
    paper.setSelectionRange(from, to < 0 ? paper.value.length : to);
  }

  function addThing(kind) {
    if (readRoom(paper.value, sentences).draft.things.has(kind)) announce(`Your room already has a ${kind}.`);
    else insertUnder('things', `${freeLetter(kind)} = ${kind}`);
  }

  function insertUnder(heading, line) {
    const rows = paper.value.split('\n');
    const at = rows.findIndex((row) => row.trim().toLowerCase() === `${heading}:`);
    if (at < 0) rows.push('', `${heading}:`, line);
    else {
      let end = at + 1;
      while (end < rows.length && rows[end].trim() && !/^[a-z]+:/i.test(rows[end])) end++;
      rows.splice(end, 0, line);
    }
    paper.value = rows.join('\n');
    look();
  }

  /** The link itself opens GitHub. This keeps a copy at hand and says what comes next. */
  function sendIt() {
    if (!send.href) return;
    const path = pathOf(readRoom(text, sentences).draft);
    navigator.clipboard?.writeText(text).catch(() => {});
    after.hidden = false;
    after.replaceChildren(
      make('p', {}, 'GitHub has opened in a new tab with your room filled in.'),
      make('ol', {},
        make('li', {}, 'If it asks, let it make your own copy of the house (a "fork").'),
        make('li', {}, 'Press "Commit changes" or "Propose new file".'),
        make('li', {}, 'Press "Create pull request", and tell us what gave you the idea.')),
      make('p', {}, `Is the page empty? Your room is on your clipboard. Name the file ${path} and paste it in.`),
      make('button', { type: 'button', onclick: () => navigator.clipboard?.writeText(text) }, 'Copy the text again'));
    announce('GitHub has opened in a new tab.');
  }

  const freeLetter = (kind) => {
    const taken = new Set([...paper.value.matchAll(/^\s*(\S)\s*=/gm)].map(([, sign]) => sign));
    return [...kind.replace(/ /g, ''), ...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].find((sign) => !taken.has(sign)) ?? '?';
  };
  const drawn = Object.keys(house.pictures).filter((name) => !['you', 'exit', 'exit-shut'].includes(name));

  main.replaceChildren(make('div', { class: 'workshop' },
    make('header', {},
      make('h1', {}, model ? (model.visitor ? `Try "${modelTitle}"` : `How "${modelTitle}" is written`) : 'Build a room'),
      make('p', {}, model
        ? (model.visitor ? 'Somebody sent you this room. It is not in the house yet. Play it, change it, tell them what you think.' : 'Change anything you like and see what happens. Then build one of your own.')
        : 'Write on the left, play on the right. When you reach the exit, your moves become the proof that it can be done.'),
      model ? make('p', {}, make('a', { href: '#/workshop' }, 'Build my own room')) : null),
    make('section', { class: 'write' }, paper),
    make('section', { class: 'try' }, stage, padFor(player),
      make('div', { class: 'tools' },
        make('button', { type: 'button', onclick: () => { player.undo(); tell(); } }, 'Undo', make('kbd', {}, 'Z')),
        make('button', { type: 'button', onclick: () => { player.restart(); tell(); } }, 'Start again', make('kbd', {}, 'R'))),
      rules, news, make('p', { class: 'buttons' }, model ? null : send, share), after),
    make('section', { class: 'shelf' },
      make('h2', {}, 'Things that have a picture'),
      make('p', {}, 'Press one to add it to your room. You can also make up your own things.'),
      make('div', { class: 'pictures' }, drawn.map((name) => {
        const kind = name.replace(/-/g, ' ');
        return make('button', { type: 'button', onclick: () => addThing(kind) }, icon(house.pictures[name], COLOURS), kind);
      }))),
    make('section', { class: 'phrases' },
      make('h2', {}, 'Sentences the house understands'),
      make('p', {}, 'Use your own things in them. Press one to add it to your rules, then change the words.'),
      phraseBook(sentences, (line) => insertUnder('rules', line)))));

  paper.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(look, 350); });
  const onKey = (event) => {
    if (event.target.closest?.('textarea, input, select, button, a')) return;
    player.key(event);
  };
  const onSize = () => { player.fit(); player.draw(); };
  addEventListener('keydown', onKey);
  addEventListener('resize', onSize);
  look();
  return () => { clearTimeout(timer); worker?.terminate(); player.leave(); removeEventListener('keydown', onKey); removeEventListener('resize', onSize); };
}

const PARTS = {
  facts: ['Always true', 'These stand on their own.'],
  events: ['When something happens', 'These start with "When" and need a comma, then something from the last list.'],
  conditions: ['When something is true', 'Use these after "When", after "until" and after "while".'],
  actions: ['Then this happens', 'Use these after a comma. "and" joins two of them. They also work after "Every 3 steps," and "After every step,".'],
};

function phraseBook(sentences, add) {
  return Object.entries(PARTS).map(([part, [title, about]]) => make('details', { open: part === 'facts' },
    make('summary', {}, title),
    make('p', {}, about),
    make('ul', {}, sentences[part].map((sentence) => {
      const { example, means, shows } = sentence;
      const { after, moves, map } = shows;
      const sample = exampleRoom(sentence).split('things:\n')[1].split('\n\n')[0];
      return make('li', {},
        make('button', { type: 'button', onclick: () => add(shows.rule ?? example) }, example),
        make('span', {}, means),
        make('pre', {}, `${sample ? `${sample}\n\n` : ''}${map.join('\n')}\n\n${[...moves].map((dir) => ({ U: '↑', D: '↓', L: '←', R: '→' }[dir])).join(' ')}\n\n${Array.isArray(after) ? after.join('\n') : `you ${after === 'won' ? 'get out' : 'lose'}`}`));
    }))));
}
