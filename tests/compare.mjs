// The released pets and the vinyl ones on one page: node tests/compare.mjs <out folder> [released commit]
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'

const root = resolve(import.meta.dirname, '..'), [out, released = 'f8f49bc'] = process.argv.slice(2), old = await mkdtemp(join(tmpdir(), 'pet-'))
execFileSync('tar', ['-x', '-C', old], { input: execFileSync('git', ['archive', released, 'cat3d', ':(glob)*.ts'], { cwd: root, maxBuffer: 1e9 }) })
await copyFile(join(root, 'cat3d/compare.ts'), join(old, 'cat3d/compare.ts'))
const bundle = async (entry, lots, globalName) => (await build({ entryPoints: [entry], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, globalName, define: { 'Math.random': lots } })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const before = await bundle(join(old, 'cat3d/compare.ts'), 'lotsBefore', 'before'), after = await bundle(join(root, 'cat3d/comparePage.ts'), 'lotsAfter')
await mkdir(out, { recursive: true })
await writeFile(join(out, 'index.html'), (await readFile(join(root, 'cat3d/compare.html'), 'utf8')).replace('__BEFORE__', () => before).replace('__AFTER__', () => after))
await rm(old, { recursive: true })
