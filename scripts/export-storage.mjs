import { createClient } from '@supabase/supabase-js'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !key) {
  throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY')
}

const bucket = 'edp'
const outDir = resolve('backup/storage')
const root = outDir.endsWith(sep) ? outDir : `${outDir}${sep}`

await mkdir(outDir, { recursive: true })

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function listAll(prefix) {
  const items = []

  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, {
      limit: 100,
      offset,
    })

    if (error) throw new Error(`list ${prefix}: ${error.message}`)
    items.push(...(data ?? []))
    if (!data || data.length < 100) break
  }

  return items
}

async function walk(prefix) {
  const items = await listAll(prefix)

  for (const item of items) {
    const path = `${prefix}${item.name}`

    if (!item.id) {
      await walk(`${path}/`)
      continue
    }

    const { data, error } = await supabase.storage.from(bucket).download(path)
    if (error || !data) throw new Error(`download ${path}: ${error?.message ?? 'sin datos'}`)

    const target = resolve(outDir, path)
    if (!target.startsWith(root)) throw new Error(`ruta inválida: ${path}`)

    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, Buffer.from(await data.arrayBuffer()))
    console.log(`storage/${path}`)
  }
}

await walk('')
