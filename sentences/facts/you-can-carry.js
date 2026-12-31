export default {
  say: 'you can carry {thing}',
  example: 'You can carry keys.',
  means: 'You pick one up by walking onto it.',
  shows: { things: ['k = key'], map: ['@k.>'], moves: 'RR', after: ['..@>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('carried');
  },
};
