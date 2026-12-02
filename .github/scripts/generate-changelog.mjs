import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SECTIONS = [
  { key: 'breaking', title: 'Breaking Changes' },
  { key: 'feat', title: 'Features' },
  { key: 'fix', title: 'Bug Fixes' },
  { key: 'perf', title: 'Performance & Refactoring' },
  { key: 'docs', title: 'Documentation' },
  { key: 'other', title: 'Maintenance' },
]

const TYPE_TO_SECTION = new Map([
  ['feat', 'feat'],
  ['fix', 'fix'],
  ['perf', 'perf'],
  ['refactor', 'perf'],
  ['docs', 'docs'],
])

function readArg(flag) {
  const idx = process.argv.indexOf(flag)

  if (idx === -1 || idx + 1 >= process.argv.length) return ''

  return process.argv[idx + 1]
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function extractFromChangelogFile(version) {
  const changelogPath = resolve(process.cwd(), 'CHANGELOG.md')

  if (!existsSync(changelogPath)) return null

  const content = readFileSync(changelogPath, 'utf8')
  const headingRe = new RegExp(`^##\\s+\\[?v?${escapeRegExp(version)}\\]?.*$`, 'm')
  const match = headingRe.exec(content)

  if (!match) return null

  const afterHeading = content.slice(match.index + match[0].length)
  const nextHeading = afterHeading.search(/^##\s+/m)
  const sectionBody = (nextHeading === -1 ? afterHeading : afterHeading.slice(0, nextHeading)).trim()

  return sectionBody || null
}

function findPreviousTag(currentTag) {
  const tagsRaw = git(['tag', '--list', 'v*.*.*', '--sort=-v:refname', '--merged', currentTag])

  if (!tagsRaw) return ''

  const tags = tagsRaw.split('\n').filter(Boolean)

  for (const candidate of tags) {
    if (candidate !== currentTag) return candidate
  }

  return ''
}

function parseCommits(range) {
  const raw = git(['log', range, '--no-merges', '--format=%H%x1f%s%x1f%b%x1e'])

  if (!raw) return []

  const entries = []

  for (const record of raw.split('\x1e')) {
    const trimmed = record.trim()

    if (!trimmed) continue

    const [hash = '', subject = '', body = ''] = trimmed.split('\x1f')

    if (!hash || !subject) continue

    entries.push({ hash, subject, body })
  }

  return entries
}

function buildGeneratedNotes(tag, repo) {
  const prevTag = findPreviousTag(tag)
  const range = prevTag ? `${prevTag}..${tag}` : tag
  const commits = parseCommits(range)

  const buckets = new Map(SECTIONS.map((s) => [s.key, []]))
  const conventionalRe = /^([a-z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/

  for (const commit of commits) {
    const shortHash = commit.hash.slice(0, 7)
    const link = repo ? `([${shortHash}](https://github.com/${repo}/commit/${commit.hash}))` : `(${shortHash})`
    const match = conventionalRe.exec(commit.subject)

    let sectionKey = 'other'
    let line = `- ${commit.subject} ${link}`

    if (match) {
      const [, type, scope, bang, description] = match
      const scopePrefix = scope ? `**${scope}**: ` : ''
      line = `- ${scopePrefix}${description} ${link}`
      const isBreaking = Boolean(bang) || /BREAKING[ -]CHANGE:/i.test(commit.body)
      sectionKey = isBreaking ? 'breaking' : (TYPE_TO_SECTION.get(type) ?? 'other')
    } else if (/BREAKING[ -]CHANGE:/i.test(commit.body)) {
      sectionKey = 'breaking'
    }

    buckets.get(sectionKey).push(line)
  }

  const lines = []

  for (const section of SECTIONS) {
    const items = buckets.get(section.key)

    if (items.length === 0) continue

    lines.push(`### ${section.title}`, '', ...items, '')
  }

  if (lines.length === 0) {
    lines.push('No user-facing changes recorded for this release.', '')
  }

  if (repo && prevTag) {
    lines.push(`**Full Changelog**: https://github.com/${repo}/compare/${prevTag}...${tag}`)
  } else if (repo) {
    lines.push(`**Full Changelog**: https://github.com/${repo}/commits/${tag}`)
  }

  return `${lines.join('\n').trim()}\n`
}

const tag = readArg('--tag')

if (!tag) {
  console.error('Usage: node .github/scripts/generate-changelog.mjs --tag <tag> [--repo <owner/repo>] [--output <file>]')
  process.exit(1)
}

const repo = readArg('--repo')
const output = readArg('--output')
const version = tag.replace(/^v/, '')

const curated = extractFromChangelogFile(version)
const notes = curated ? `${curated}\n` : buildGeneratedNotes(tag, repo)

if (output) {
  writeFileSync(resolve(process.cwd(), output), notes, 'utf8')
} else {
  process.stdout.write(notes)
}
