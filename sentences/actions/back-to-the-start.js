export default {
  say: 'you go back to the start',
  example: 'When you step on a trapdoor, you go back to the start.',
  means: 'The room stays as it is. Only you go back.',
  shows: { things: ['t = trapdoor'], map: ['@.t>'], moves: 'RR', after: ['@.t>'] },

  act(world) {
    world.jump(world.room.door);
  },
};
