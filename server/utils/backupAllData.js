import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../database/mysql_db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TABLES = [
  'users',
  'admins',
  'categories',
  'services',
  'applications',
  'payments',
  'contact_messages',
  'career_applications',
  'banners',
  'notifications',
  'application_documents',
  'application_field_values',
  'site_settings',
  'popup_updates',
  'document_audit_history'
];

async function runBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.resolve(__dirname, '../backups', `backup-${timestamp}`);
  fs.mkdirSync(backupDir, { recursive: true });

  console.log('==============================================');
  console.log('  E-Connect Full TiDB Cloud Database Backup');
  console.log('==============================================');
  console.log(`Target Folder: ${backupDir}\n`);

  const fullDump = {
    created_at: new Date().toISOString(),
    database: process.env.DB_NAME || 'esevai',
    tables: {}
  };

  const sqlStatements = [
    `-- E-Connect TiDB Cloud Backup`,
    `-- Created At: ${new Date().toISOString()}`,
    `SET FOREIGN_KEY_CHECKS = 0;\n`
  ];

  const conn = await pool.getConnection();
  try {
    for (const tbl of TABLES) {
      try {
        const [rows] = await conn.query(`SELECT * FROM \`${tbl}\``);
        fullDump.tables[tbl] = rows || [];
        console.log(`✅ ${tbl}: ${rows.length} rows backed up`);

        const [createRes] = await conn.query(`SHOW CREATE TABLE \`${tbl}\``);
        if (createRes && createRes[0] && createRes[0]['Create Table']) {
          sqlStatements.push(`-- Table: ${tbl}`);
          sqlStatements.push(`${createRes[0]['Create Table'].replace(/^CREATE TABLE/, 'CREATE TABLE IF NOT EXISTS')};\n`);
        }

        if (rows.length > 0) {
          const cols = Object.keys(rows[0]).map(c => `\`${c}\``).join(', ');
          for (const row of rows) {
            const vals = Object.values(row).map(v => {
              if (v === null || v === undefined) return 'NULL';
              if (v instanceof Date) return `'${v.toISOString().slice(0, 19).replace('T', ' ')}'`;
              if (typeof v === 'object') return `'${JSON.stringify(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
              if (typeof v === 'number' || typeof v === 'boolean') return String(Number(v));
              return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
            }).join(', ');
            sqlStatements.push(`REPLACE INTO \`${tbl}\` (${cols}) VALUES (${vals});`);
          }
          sqlStatements.push('');
        }
      } catch (tblErr) {
        console.warn(`⚠️ ${tbl}: skipped (${tblErr.message})`);
      }
    }
  } finally {
    conn.release();
  }

  sqlStatements.push('SET FOREIGN_KEY_CHECKS = 1;\n');

  const jsonPath = path.join(backupDir, 'full_database_backup.json');
  const sqlPath = path.join(backupDir, 'full_database_backup.sql');
  fs.writeFileSync(jsonPath, JSON.stringify(fullDump, null, 2), 'utf8');
  fs.writeFileSync(sqlPath, sqlStatements.join('\n'), 'utf8');

  console.log('\n🎉 Backup Complete!');
  console.log(`JSON: ${jsonPath}`);
  console.log(`SQL:  ${sqlPath}`);
  process.exit(0);
}

runBackup().catch(err => {
  console.error('❌ Backup Failed:', err);
  process.exit(1);
});
