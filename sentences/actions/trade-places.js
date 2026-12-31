export default {
  say: '{thing} and {other} trade places',
  example: 'Every 3 steps, spikes and flowers trade places.',
  means: 'Every one of the first becomes the second, and the other way round, all at once.',
  shows: { things: ['s = spike', 'f = flower'], rule: 'After every step, spikes and flowers trade places.', map: ['@.sf>'], moves: 'R', after: ['.@fs>'] },

  act(world, { thing, other }) {
    const ones = world.every(thing);
    const others = world.every(other);
    for (const found of ones) world.change(found.thing, other);
    for (const found of others) world.change(found.thing, thing);
  },
};
