/**
 * Runs Vitest. Usage: tsx scripts/test.ts [--sandbox] [vitest arguments]
 *
 * On Windows, terminals such as VS Code's may report the folder as c:\ instead of
 * C:\. Vitest then loads itself twice and every test file fails, so the path is
 * normalised first.
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url)).replace(/^[a-z]:/, (drive) => drive.toUpperCase())
const args = process.argv.slice(2)
const { status } = spawnSync(
  process.execPath,
  ['node_modules/vitest/vitest.mjs', 'run', ...args.filter((a) => a !== '--sandbox')],
  { cwd: root, stdio: 'inherit', env: { ...process.env, ...(args.includes('--sandbox') ? { SANDBOX_TESTS: '1' } : {}) } },
)
process.exit(status ?? 1)
