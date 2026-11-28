// Starts the API for E2E. With E2E_RESET_DB=true it first wipes and re-seeds the test database,
// after the fake LLM is up so the seed's knowledge index gets embeddings.
const { execSync, spawn } = require('node:child_process');
const path = require('node:path');
const { Client } = require('pg');

const backend = path.resolve(__dirname, '../../backend');

async function waitFor(url, timeoutMs = 30000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function resetDatabase() {
  const url = new URL(process.env.DATABASE_URL);
  // Guard: this drops every table, so only ever run it against a *_test database.
  if (!url.pathname.endsWith('_test')) {
    throw new Error(`Refusing to reset "${url.pathname.slice(1)}": the E2E database name must end with _test`);
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  await client.end();
  execSync('npx prisma migrate deploy', { cwd: backend, stdio: 'inherit' });
  execSync('npm run seed', { cwd: backend, stdio: 'inherit' });
}

(async () => {
  if (process.env.E2E_RESET_DB === 'true') {
    if (process.env.LLM_BASE_URL) await waitFor(process.env.LLM_BASE_URL.replace(/\/v1$/, '/health'));
    await resetDatabase();
  }
  const server = spawn('node', ['src/server.js'], { cwd: backend, stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
  server.on('exit', (code) => process.exit(code ?? 0));
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
