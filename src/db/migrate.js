const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config');

async function ensureDatabaseExists() {
  const rootConnection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
  });
  await rootConnection.query(
    `CREATE DATABASE IF NOT EXISTS \`${config.db.name}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
  );
  await rootConnection.end();
}

async function runMigrations() {
  await ensureDatabaseExists();
  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.name,
    multipleStatements: true,
  });

  await connection.query(
    `CREATE TABLE IF NOT EXISTS migrations (\n      name VARCHAR(191) PRIMARY KEY,\n      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\n    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
  );

  const migrationsDir = path.join(__dirname, '../../migrations');
  const files = fs.existsSync(migrationsDir)
    ? fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
    : [];

  for (const file of files) {
    const [rows] = await connection.query('SELECT name FROM migrations WHERE name = ? LIMIT 1', [file]);
    if (rows.length > 0) {
      // already applied
      // eslint-disable-next-line no-console
      console.log(`Skipping migration ${file} (already applied)`);
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    // eslint-disable-next-line no-console
    console.log(`Applying migration ${file}...`);
    await connection.beginTransaction();
    try {
      await connection.query(sql);
      await connection.query('INSERT INTO migrations (name) VALUES (?)', [file]);
      await connection.commit();
      // eslint-disable-next-line no-console
      console.log(`Applied ${file}`);
    } catch (err) {
      await connection.rollback();
      // eslint-disable-next-line no-console
      console.error(`Failed to apply ${file}:`, err.message);
      throw err;
    }
  }

  await connection.end();
  // eslint-disable-next-line no-console
  console.log('Migrations complete.');
}

runMigrations().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Migration process failed:', err);
  process.exit(1);
});
