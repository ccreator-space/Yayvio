import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
for (const [source, target] of [
  ['app/icon-store-512.png', 'logo.png'],
  ['app/favicon.svg', 'favicon.svg'],
  ['app/favicon.ico', 'favicon.ico'],
  ['app/apple-touch-icon.png', 'apple-touch-icon.png'],
]) {
  await copyFile(new URL(`assets/brand/v1/${source}`, root), new URL(`public/${target}`, root));
}
console.log(`Synced Yayvio application icons to ${fileURLToPath(new URL('public/', root))}`);
