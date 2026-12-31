import { OPPOSITE } from '../../src/words.js';

export default {
  say: '{thing} (mirror|mirrors) your steps',
  example: 'The twin mirrors your steps.',
  means: 'You go left, it goes right. You go up, it goes down. It can push things.',
  shows: { things: ['t = twin'], map: ['@....', '....t', '....>'], moves: 'R', after: ['.@...', '...t.', '....>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('walks');
    room.movers.push({ kind: thing, move: (world, one, dir) => world.walk(one, OPPOSITE[dir]) });
  },
};
