// Serve: opens the house on your own computer. Nothing to install.
//
//   node tools/serve.js        then open http://localhost:8000
//
// Rooms and pictures are read again on every request, so reload the page to see
// what you have changed.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { HOME, sentenceIndex } from './load.js';
import { gather } from './house.js';

const port = Number(process.env.PORT ?? 8000);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain' };

const made = {
  '/house.json': async () => {
    const { data, broken } = await gather();
    for (const { file, mistakes } of broken) for (const { line, message } of mistakes) console.log(`${file}${line ? ` line ${line}` : ''}: ${message}`);
    return JSON.stringify(data);
  },
  '/house.svg': async () => (await gather()).svg,
  '/sentences/index.js': sentenceIndex,
};

const server = createServer(async (request, response) => {
  let path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try {
    if (/\/\.|\\/.test(path)) throw new Error('hidden');
    const body = made[path] ? await made[path]() : await readFile(new URL(`.${path}`, HOME));
    response.writeHead(200, { 'content-type': `${TYPES[extname(path)] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' });
    response.end('Nothing here.');
  }
});
server.on('error', (error) => {
  console.log(error.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: PORT=${port + 1} npm start` : error.message);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => console.log(`The house is open at http://localhost:${port}\nYour room is at http://localhost:${port}/#/room/<its file name without .txt>\nPress Ctrl+C to close it.`));
