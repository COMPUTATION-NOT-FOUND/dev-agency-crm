// Creates the schema and loads the demo data into Oracle.
//   npm run db:setup            tables + procedures + triggers + seed
//   npm run db:setup -- --no-seed
// Connection comes from ORACLE_USER / ORACLE_PASSWORD / ORACLE_CONNECTION_STRING (.env.local is read if present).
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import oracledb from 'oracledb'
import { splitSqlScript } from './sql-script.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const sqlDir = join(here, '..', '..', 'SQL')

const envFile = join(here, '..', '.env.local')
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const files = ['table.sql', 'procedures.sql', 'triggers.sql']
if (!process.argv.includes('--no-seed')) files.push('seed.sql')

const conn = await oracledb.getConnection({
  user: process.env.ORACLE_USER,
  password: process.env.ORACLE_PASSWORD,
  connectString: process.env.ORACLE_CONNECTION_STRING,
})

let failed = 0
for (const file of files) {
  const statements = splitSqlScript(readFileSync(join(sqlDir, file), 'utf8'))
  let ok = 0
  for (const sql of statements) {
    try {
      await conn.execute(sql)
      ok++
      // CREATE PROCEDURE succeeds even when the body does not compile; check for that.
      const m = sql.match(/^CREATE\s+OR\s+REPLACE\s+(PROCEDURE|FUNCTION|TRIGGER)\s+(\w+)/i)
      if (m) {
        const errs = await conn.execute(
          `SELECT line, text FROM user_errors WHERE name = :n AND type = :t ORDER BY sequence`,
          { n: m[2].toUpperCase(), t: m[1].toUpperCase() },
        )
        if (errs.rows.length) {
          failed++
          console.error(`  ${file}: ${m[1]} ${m[2]} does not compile:`)
          for (const [line, text] of errs.rows) console.error(`    line ${line}: ${String(text).trim()}`)
        }
      }
    } catch (err) {
      failed++
      console.error(`  ${file}: ${err.message.split('\n')[0]}\n    ${sql.split('\n')[0].slice(0, 100)}`)
    }
  }
  await conn.commit()
  console.log(`${file}: ${ok}/${statements.length} statements`)
}
// Dropping and re-creating the tables marks the procedures invalid; recompile them now.
await conn.execute(`BEGIN DBMS_UTILITY.COMPILE_SCHEMA(schema => USER, compile_all => FALSE); END;`)
const invalid = await conn.execute(`SELECT object_type, object_name FROM user_objects WHERE status = 'INVALID'`)
for (const [type, name] of invalid.rows) {
  failed++
  console.error(`  ${type} ${name} is invalid`)
}
if (!failed && !process.argv.includes('--no-seed')) {
  // The seed inserts in bulk, so the triggers stamp every event with today's date.
  // Flag late invoices, then rebuild the project history with the seeded dates.
  await conn.execute(`DECLARE n NUMBER; BEGIN mark_overdue_invoices(n); rebuild_project_events; END;`)
  const events = await conn.execute(`SELECT COUNT(*) FROM project_events`)
  console.log(`project history: ${events.rows[0][0]} events`)
}
await conn.close()
if (failed) {
  console.error(`${failed} problem(s)`)
  process.exit(1)
}
console.log('Database ready.')
