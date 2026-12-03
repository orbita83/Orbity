// Gera o som de coleta de estrelas (assets/sounds/coin.wav): três notas curtas e brilhantes, como uma
// moeda. O som é sintetizado aqui, sem amostras de terceiros (sem licença a respeitar). Rodar de novo só
// quando o som mudar: `node scripts/generate-coin-sound.mjs`.
import { Buffer } from "node:buffer";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SAMPLE_RATE = 22050;
const DURATION_S = 0.5;
// Mi6, Lá6 e Mi7, com 60 ms entre as notas.
const NOTES = [
  { frequency: 1318.5, start: 0 },
  { frequency: 1760, start: 0.06 },
  { frequency: 2637, start: 0.12 },
];
const PEAK = 0.32;
const DECAY_S = 0.09;

const triangle = (phase) => 1 - 4 * Math.abs(Math.round(phase - 0.25) - (phase - 0.25));

const length = Math.round(SAMPLE_RATE * DURATION_S);
const samples = new Float32Array(length);
for (const note of NOTES) {
  const first = Math.round(note.start * SAMPLE_RATE);
  for (let index = first; index < length; index += 1) {
    const t = (index - first) / SAMPLE_RATE;
    // Ataque de 4 ms e decaimento exponencial, para não estalar.
    const envelope = Math.min(1, t / 0.004) * Math.exp(-t / DECAY_S);
    samples[index] += PEAK * envelope * triangle((note.frequency * t) % 1);
  }
}

const data = Buffer.alloc(length * 2);
for (let index = 0; index < length; index += 1) {
  const value = Math.max(-1, Math.min(1, samples[index]));
  data.writeInt16LE(Math.round(value * 32767), index * 2);
}

const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + data.length, 4);
header.write("WAVE", 8);
header.write("fmt ", 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(SAMPLE_RATE, 24);
header.writeUInt32LE(SAMPLE_RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(data.length, 40);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "assets", "sounds", "coin.wav");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, Buffer.concat([header, data]));
console.log(`Som de coleta gerado em ${target}.`);
