import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  ['frontend/index.html.br', 'frontend/index.html'],
  ['frontend/assets/app.js.br', 'frontend/assets/app.js'],
  ['frontend/assets/app.css.br', 'frontend/assets/app.css'],
  ['frontend/assets/specular.js.br', 'frontend/assets/specular.js'],
  ['frontend/assets/entry.js.br', 'frontend/assets/entry.js'],
  ['frontend/assets/native-bridge.js.br', 'frontend/assets/native-bridge.js'],
  ['src-tauri/icons/32x32.png.br', 'src-tauri/icons/32x32.png'],
  ['src-tauri/icons/64x64.png.br', 'src-tauri/icons/64x64.png'],
  ['src-tauri/icons/128x128.png.br', 'src-tauri/icons/128x128.png'],
  ['src-tauri/icons/128x128@2x.png.br', 'src-tauri/icons/128x128@2x.png'],
  ['src-tauri/icons/256x256.png.br', 'src-tauri/icons/256x256.png'],
  ['src-tauri/icons/512x512.png.br', 'src-tauri/icons/512x512.png'],
  ['src-tauri/icons/icon.ico.br', 'src-tauri/icons/icon.ico'],
];

for (const [source, destination] of files) {
  const packed = await readFile(resolve(root, source));
  const output = brotliDecompressSync(packed);
  await writeFile(resolve(root, destination), output);
  process.stdout.write(`Restored ${destination} (${output.length} bytes)\n`);
}
