import { spawnSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Single-domain deployment build: all three PWAs in one output directory.
 *
 *   dist-combined/            client PWA  (base '/')
 *   dist-combined/vendor/     vendor PWA  (base '/vendor/')
 *   dist-combined/admin/      admin PWA   (base '/admin/')
 *
 * Each app builds with its own Vite `base` so asset URLs, the PWA service
 * worker scope and the manifest stay correct under the sub-path. Used by the
 * one-project Vercel setup (see docs/deploy.md).
 */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist-combined');

const apps = [
  { name: 'client', base: '/' },
  { name: 'vendor', base: '/vendor/' },
  { name: 'admin', base: '/admin/' },
];

rmSync(out, { recursive: true, force: true });

for (const app of apps) {
  const result = spawnSync('npm', ['run', 'build', '-w', `apps/${app.name}`], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    cwd: root,
    env: { ...process.env, VITE_BASE: app.base },
  });
  if (result.status !== 0) {
    console.error(`build-combined failed: apps/${app.name}`);
    process.exit(1);
  }
  cpSync(join(root, `apps/${app.name}/dist`), app.base === '/' ? out : join(out, app.name), {
    recursive: true,
  });
}

console.log(`build-combined OK -> ${out}`);
