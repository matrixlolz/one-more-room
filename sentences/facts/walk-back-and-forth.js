import { OPPOSITE } from '../../src/words.js';

export default {
  say: '{thing} (walk|walks) {direction} and back',
  example: 'Guards walk right and back.',
  means: 'One square a turn. When something is in the way, it turns round and walks back.',
  shows: { things: ['g = guard'], map: ['g..#', '...#', '@..>'], moves: 'RLR', after: ['.g.#', '...#', '.@.>'] },

  set(room, { thing, direction }) {
    room.traits.get(thing).add('walks');
    room.facing.set(thing, direction);
    room.movers.push({
      kind: thing,
      move(world, one) {
        const free = (dir) => !world.blockers(world.next(world.where(one), dir), one).length;
        const dir = free(one.dir) ? one.dir : OPPOSITE[one.dir];
        world.turn(one, dir);
        if (free(dir)) world.walk(one, dir);
      },
    });
  },
};
