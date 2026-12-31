export default {
  say: '{thing} (slide|slides) {direction}',
  example: 'When you step on a lever, every crate slides left.',
  means: 'Each one keeps going until something stops it.',
  shows: { things: ['l = lever', 'c = crate'], extra: ['Crates can be pushed.'], map: ['@l..#', '..c.#', '....>'], moves: 'R', after: ['.@..#', 'c...#', '....>'] },

  act(world, { thing, direction }) {
    const all = world.every(thing);
    if (direction === 'R' || direction === 'D') all.reverse();
    for (const found of all) world.slide(found.thing, direction);
  },
};
