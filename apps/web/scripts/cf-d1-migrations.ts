import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { loadEnv } from './load-env.ts';

const appRoot = fileURLToPath(new URL('..', import.meta.url));
const local = process.argv.includes('--local');

loadEnv(local ? 'development' : 'production');

const databaseId = process.env.D1_DATABASE_ID?.trim();
if (!databaseId) {
  console.error(
    `Missing D1_DATABASE_ID. Add it to apps/web/.env or apps/web/.env.${local ? 'development' : 'production'}, or export it.`,
  );
  process.exit(1);
}

const args = ['d1', 'migrations', 'apply', databaseId, '--dir', 'drizzle/d1'];
if (local) {
  args.push('--local');
}

const cf = process.platform === 'win32' ? 'cf.cmd' : 'cf';
const result = spawnSync(cf, args, {
  cwd: appRoot,
  env: process.env,
  shell: process.platform === 'win32',
  stdio: 'inherit',
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
