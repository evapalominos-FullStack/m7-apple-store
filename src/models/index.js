// src/models/index.js
// Inicializa todos los modelos y define asociaciones (relaciones entre tablas)
const sequelize = require('../db/sequelize');

const Producto  = require('./Producto')(sequelize);
const Venta     = require('./Venta')(sequelize);
const VentaItem = require('./VentaItem')(sequelize);

// Asociaciones
Venta.hasMany(VentaItem,    { foreignKey: 'id_venta',   as: 'items' });
VentaItem.belongsTo(Venta,  { foreignKey: 'id_venta',   as: 'venta' });
VentaItem.belongsTo(Producto, { foreignKey: 'id_producto', as: 'producto' });
Producto.hasMany(VentaItem, { foreignKey: 'id_producto', as: 'items' });

module.exports = { sequelize, Producto, Venta, VentaItem };
