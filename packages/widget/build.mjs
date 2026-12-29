import { build } from 'esbuild'
import { gzipSync } from 'node:zlib'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const outfile = resolve(root, '../../apps/web/public/widget.js')
const captureOutfile = resolve(root, '../../apps/web/public/widget-capture.js')
const SOFT_LIMIT = 15 * 1024
const HARD_LIMIT = 20 * 1024

mkdirSync(dirname(outfile), { recursive: true })

await build({
  entryPoints: [resolve(root, 'src/index.ts')],
  outfile,
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  sourcemap: false,
  legalComments: 'none',
  charset: 'utf8',
  logLevel: 'warning',
})

await build({
  entryPoints: [resolve(root, 'src/capture.ts')],
  outfile: captureOutfile,
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  sourcemap: false,
  legalComments: 'none',
  charset: 'utf8',
  logLevel: 'warning',
})

const kb = (n) => (n / 1024).toFixed(2) + ' KB'
const captureCode = readFileSync(captureOutfile)
const captureGzip = gzipSync(captureCode, { level: 9 })
console.log(`widget-capture.js  raw ${captureCode.length} B (${kb(captureCode.length)})  gzip ${captureGzip.length} B (${kb(captureGzip.length)})  -> ${captureOutfile}`)

const code = readFileSync(outfile)
const gzip = gzipSync(code, { level: 9 })

console.log(`widget.js  raw ${code.length} B (${kb(code.length)})  gzip ${gzip.length} B (${kb(gzip.length)})  -> ${outfile}`)

if (gzip.length > HARD_LIMIT) {
  console.error(`widget.js gzip size ${kb(gzip.length)} exceeds hard cap of ${kb(HARD_LIMIT)}`)
  process.exit(1)
}
if (gzip.length > SOFT_LIMIT) {
  console.warn(`widget.js gzip size ${kb(gzip.length)} is above the ${kb(SOFT_LIMIT)} target (hard cap ${kb(HARD_LIMIT)})`)
}
