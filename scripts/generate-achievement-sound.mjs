// Gera o som de conquista desbloqueada (assets/sounds/achievement.wav): uma fanfarra suave em Ré maior,
// três notas subindo e a oitava sustentada. O som é sintetizado aqui, sem amostras de terceiros (sem
// licença a respeitar). Rodar de novo só quando o som mudar: `node scripts/generate-achievement-sound.mjs`.
import { Buffer } from "node:buffer";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SAMPLE_RATE = 22050;
const DURATION_S = 0.9;
// Ré5, Fá#5, Lá5 e Ré6, com 90 ms entre as notas. A última dura mais, para soar como chegada.
const NOTES = [
  { frequency: 587.33, start: 0, decay: 0.14 },
  { frequency: 739.99, start: 0.09, decay: 0.14 },
  { frequency: 880, start: 0.18, decay: 0.14 },
  { frequency: 1174.66, start: 0.27, decay: 0.22 },
];
const PEAK = 0.22;
const ATTACK_S = 0.008;
const RELEASE_S = 0.05;

const triangle = (phase) => 1 - 4 * Math.abs(Math.round(phase - 0.25) - (phase - 0.25));

const length = Math.round(SAMPLE_RATE * DURATION_S);
const samples = new Float32Array(length);
for (const note of NOTES) {
  const first = Math.round(note.start * SAMPLE_RATE);
  for (let index = first; index < length; index += 1) {
    const t = (index - first) / SAMPLE_RATE;
    // Ataque curto e decaimento exponencial; o fim do arquivo vai a zero, para não estalar.
    const release = Math.min(1, (length - 1 - index) / (RELEASE_S * SAMPLE_RATE));
    const envelope = Math.min(1, t / ATTACK_S) * Math.exp(-t / note.decay) * release;
    // Senoide com um pouco de triangular: mais redondo que a moeda.
    const phase = (note.frequency * t) % 1;
    samples[index] += PEAK * envelope * (0.7 * Math.sin(2 * Math.PI * phase) + 0.3 * triangle(phase));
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
const target = join(root, "assets", "sounds", "achievement.wav");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, Buffer.concat([header, data]));
console.log(`Som de conquista gerado em ${target}.`);
