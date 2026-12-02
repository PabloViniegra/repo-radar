import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [assetsDir, repo, tag, version, output] = process.argv.slice(2)

if (!output) {
  console.error('Usage: node .github/scripts/updater-manifest.mjs <assets-dir> <owner/repo> <tag> <version> <output>')
  process.exit(1)
}

const PLATFORMS = {
  'linux-x86_64': (name) => name.endsWith('.AppImage'),
  'linux-x86_64-deb': (name) => name.endsWith('_amd64.deb'),
  'linux-x86_64-rpm': (name) => name.endsWith('.x86_64.rpm'),
  'darwin-aarch64': (name) => name.endsWith('_aarch64.app.tar.gz'),
  'darwin-x86_64': (name) => name.endsWith('_x86_64.app.tar.gz'),
  'windows-x86_64': (name) => name.endsWith('-setup.exe'),
}

const files = readdirSync(assetsDir)
const platforms = {}

for (const [platform, matches] of Object.entries(PLATFORMS)) {
  const bundle = files.find(matches)

  if (!bundle || !files.includes(`${bundle}.sig`)) {
    console.error(`Missing signed updater bundle for ${platform}`)
    process.exit(1)
  }

  platforms[platform] = {
    signature: readFileSync(join(assetsDir, `${bundle}.sig`), 'utf8').trim(),
    url: `https://github.com/${repo}/releases/download/${tag}/${encodeURIComponent(bundle)}`,
  }
}

writeFileSync(output, `${JSON.stringify({ version, pub_date: new Date().toISOString(), platforms }, null, 2)}\n`)

console.log(`Wrote updater manifest for ${version}`)
