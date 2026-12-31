export default {
  say: 'the exit is shut',
  example: 'The exit is shut.',
  means: 'It stays shut until another rule says "the exit opens".',
  shows: { map: ['@>'], moves: 'R', after: ['@>'] },

  set(room) {
    room.exitShut = true;
  },
};
