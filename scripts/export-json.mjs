import { createClient } from '@supabase/supabase-js'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !key) {
  throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY')
}

const tables = [
  'roles',
  'profiles',
  'constructoras',
  'obras',
  'obra_representantes',
  'camiones',
  'conductores',
  'reports',
  'edp',
  'edp_items',
  'edp_pagos',
  'edp_pdf',
  'audit_log',
]

const pageSize = 1000
const outDir = 'backup/json'
await mkdir(outDir, { recursive: true })

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const summary = {}

for (const table of tables) {
  const rows = []

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .range(from, from + pageSize - 1)

    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...(data ?? []))
    if (!data || data.length < pageSize) break
  }

  await writeFile(join(outDir, `${table}.json`), JSON.stringify(rows, null, 2))
  summary[table] = rows.length
  console.log(`${table}: ${rows.length}`)
}

await writeFile(join(outDir, '_summary.json'), JSON.stringify(summary, null, 2))
