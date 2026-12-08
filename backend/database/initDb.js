require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function initDatabase() {
  const dbName = process.env.DB_NAME || 'ecommerce';
  const schemaPath = path.join(__dirname, 'schema.sql');
  const rawSql = fs.readFileSync(schemaPath, 'utf8');
  const sql = rawSql
    .replace(/CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS\s+[^;]+;/i, '')
    .replace(/USE\s+[^;]+;/i, '');

  const ssl =
    process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' }
      : undefined;

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ssl,
    multipleStatements: true,
  });

  try {
    try {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
    } catch (err) {
      if (err.code !== 'ER_DBACCESS_DENIED_ERROR') throw err;
    }

    await connection.query(`USE \`${dbName}\``);

    console.log(`Executing schema.sql on database "${dbName}"...`);
    await connection.query(sql);

    // Seed demo admin & customer accounts
    const adminPassword = await bcrypt.hash('Admin123!', 10);
    const customerPassword = await bcrypt.hash('Customer123!', 10);

    await connection.execute(
      `INSERT IGNORE INTO users (name, email, password_hash, role_id)
       VALUES (?, ?, ?, 2), (?, ?, ?, 1)`,
      ['Store Admin', 'admin@velomarket.dev', adminPassword, 'Demo Customer', 'customer@velomarket.dev', customerPassword]
    );

    console.log('Database initialized successfully!');
    console.log('Demo Admin:    admin@velomarket.dev / Admin123!');
    console.log('Demo Customer: customer@velomarket.dev / Customer123!');
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
