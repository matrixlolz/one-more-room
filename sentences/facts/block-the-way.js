export default {
  say: '{thing} (block|blocks) the way',
  example: 'Fences block the way.',
  means: 'Nothing can enter a square with one of these on it.',
  shows: { things: ['f = fence'], map: ['@.f.>'], moves: 'RR', after: ['.@f.>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('solid');
  },
};
