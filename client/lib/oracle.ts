import oracledb from 'oracledb';

// Enable fetching CLOBs as strings
oracledb.fetchAsString = [oracledb.CLOB];

// Suppress Node.js's experimental warning for the fetch API
process.removeAllListeners('warning');

// Database connection configuration
const dbConfig = {
  user: process.env.ORACLE_USER,
  password: process.env.ORACLE_PASSWORD,
  connectString: process.env.ORACLE_CONNECTION_STRING,
};

type OracleRows = Array<Record<string, any>>;
type OracleOutBinds = Record<string, any>;

/**
 * Lowercases column names (Oracle returns unquoted aliases in upper case). A quoted camelCase
 * alias such as "dueDate" is kept as written too, since some pages read the camelCase name
 * and others the lowercase one.
 */
function normalizeRow(row: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const key in row) {
    out[key.toLowerCase()] = row[key];
    if (key !== key.toLowerCase() && key !== key.toUpperCase()) out[key] = row[key];
  }
  return out;
}

/**
 * Executes a SQL query against the Oracle database.
 * @param {string} query - The SQL query to execute.
 * @param {oracledb.BindParameters} [params={}] - The parameters for the query.
 * @returns {Promise<OracleRows | OracleOutBinds | undefined>} A promise that resolves with the query result.
 * @throws {Error} If the query fails.
 */
export async function executeQuery<T = any>(query: string, params: oracledb.BindParameters = {}): Promise<T | undefined> {
  let connection;
  try {
    // Get a connection from the pool
    connection = await oracledb.getConnection(dbConfig);
    
    // Execute the query
    const result = await connection.execute(query, params, { outFormat: oracledb.OUT_FORMAT_OBJECT, autoCommit: true });
    
    // Return outBinds if they exist and are not empty, otherwise return rows
    if (result.outBinds && Object.keys(result.outBinds).length > 0) {
      const lowercasedOutBinds: Record<string, any> = {};
      const outBinds = result.outBinds as Record<string, any>;
      for (const key of Object.keys(outBinds)) {
        const boundValue = outBinds[key];
        if (boundValue && typeof boundValue.getRows === 'function' && typeof boundValue.close === 'function') {
          const resultSet = boundValue as oracledb.ResultSet<any>;
          // oracledb 6.10 thin: getRows() on a REF CURSOR returns only the first
          // prefetched batch (2 rows), so read in batches until it is empty.
          const rows: any[] = [];
          for (;;) {
            const batch = await resultSet.getRows(500);
            if (!batch.length) break;
            rows.push(...batch);
          }
          await resultSet.close();
          // Lowercase keys for each row in the result set
          lowercasedOutBinds[key.toLowerCase()] = rows.map(normalizeRow);
        } else {
           lowercasedOutBinds[key.toLowerCase()] = boundValue;
        }
      }
      return lowercasedOutBinds as T;
    }
    
    // Lowercase keys for direct rows result
    if (result.rows) {
        return (result.rows as any[]).map(normalizeRow) as T;
    }

    return result.rows as T;
  } catch (err) {
    // Log the error and re-throw it
    console.error('Database query failed:', err);
    throw err;
  } finally {
    // Ensure the connection is closed
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Failed to close database connection:', err);
      }
    }
  }
}

