import { spawnSync } from 'node:child_process'
const result = spawnSync(
  process.execPath,
  [
    '--test',
    '--test-concurrency=1',
    'tests/api.test.js',
    'tests/print.test.js',
    'tests/models.test.js',
  ],
  { stdio: 'inherit', env: { ...process.env, RUN_REAL_MONGO: '1' } },
)
process.exitCode = result.status ?? 1
