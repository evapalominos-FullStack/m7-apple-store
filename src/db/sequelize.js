// src/db/sequelize.js
// Instancia Sequelize — ORM principal para modelos y sincronización de esquema
require('dotenv').config();
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  logging: false,
  define: {
    underscored: true,
    timestamps: false,
  },
});

module.exports = sequelize;
