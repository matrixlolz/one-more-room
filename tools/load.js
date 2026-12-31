// Load: reads the sentences, rooms and pictures from their folders.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const HOME = new URL('../', import.meta.url);
export const PARTS = ['facts', 'events', 'conditions', 'actions'];

export const filesIn = async (folder, ending) =>
  (await readdir(new URL(folder, HOME))).filter((name) => name.endsWith(ending) && !name.startsWith('.')).sort();

/** { facts: [...], events: [...], conditions: [...], actions: [...] } */
export async function loadSentences() {
  const sentences = {};
  for (const part of PARTS) {
    sentences[part] = [];
    for (const file of await filesIn(`sentences/${part}/`, '.js')) {
      const { default: sentence } = await import(new URL(`sentences/${part}/${file}`, HOME));
      sentences[part].push({ ...sentence, file: `sentences/${part}/${file}` });
    }
  }
  return sentences;
}

/** [{ id, file, text }] */
export async function loadTexts(folder) {
  return Promise.all((await filesIn(folder, '.txt')).map(async (name) => ({
    id: name.slice(0, -4),
    file: `${folder}${name}`,
    text: await readFile(new URL(folder + name, HOME), 'utf8'),
  })));
}

/** The browser cannot look into folders, so it gets this list instead. */
export async function sentenceIndex() {
  let code = '// Made by tools/load.js from the files in this folder. Do not edit.\n';
  const lists = [];
  for (const part of PARTS) {
    const names = [];
    for (const file of await filesIn(`sentences/${part}/`, '.js')) {
      const name = `${part}_${names.length}`;
      names.push(name);
      code += `import ${name} from './${part}/${file}';\n`;
    }
    lists.push(`  ${part}: [${names.join(', ')}],`);
  }
  return `${code}\nexport default {\n${lists.join('\n')}\n};\n`;
}

export const pathOf = (url) => fileURLToPath(url);
