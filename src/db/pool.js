// src/db/pool.js
// Conexión nativa pg Pool — usada para consultas parametrizadas (prepared statements)
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool.on('error', (err) => {
  console.error('[pg] Error inesperado en cliente idle:', err.message);
});

module.exports = pool;
