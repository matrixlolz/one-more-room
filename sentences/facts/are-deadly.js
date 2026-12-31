export default {
  say: '{thing} (are|is) deadly',
  example: 'Thorns are deadly.',
  means: 'You lose when you share a square with one.',
  shows: { things: ['t = thorn'], map: ['@t.>'], moves: 'R', after: 'lost' },

  set(room, { thing }) {
    room.traits.get(thing).add('deadly');
  },
};
