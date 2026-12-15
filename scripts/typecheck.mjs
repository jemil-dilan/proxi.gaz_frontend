import { spawnSync } from 'node:child_process';

const projects = [
  'packages/api',
  'packages/ui',
  'packages/i18n',
  'apps/client',
  'apps/vendor',
  'apps/admin',
];

let failed = false;
for (const project of projects) {
  const result = spawnSync('npx', ['tsc', '--noEmit', '-p', `${project}/tsconfig.json`], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    console.error(`typecheck failed: ${project}`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
