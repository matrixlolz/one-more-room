// Example: turns the small "shows" sample of a sentence into a room, and a state
// back into map lines. The tests and the phrase book both use it.

export function exampleRoom({ example, shows }) {
  return [
    'title: Example', 'by: nobody', 'story: A small example.',
    '', 'map:', ...shows.map,
    '', 'things:', ...(shows.things ?? []),
    '', 'rules:', ...(shows.extra ?? []), shows.rule ?? example,
  ].join('\n');
}

/** Draws a state with the characters of its room file. "?" is a pile of things. */
export function picture(room, state) {
  const symbolOf = new Map([['', '.'], ['wall', '#'], ['exit', '>']]);
  for (const [symbol, kinds] of room.symbols) symbolOf.set((kinds ?? []).join('+'), symbol);
  const rows = [];
  for (let y = 0; y < room.high; y++) {
    let row = '';
    for (let x = 0; x < room.wide; x++) {
      const square = y * room.wide + x;
      if (square === state.you) row += '@';
      else if (room.void.has(square)) row += ' ';
      else row += symbolOf.get(state.cells[square].map(({ kind }) => kind).join('+')) ?? '?';
    }
    rows.push(row);
  }
  return rows;
}
