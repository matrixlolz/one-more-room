export default {
  say: '{thing} can be pushed',
  example: 'Chairs can be pushed.',
  means: 'Walk into one and it moves one square, if there is room behind it.',
  shows: { things: ['c = chair'], map: ['@c..>'], moves: 'R', after: ['.@c.>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('pushable');
  },
};
