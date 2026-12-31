// Judge worker: tries every way through a room without holding up the page.
import sentences from '../sentences/index.js';
import { judge } from './judge.js';

addEventListener('message', ({ data: { text, ticket } }) => {
  const { problems, notes, shortest, seen, sure } = judge(text, sentences, { effort: { most: 60000, milliseconds: 6000 } });
  postMessage({ ticket, problems, notes, shortest, seen, sure });
});
