import { execSync } from 'node:child_process'
import { existsSync } from 'node:fs'

// Skipped silently where there is no Git repository (e.g. a downloaded archive).
if (existsSync('.git')) {
  execSync('git config core.hooksPath .githooks', { stdio: 'inherit' })
}
