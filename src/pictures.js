// Pictures: a thing is drawn as 12 by 12 squares, written as text.

export const SIZE = 12;

// The paint box. Every picture in the house uses these colours, so that they fit
// together, whoever draws them.
export const COLOURS = {
  k: '#1b1626', // black
  d: '#4a4458', // dark grey
  s: '#8c879c', // grey
  w: '#f6f1e4', // white
  c: '#e8cf9f', // cream
  n: '#8a5a3c', // brown
  h: '#5b3a2a', // dark brown
  r: '#d9483b', // red
  o: '#ee8a3a', // orange
  y: '#f7c948', // yellow
  g: '#5fa857', // green
  f: '#2f6b4a', // dark green
  t: '#3fa7a0', // teal
  b: '#4f86d9', // blue
  a: '#a8d5f2', // pale blue
  p: '#8659b5', // purple
  m: '#e58bb0', // pink
};

/** Reads a picture file: an optional "by:" line and 12 rows of 12 characters. */
export function readPicture(text) {
  const mistakes = [];
  const rows = [];
  let by = '';
  text.replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => {
    const line = i + 1;
    const row = raw.trimEnd();
    const maker = /^by:\s*(.*)$/i.exec(row);
    if (maker) {
      by = maker[1];
      if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(by)) mistakes.push({ line, message: '"by:" takes one GitHub user name, without the @.' });
      return;
    }
    if (!row) return;
    if (row.length !== SIZE) mistakes.push({ line, message: `This row has ${row.length} characters. It needs ${SIZE}.` });
    for (const letter of new Set(row)) if (letter !== '.' && !COLOURS[letter]) mistakes.push({ line, message: `"${letter}" is not in the paint box. Use "." for see-through and ${Object.keys(COLOURS).join(' ')} for colours.` });
    rows.push(row);
  });
  if (rows.length !== SIZE) mistakes.push({ line: 0, message: `A picture has ${SIZE} rows. This one has ${rows.length}.` });
  return { picture: { by, rows }, mistakes };
}
