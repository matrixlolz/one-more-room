export default {
  say: 'you (cannot|can\'t|can not) walk {direction}',
  example: 'You cannot walk left.',
  means: 'That key does nothing in this room.',
  shows: { map: ['.@.>'], moves: 'LLR', after: ['..@>'] },

  set(room, { direction }) {
    room.banned.add(direction);
  },
};
