#!/usr/bin/env node
/**
 * Read-only MySQL exact table row counter.
 * Runs SELECT COUNT(*) on each table and writes a CSV locally.
 * Does NOT create/alter/drop/insert/update anything on the server.
 *
 * Usage:
 *   node export-exact-counts.js
 *   node export-exact-counts.js --database dcrv4 --out exact_counts.csv
 *   DB_HOST=... DB_USER=... DB_PASSWORD=... DB_NAME=... node export-exact-counts.js
 *
 * Credentials: CLI flags > env vars / .env file
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      args.help = true;
    } else if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      args[key] = val;
    }
  }
  return args;
}

function printHelp() {
  console.log(`
Read-only exact table counts → local CSV

Usage:
  node export-exact-counts.js [options]

Options:
  --host <host>          MySQL host (default: DB_HOST or localhost)
  --port <port>          MySQL port (default: DB_PORT or 3306)
  --user <user>          MySQL user (default: DB_USER or root)
  --password <pass>      MySQL password (default: DB_PASSWORD)
  --database <name>      Database to scan (required unless DB_NAME is set)
  --out <file.csv>       Output CSV path (default: exact_counts_<db>_<date>.csv)
  --help                 Show this help

Only SELECT queries are sent to the server. CSV is written on this machine.
`);
}

function escapeCsv(value) {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function todayStamp() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const host = args.host || process.env.DB_HOST || 'localhost';
  const port = Number(args.port || process.env.DB_PORT || 3306);
  const user = args.user || process.env.DB_USER || 'root';
  const password = args.password ?? process.env.DB_PASSWORD ?? '';
  const database = args.database || process.env.DB_NAME;

  if (!database) {
    console.error('❌ Missing database name. Set DB_NAME in .env or pass --database <name>');
    process.exit(1);
  }

  const hostTag = String(host).replace(/[^\w.-]+/g, '_');
  const outFile =
    args.out ||
    path.join(
      process.cwd(),
      `exact_counts_${hostTag}_${database}_${todayStamp()}.csv`
    );

  console.log('🔌 Connecting (read-only SELECT queries only)...');
  console.log(`   Host: ${host}:${port}`);
  console.log(`   User: ${user}`);
  console.log(`   Database: ${database}`);
  console.log(`   Output: ${outFile}`);

  // Prefer read-only session flags when the account allows it
  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    charset: 'utf8mb4',
    multipleStatements: false,
  });

  try {
    // Best-effort: block writes for this session (ignored if user lacks SUPER/SESSION_VARIABLES_ADMIN)
    try {
      await connection.query('SET SESSION TRANSACTION READ ONLY');
    } catch (_) {
      /* optional */
    }

    console.log('📋 Listing tables from information_schema...');
    const [tables] = await connection.execute(
      `
      SELECT
        TABLE_NAME AS table_name,
        ROUND(((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024), 2) AS size_mb
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = ?
        AND TABLE_TYPE = 'BASE TABLE'
      ORDER BY TABLE_NAME
      `,
      [database]
    );

    if (!tables.length) {
      console.warn('⚠️  No base tables found.');
      await connection.end();
      process.exit(0);
    }

    console.log(`📊 Counting rows in ${tables.length} tables (exact COUNT(*))...`);

    const rows = [];
    let done = 0;

    for (const t of tables) {
      const tableName = t.table_name;
      done += 1;
      process.stdout.write(`   [${done}/${tables.length}] ${tableName}... `);

      try {
        // Only SELECT — never INSERT/UPDATE/DELETE/DDL
        const [countRows] = await connection.query(
          `SELECT COUNT(*) AS exact_count FROM \`${database}\`.\`${tableName.replace(/`/g, '``')}\``
        );
        const exactCount = Number(countRows[0].exact_count) || 0;
        const sizeMb = t.size_mb != null ? Number(t.size_mb) : 0;
        rows.push({ table_name: tableName, table_rows: exactCount, size_mb: sizeMb });
        console.log(exactCount.toLocaleString());
      } catch (err) {
        console.log(`FAILED (${err.message})`);
        rows.push({
          table_name: tableName,
          table_rows: '',
          size_mb: t.size_mb != null ? Number(t.size_mb) : '',
          error: err.message,
        });
      }
    }

    // Sort by row count desc (same style as your other CSVs)
    rows.sort((a, b) => (Number(b.table_rows) || 0) - (Number(a.table_rows) || 0));

    const lines = ['table_name,table_rows,size_mb'];
    for (const r of rows) {
      lines.push(
        [escapeCsv(r.table_name), escapeCsv(r.table_rows), escapeCsv(r.size_mb)].join(',')
      );
    }

    fs.writeFileSync(outFile, lines.join('\n') + '\n', 'utf8');

    const ok = rows.filter((r) => r.table_rows !== '').length;
    const failed = rows.length - ok;
    console.log('\n✅ Done (local CSV only — nothing written on the MySQL server).');
    console.log(`   Tables counted: ${ok}`);
    if (failed) console.log(`   Failed: ${failed}`);
    console.log(`   File: ${outFile}`);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('❌ Fatal:', err.message);
  process.exit(1);
});
