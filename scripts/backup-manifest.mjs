import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'

const root = resolve('backup')
const manifestPath = join(root, 'manifest.json')

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walk(path)))
    } else if (path !== manifestPath) {
      files.push(path)
    }
  }

  return files
}

async function sha256(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

const pkg = JSON.parse(await readFile('package.json', 'utf8'))
let counts = {}

try {
  counts = JSON.parse(await readFile(join(root, 'json', '_summary.json'), 'utf8'))
} catch {
  counts = {}
}

const files = []

for (const path of await walk(root)) {
  const info = await stat(path)
  files.push({
    path: relative(root, path),
    bytes: info.size,
    sha256: await sha256(path),
  })
}

const manifest = {
  created_at: new Date().toISOString(),
  app_version: pkg.version,
  counts,
  total_bytes: files.reduce((sum, file) => sum + file.bytes, 0),
  files,
}

await writeFile(manifestPath, JSON.stringify(manifest, null, 2))
console.log(`manifest: ${files.length} archivos, ${manifest.total_bytes} bytes`)
