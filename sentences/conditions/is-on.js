export default {
  say: '{thing} (is|are) on {other}',
  example: 'The exit is only open while a crate is on a plate.',
  means: 'One is enough.',
  shows: { things: ['c = crate', 'p = plate'], extra: ['Crates can be pushed.'], map: ['@cp.p', '....>'], moves: 'RDRRR', after: 'won' },

  holds: (world, { thing, other }) => world.every(thing).some(({ square }) => world.has(square, other)),
};
