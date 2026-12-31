// Easel: draw a picture for a thing, 12 by 12 squares.
import { COLOURS, SIZE } from './pictures.js';
import { icon, make } from './dom.js';
import { newFileUrl } from './settings.js';

const NAMES = { k: 'black', d: 'dark grey', s: 'grey', w: 'white', c: 'cream', n: 'brown', h: 'dark brown', r: 'red', o: 'orange', y: 'yellow', g: 'green', f: 'dark green', t: 'teal', b: 'blue', a: 'pale blue', p: 'purple', m: 'pink' };

export function openEasel(main, house, name = '') {
  document.title = 'Draw a picture · One More Room';
  let rows = (house.pictures[name]?.rows ?? Array(SIZE).fill('.'.repeat(SIZE))).slice();
  let brush = 'k';
  let painting = false;

  const title = make('input', { value: name, maxlength: '20', placeholder: 'candle', 'aria-label': 'What it is, in small letters', autocapitalize: 'off' });
  const maker = make('input', { maxlength: '39', placeholder: 'your-github-name', 'aria-label': 'Your GitHub name', autocapitalize: 'off' });
  const grid = make('div', { class: 'grid', role: 'group', 'aria-label': 'Twelve by twelve squares' });
  const samples = make('div', { class: 'samples' });
  const text = make('textarea', { class: 'paper small', rows: '14', spellcheck: 'false', 'aria-label': 'The picture as text' });
  const send = make('a', { class: 'big', target: '_blank', rel: 'noopener', role: 'link', 'aria-disabled': 'true',
    onclick: () => { if (send.href) navigator.clipboard?.writeText(text.value).catch(() => {}); } }, 'Send it to the house');
  const fileName = () => title.value.trim().toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-+|-+$/g, '');

  const squares = Array.from({ length: SIZE * SIZE }, (_, i) => {
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    const square = make('button', { type: 'button', 'aria-label': `Row ${y + 1}, square ${x + 1}` });
    const paint = () => { rows[y] = rows[y].slice(0, x) + brush + rows[y].slice(x + 1); show(); };
    square.addEventListener('pointerdown', (event) => { event.preventDefault(); square.releasePointerCapture?.(event.pointerId); painting = true; paint(); });
    square.addEventListener('pointerenter', () => { if (painting) paint(); });
    square.addEventListener('keydown', (event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); paint(); } });
    return square;
  });
  grid.append(...squares);
  const stop = () => { painting = false; };
  addEventListener('pointerup', stop);

  const box = make('div', { class: 'colours', role: 'group', 'aria-label': 'Colours' }, ['.', ...Object.keys(COLOURS)].map((letter) => {
    const button = make('button', { type: 'button', title: letter === '.' ? 'see-through' : NAMES[letter], 'aria-label': letter === '.' ? 'See-through' : NAMES[letter], onclick: () => { brush = letter; show(); } });
    button.dataset.letter = letter;
    if (letter !== '.') button.style.background = COLOURS[letter];
    return button;
  }));

  function show(fromText = false) {
    squares.forEach((square, i) => {
      const letter = rows[Math.floor(i / SIZE)][i % SIZE];
      square.style.background = letter === '.' ? '' : COLOURS[letter];
    });
    for (const button of box.children) button.setAttribute('aria-pressed', String(button.dataset.letter === brush));
    const picture = { rows };
    samples.replaceChildren(...['#e3d2b8', '#dcd7cc', '#4b3162'].map((floor) => {
      const tile = make('span', {}, icon(picture, COLOURS));
      tile.style.background = floor;
      return tile;
    }));
    if (!fromText) text.value = `by: ${maker.value.trim() || 'your-github-name'}\n${rows.join('\n')}\n`;
    const ready = fileName() && maker.value.trim() && rows.join('').replace(/\./g, '').length >= 12;
    send.setAttribute('aria-disabled', String(!ready));
    if (ready) send.href = newFileUrl(`pictures/${fileName()}.txt`, text.value);
    else send.removeAttribute('href');
  }

  text.addEventListener('input', () => {
    const lines = text.value.split('\n').map((line) => line.trimEnd()).filter((line) => line && !/^by:/i.test(line));
    if (lines.length === SIZE && lines.every((line) => line.length === SIZE && [...line].every((letter) => letter === '.' || COLOURS[letter]))) { rows = lines; show(true); }
  });
  title.addEventListener('input', () => show());
  maker.addEventListener('input', () => show());

  main.replaceChildren(make('div', { class: 'easel' },
    make('header', {},
      make('h1', {}, 'Draw a picture'),
      make('p', {}, 'Things in the house are drawn as 12 by 12 squares. Any thing without a picture still shows as a plain tile, and it is waiting for you.')),
    make('section', {}, grid, box),
    make('section', { class: 'side' },
      make('label', {}, 'What is it?', title),
      make('label', {}, 'Your GitHub name', maker),
      make('p', {}, 'On three floors:'), samples,
      make('p', {}, 'The file it makes:'), text,
      send,
      make('button', { type: 'button', onclick: () => { rows = Array(SIZE).fill('.'.repeat(SIZE)); show(); } }, 'Clear')),
    make('section', { class: 'shelf' },
      make('h2', {}, 'Pictures in the house'),
      make('div', { class: 'pictures' }, Object.entries(house.pictures).map(([id, picture]) => make('a', { href: `#/easel/${id}` }, icon(picture, COLOURS), id.replace(/-/g, ' ')))))));
  show();
  return () => removeEventListener('pointerup', stop);
}
