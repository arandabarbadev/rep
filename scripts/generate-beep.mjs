// Genera assets/sounds/beep.wav POR CÓDIGO (nada binario descargado):
// doble campanada de 880 Hz con caída exponencial — el aviso opcional del
// temporizador. WAV PCM 16 bits mono 44100 Hz, ~0,36 s (~32 KB).
// Uso: node scripts/generate-beep.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets', 'sounds', 'beep.wav');

const RATE = 44100;
const FREQ = 880;

// [inicio, duración] de cada campanada, en segundos.
const BURSTS = [
  [0.0, 0.14],
  [0.22, 0.14],
];
const TOTAL_SEC = 0.36;

const samples = Math.round(TOTAL_SEC * RATE);
const pcm = Buffer.alloc(samples * 2);

for (let i = 0; i < samples; i++) {
  const t = i / RATE;
  const burst = BURSTS.find(([start, len]) => t >= start && t < start + len);
  let amp = 0;
  if (burst) {
    const [start, len] = burst;
    // Caída exponencial: golpe seco, sin cola — silencioso con la música encima.
    const decay = Math.exp(-18 * (t - start) / len);
    amp = 0.6 * decay * Math.sin(2 * Math.PI * FREQ * t);
  }
  pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(amp * 32767))), i * 2);
}

// Cabecera RIFF/WAVE estándar.
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);        // tamaño del bloque fmt
header.writeUInt16LE(1, 20);         // PCM
header.writeUInt16LE(1, 22);         // mono
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28);  // bytes por segundo
header.writeUInt16LE(2, 32);         // alineación de bloque
header.writeUInt16LE(16, 34);        // bits por muestra
header.write('data', 36);
header.writeUInt32LE(pcm.length, 40);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.concat([header, pcm]));
console.log(`beep.wav generado: ${OUT} (${(44 + pcm.length)} bytes, ${TOTAL_SEC} s)`);
