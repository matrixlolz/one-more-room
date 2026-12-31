export default {
  say: 'you carry {number} {thing}',
  example: 'The exit stays shut until you carry 2 spoons.',
  means: 'That many, or more.',
  shows: { things: ['s = spoon'], extra: ['You can carry spoons.'], map: ['@ss>'], moves: 'RRR', after: 'won' },

  holds: (world, { thing, number }) => (world.state.bag[thing] ?? 0) >= number,
};
