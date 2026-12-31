export default {
  say: '{thing} (is|are) next to {other}',
  example: 'When a cat is next to a dog, every cat disappears.',
  means: 'Side by side, or one above the other. Not corner to corner.',
  shows: { things: ['c = cat', 'd = dog'], extra: ['Cats can be pushed.'], map: ['@c.d.>'], moves: 'R', after: ['.@.d.>'] },

  holds: (world, { thing, other }) => world.every(thing).some(({ square }) =>
    ['U', 'D', 'L', 'R'].some((dir) => {
      const there = world.next(square, dir);
      return there >= 0 && world.has(there, other);
    })),
};
