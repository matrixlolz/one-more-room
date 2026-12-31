export default {
  say: 'you slide on {thing}',
  example: 'You slide on ice.',
  means: 'Once you are on it, you keep going the same way until you leave it or something stops you.',
  shows: { things: ['i = ice'], map: ['@iii..>'], moves: 'R', after: ['.iii@.>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('slippery');
  },
};
