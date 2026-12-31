export default {
  say: '{thing} (slide|slides) until something stops (them|it)',
  example: 'Barrels slide until something stops them.',
  means: 'One push sends it on and on. This also makes it a thing that can be pushed.',
  shows: { things: ['b = barrel'], map: ['@b...#>'], moves: 'R', after: ['.@..b#>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('pushable').add('slides');
  },
};
