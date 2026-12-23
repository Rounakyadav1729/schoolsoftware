// Copies the PrimeReact theme folders into /public/themes so the light/dark switch
// can swap a <link> tag at runtime (the official PrimeReact approach).
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const themes = ['lara-light-indigo', 'lara-dark-indigo'];

for (const theme of themes) {
  const from = resolve(root, 'node_modules/primereact/resources/themes', theme);
  const to = resolve(root, 'public/themes', theme);
  if (!existsSync(from)) {
    console.warn(`[copy-themes] ${from} not found - run "npm install" first.`);
    continue;
  }
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  console.log(`[copy-themes] copied ${theme}`);
}
