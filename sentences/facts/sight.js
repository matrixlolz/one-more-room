export default {
  say: 'you can only see {number} (step|steps) away',
  example: 'You can only see 2 steps away.',
  means: 'The rest of the room is dark. This changes what you see, not what happens.',
  shows: { map: ['@..>'], moves: 'R', after: ['.@.>'] },

  set(room, { number }) {
    room.sight = Math.max(1, number);
  },
};
