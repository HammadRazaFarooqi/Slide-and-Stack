import { Buffer } from "node:buffer";
import sharp from "sharp";
import fs from "node:fs";
for (const dir of ["assets", "store"]) fs.mkdirSync(dir, { recursive: true });
const colors = ["#20E3D0", "#FFB82E", "#F24FA6", "#4582FF", "#A6E33C"];
function tile(x, y, s, c) {
  return `<g transform="translate(${x} ${y}) scale(${s / 64})"><rect x="1" y="3" width="61" height="60" rx="7" fill="#160e21"/><rect x="1" y="1" width="61" height="59" rx="6" fill="${c}"/><path d="M4 5L11 11H52L59 4Z" fill="white" opacity=".47"/><path d="M4 6L11 12V47L4 55Z" fill="white" opacity=".22"/><path d="M59 6L52 12V47L59 55Z" fill="#24132f" opacity=".24"/><path d="M4 56L12 48H52L59 56Z" fill="#24132f" opacity=".36"/><path d="M13 13H48L32 23H13Z" fill="white" opacity=".16"/><path d="M7 7H27" stroke="white" stroke-width="2" opacity=".88"/></g>`;
}
const svg = (w, h, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  );
async function png(name, w, h, body) {
  await sharp(svg(w, h, body))
    .png()
    .toFile(name);
}
for (let i = 0; i < 5; i++)
  await png(
    "assets/tile" + (i + 1) + ".png",
    64,
    64,
    tile(0, 0, 64, colors[i]),
  );
function mark(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect width="264" height="82" rx="14" fill="#150e20"/><rect x="8" y="9" width="57" height="61" rx="6" fill="#322441"/><path d="M15 32h31m-24 11h29" stroke="#a4ffe4" stroke-width="4" stroke-linecap="round"/>${[0, 1, 2].map((i) => tile(68 + 63 * i, 9, 62, colors[0])).join("")}</g>`;
}
await png(
  "assets/icon.png",
  512,
  512,
  '<rect width="512" height="512" fill="#21172F"/>' + mark(28, 184, 1.73),
);
await png("assets/adaptive.png", 512, 512, mark(105, 209, 1.14));
await png("assets/mark.png", 528, 164, mark(0, 0, 2));
const text = (x, y, size, str, color) =>
  `<text x="${x}" y="${y}" font-family="Arial" font-size="${size}" font-weight="bold" fill="${color}">${str}</text>`;
await png(
  "store/feature.png",
  1024,
  500,
  '<rect width="1024" height="500" fill="#21172F"/>' +
    text(56, 145, 36, "SLIDE &amp; STACK", "#a4ffe4") +
    text(52, 259, 83, "Slide a Row.", "#fff7ee") +
    text(52, 345, 83, "Make Room.", "#fff7ee") +
    Array.from({ length: 5 }, (_, r) =>
      Array.from({ length: 5 }, (_, c) =>
        r === 2
          ? ""
          : (c + r) % 3
            ? tile(610 + c * 70, 64 + r * 70, 69, colors[(r + c) % 5])
            : `<rect x="${610 + c * 70}" y="${64 + r * 70}" width="65" height="65" rx="6" fill="#322441"/>`,
      ).join(""),
    ).join("") +
    mark(622, 202, 1.21),
);
const cues = {
  place: [480, 720],
  invalid: [170, 125],
  slide: [380, 490, 620],
  clear: [523, 659, 784],
  combo: [523, 659, 784, 1046],
  over: [392, 330, 262],
  music: [
    262, 392, 330, 440, 294, 392, 330, 349, 262, 392, 330, 440, 294, 349, 330,
    262,
  ],
};
for (const [name, notes] of Object.entries(cues)) {
  const music = name === "music",
    rate = 22050,
    beat = music ? 0.72 : 0.075,
    len = Math.floor(rate * beat * notes.length),
    buf = Buffer.alloc(44 + len * 2);
  buf.write("RIFF");
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(len * 2, 40);
  for (let i = 0; i < len; i++) {
    const t = i / rate,
      phase = t % beat,
      f = notes[Math.floor(t / beat)],
      env =
        Math.min(1, phase / 0.008) *
        Math.exp(-phase / (beat * 0.28)) *
        Math.min(1, (beat - phase) / 0.012);
    buf.writeInt16LE(
      Math.round(
        8500 *
          env *
          (Math.sin(2 * Math.PI * f * phase) +
            0.16 * Math.sin(4 * Math.PI * f * phase)),
      ),
      44 + i * 2,
    );
  }
  fs.writeFileSync("assets/" + name + ".wav", buf);
}
