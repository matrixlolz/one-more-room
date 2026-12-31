// Dom: small helpers to build the page. Text from room files only ever goes in as
// text, never as HTML.

/** make('button', { class: 'big', onclick }, 'Play') */
export function make(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else if (name in element && typeof value !== 'string') element[name] = value;
    else element.setAttribute(name, value === true ? '' : value);
  }
  element.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return element;
}

const SVG = 'http://www.w3.org/2000/svg';

/** A picture as a small SVG, to stand inside a line of text. */
export function icon(picture, colours, name = '') {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('shape-rendering', 'crispEdges');
  if (name) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', name); } else svg.setAttribute('aria-hidden', 'true');
  picture.rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      let end = x + 1;
      while (end < row.length && row[end] === row[x]) end++;
      if (row[x] !== '.') {
        const rect = document.createElementNS(SVG, 'rect');
        for (const [key, value] of Object.entries({ x, y, width: end - x, height: 1, fill: row[x] === '*' ? picture.main : colours[row[x]] })) rect.setAttribute(key, value);
        svg.append(rect);
      }
      x = end;
    }
  });
  return svg;
}

/** Tells people who use a screen reader what has changed. */
export function announce(text) {
  document.getElementById('said').textContent = text;
}

const SHELF = 'one-more-room';
/** What this browser remembers: rooms you finished, the sound, your unfinished room. */
export const memory = {
  read() {
    try { return JSON.parse(localStorage.getItem(SHELF)) ?? {}; } catch { return {}; }
  },
  write(change) {
    try { localStorage.setItem(SHELF, JSON.stringify({ ...memory.read(), ...change })); } catch { /* private window: nothing is kept */ }
  },
};
