// House: puts everything the pages need into one place. The local server and the
// build both use it.
import { loadSentences, loadTexts } from './load.js';
import { readRoom } from '../src/read.js';
import { readPicture } from '../src/pictures.js';
import { drawHouse } from '../src/house.js';

/** { rooms: [{ id, text }], pictures, makers }, with the easiest rooms first. */
export async function gather() {
  const sentences = await loadSentences();
  const rooms = [];
  const broken = [];
  for (const { id, file, text } of await loadTexts('rooms/')) {
    const { room, mistakes } = readRoom(text, sentences, id);
    if (room) rooms.push({ id, text, room });
    else broken.push({ id, file, text, mistakes });
  }
  rooms.sort((a, b) => a.room.solution.length - b.room.solution.length || a.id.localeCompare(b.id));
  const pictures = {};
  const makers = {};
  for (const { id, text } of await loadTexts('pictures/')) {
    const { picture, mistakes } = readPicture(text);
    if (mistakes.length) continue;
    pictures[id] = { rows: picture.rows };
    makers[id] = picture.by;
  }
  return {
    data: { rooms: rooms.map(({ id, text }) => ({ id, text })), pictures, makers },
    svg: drawHouse(rooms.map(({ room }) => room)),
    broken,
  };
}
