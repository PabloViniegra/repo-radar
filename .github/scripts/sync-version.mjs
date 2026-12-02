import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SEMVER_RE = /^v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?)$/

const rawVersion = process.argv[2]

if (!rawVersion) {
  console.error('Usage: node .github/scripts/sync-version.mjs <version>')
  process.exit(1)
}

const match = SEMVER_RE.exec(rawVersion)

if (!match) {
  console.error(`Invalid SemVer version: ${rawVersion}`)
  process.exit(1)
}

const version = match[1]
const root = process.cwd()

function updateJsonVersion(relativePath) {
  const filePath = resolve(root, relativePath)
  const content = readFileSync(filePath, 'utf8')
  const updated = content.replace(/"version"\s*:\s*"[^"]+"/, `"version": "${version}"`)

  if (updated === content && !content.includes(`"version": "${version}"`)) {
    throw new Error(`Could not find "version" field in ${relativePath}`)
  }

  writeFileSync(filePath, updated, 'utf8')
}

function updateCargoVersion(relativePath) {
  const filePath = resolve(root, relativePath)
  const content = readFileSync(filePath, 'utf8')

  const updated = content.replace(
    /(\[package\][\s\S]*?\nversion\s*=\s*")[^"]+(")/,
    `$1${version}$2`,
  )

  if (updated === content && !content.includes(`version = "${version}"`)) {
    throw new Error(`Could not find [package] version field in ${relativePath}`)
  }

  writeFileSync(filePath, updated, 'utf8')
}

for (const jsonFile of ['package.json', 'src-tauri/tauri.conf.json']) {
  updateJsonVersion(jsonFile)
}

updateCargoVersion('src-tauri/Cargo.toml')

console.log(`Synchronized version to ${version}`)
