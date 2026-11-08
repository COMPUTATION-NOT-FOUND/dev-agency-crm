// Splits an Oracle SQL script into statements the way SQL*Plus does:
// PL/SQL blocks (BEGIN, DECLARE, CREATE ... PROCEDURE/FUNCTION/TRIGGER/PACKAGE) end at a line holding only "/",
// plain SQL statements end at a ";" at the end of a line.
const PLSQL_START = /^(BEGIN|DECLARE|CREATE\s+(OR\s+REPLACE\s+)?(EDITIONABLE\s+)?(PROCEDURE|FUNCTION|TRIGGER|PACKAGE|TYPE))\b/i

export function splitSqlScript(text) {
  const statements = []
  let buf = []
  let plsql = false

  const flush = () => {
    const sql = buf.join('\n').trim()
    if (sql) statements.push(sql)
    buf = []
    plsql = false
  }

  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd()
    if (buf.length === 0) {
      const t = line.trim()
      if (t === '' || t.startsWith('--') || t === '/') continue
      plsql = PLSQL_START.test(t)
    }
    if (plsql) {
      if (line.trim() === '/') flush()
      else buf.push(raw)
      continue
    }
    if (/;\s*(--.*)?$/.test(line)) {
      buf.push(line.replace(/;\s*(--.*)?$/, ''))
      flush()
    } else {
      buf.push(raw)
    }
  }
  flush()
  return statements
}
