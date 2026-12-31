export default {
  say: '{thing} (open|opens) {other}',
  example: 'Keys open gates.',
  means: 'Gates block the way. Walk into one with a key, and both the key and the gate are gone.',
  shows: { things: ['k = key', 'g = gate'], extra: ['You can carry keys.'], map: ['@kg.>'], moves: 'RR', after: ['..@.>'] },

  set(room, { thing, other }) {
    room.traits.get(other).add('solid');
    room.keys.push({ key: thing, opens: other });
  },
};
