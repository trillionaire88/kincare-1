#!/usr/bin/env node
// TGA-boundary claims lint.
//
// KinCare coordinates, reminds, shares and displays. It must never contain
// clinical language that implies medication logic, scoring, assessment or
// recommendation. This lint fails the build when any banned stem appears in
// src/ outside of:
//   - code comments (stripped before scanning)
//   - identifiers and property/key access of existing data fields
//     (e.g. `med.dose`, `dose:` object keys) — displaying the stored
//     medication record is permitted; describing or computing with it is not.
//
// Run: node scripts/claims-lint.mjs   (wired into `npm run lint:claims` and CI)

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const SRC = join(ROOT, 'src')

const BANNED = /\b(interactions?|dose|doses|dosages?|scores?|scoring|recommends?|recommended|recommendations?|assess|assesses|assessed|assessment|assessments)\b/gi

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return walk(p)
    if (!/\.(jsx?|tsx?)$/.test(name)) return []
    if (/\.test\.(jsx?|tsx?)$/.test(name)) return []
    return [p]
  })
}

function stripComments(code) {
  // Remove /* */ and // comments while preserving line count.
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, pre) => pre + ' '.repeat(m.length - pre.length))
}

const failures = []
for (const file of walk(SRC)) {
  const code = stripComments(readFileSync(file, 'utf8'))
  let m
  while ((m = BANNED.exec(code)) !== null) {
    const before = code[m.index - 1] ?? ''
    const after = code[m.index + m[0].length] ?? ''
    // Skip identifier/property usage of stored data fields: `.dose`, `dose:`,
    // snake_case parts are already excluded by \b (underscore is a word char).
    if (before === '.' || after === ':') continue
    const line = code.slice(0, m.index).split('\n').length
    failures.push(`${relative(ROOT, file)}:${line}: banned term "${m[0]}"`)
  }
}

if (failures.length) {
  console.error('Claims lint FAILED — clinical/assessment language is not permitted in KinCare:\n')
  for (const f of failures) console.error('  ' + f)
  console.error(`\n${failures.length} occurrence(s). Reword the copy; KinCare coordinates, reminds, shares and displays only.`)
  process.exit(1)
}
console.log('Claims lint passed: no banned clinical terms in src/.')
