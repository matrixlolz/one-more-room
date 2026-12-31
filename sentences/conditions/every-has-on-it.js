export default {
  say: 'every {thing} has {other} on it',
  example: 'The exit stays shut until every plate has a crate on it.',
  means: 'True when each one of the first kind shares its square with one of the second kind.',
  shows: { things: ['c = crate', 'p = plate'], extra: ['Crates can be pushed.'], map: ['@cp.', '...>'], moves: 'RDRR', after: 'won' },

  holds: (world, { thing, other }) => {
    const all = world.every(thing);
    return all.length > 0 && all.every(({ square }) => world.has(square, other));
  },
};
