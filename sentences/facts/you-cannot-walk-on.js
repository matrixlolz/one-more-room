export default {
  say: 'you (cannot|can\'t|can not) walk on {thing}',
  example: 'You cannot walk on water.',
  means: 'It stops you, but things can still be pushed onto it.',
  shows: { things: ['w = water', 'c = crate'], extra: ['Crates can be pushed.'], map: ['@cw.>'], moves: 'RR', after: ['.@?.>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('stops you');
  },
};
