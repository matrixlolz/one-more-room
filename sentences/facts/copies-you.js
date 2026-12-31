export default {
  say: '{thing} (copy|copies) your steps',
  example: 'The shadow copies your steps.',
  means: 'It moves the way you press, even when a wall stops you. It can push things.',
  shows: { things: ['s = shadow'], map: ['@..#', 's..>'], moves: 'RRR', after: ['..@#', '..s>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('walks').add('copies you');
    room.movers.push({ kind: thing, move: (world, one, dir) => world.walk(one, dir) });
  },
};
