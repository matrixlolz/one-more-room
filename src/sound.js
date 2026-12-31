// Sound: short notes, made on the spot. There are no sound files.
import { memory } from './dom.js';

let audio = null;
export let soundOn = memory.read().sound ?? true;

export function setSound(on) {
  soundOn = on;
  memory.write({ sound: on });
}

function note(pitch, start, length, { type = 'triangle', loud = 0.08, slide = 0 } = {}) {
  const from = audio.currentTime + start;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.type = type;
  tone.frequency.setValueAtTime(pitch, from);
  if (slide) tone.frequency.exponentialRampToValueAtTime(Math.max(40, pitch + slide), from + length);
  volume.gain.setValueAtTime(loud, from);
  volume.gain.exponentialRampToValueAtTime(0.0001, from + length);
  tone.connect(volume).connect(audio.destination);
  tone.start(from);
  tone.stop(from + length);
}

const TUNES = {
  step: () => note(190 + Math.random() * 30, 0, 0.05, { loud: 0.03 }),
  bump: () => note(90, 0, 0.07, { loud: 0.05 }),
  pushed: () => note(130, 0, 0.09, { type: 'square', loud: 0.025, slide: -40 }),
  gone: () => note(420, 0, 0.14, { slide: -260, loud: 0.05 }),
  changed: () => note(330, 0, 0.1, { slide: 120, loud: 0.05 }),
  jump: () => note(300, 0, 0.2, { slide: 500, loud: 0.05 }),
  'picked up': () => { note(660, 0, 0.08); note(880, 0.06, 0.12); },
  opened: () => { note(440, 0, 0.08); note(660, 0.07, 0.14); },
  'exit opens': () => { note(523, 0, 0.12); note(659, 0.09, 0.12); note(784, 0.18, 0.22); },
  won: () => [523, 659, 784, 1047].forEach((pitch, i) => note(pitch, i * 0.1, 0.3)),
  lost: () => { note(220, 0, 0.2, { slide: -80 }); note(150, 0.16, 0.35, { slide: -70 }); },
};

/** Plays the most telling sound of a turn. */
export function play(names) {
  if (!soundOn) return;
  const first = ['won', 'lost', 'exit opens', 'opened', 'picked up', 'jump', 'gone', 'changed', 'pushed', 'step', 'bump'].find((name) => names.includes(name));
  if (!first) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    TUNES[first]();
  } catch { /* no sound here; the game goes on */ }
}
