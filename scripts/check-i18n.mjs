import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// FE-S0-T05: FR is the source of truth; EN must carry every key.
const here = dirname(fileURLToPath(import.meta.url));
const i18nSrc = join(here, '..', 'packages', 'i18n', 'src');

function keysOf(file) {
  const source = readFileSync(join(i18nSrc, file), 'utf8');
  return new Set([...source.matchAll(/^\s*'([^']+)':/gm)].map((m) => m[1]));
}

const frKeys = keysOf('messages.fr.ts');
const enKeys = keysOf('messages.en.ts');

const missingInEn = [...frKeys].filter((k) => !enKeys.has(k));
const extraInEn = [...enKeys].filter((k) => !frKeys.has(k));

if (missingInEn.length > 0 || extraInEn.length > 0) {
  if (missingInEn.length > 0) console.error('Missing in EN:', missingInEn);
  if (extraInEn.length > 0) console.error('Extra in EN:', extraInEn);
  process.exit(1);
}
console.log(`i18n OK — ${frKeys.size} keys in sync`);
