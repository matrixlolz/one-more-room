export default {
  say: '{thing} (chase|chases) you',
  example: 'Geese chase you.',
  means: 'One step closer every turn, along the longer way first. Walls stop it.',
  shows: { things: ['g = goose'], map: ['g...@.>'], moves: 'R', after: ['.g...@>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('walks');
    room.movers.push({
      kind: thing,
      move(world, one) {
        const here = world.where(one);
        const across = (world.you % room.wide) - (here % room.wide);
        const down = Math.floor(world.you / room.wide) - Math.floor(here / room.wide);
        const ways = [
          { far: Math.abs(across), dir: across > 0 ? 'R' : 'L' },
          { far: Math.abs(down), dir: down > 0 ? 'D' : 'U' },
        ].filter(({ far }) => far > 0).sort((a, b) => b.far - a.far);
        for (const { dir } of ways) {
          if (world.blockers(world.next(here, dir), one).length) continue;
          world.walk(one, dir);
          return;
        }
      },
    });
  },
};
