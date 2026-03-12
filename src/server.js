// src/server.js
require('dotenv').config();
const express = require('express');
const path    = require('path');
const { sequelize, Producto } = require('./models');

const productosRouter = require('./routes/productos');
const ventasRouter    = require('./routes/ventas');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares ────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── Rutas API ──────────────────────────────────────────────────────────────
app.use('/productos', productosRouter);   // GET /productos, GET /productos/raw
app.use('/producto',  productosRouter);   // POST /producto, PUT /producto, DELETE /producto
app.use('/ventas',    ventasRouter);      // GET /ventas
app.use('/venta',     ventasRouter);      // POST /venta

// ── Ruta raíz → sirve SPA frontend ────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ── 404 catch-all ──────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Ruta ${req.method} ${req.path} no encontrada` });
});

// ── Error handler global ───────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[Error global]', err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ── Inicialización ─────────────────────────────────────────────────────────
const SEED_PRODUCTS = [
  { id_producto: 1,  nombre: 'MacBook Air de 15 pulgadas', precio: 999.9,  activo: true, stock: 9  },
  { id_producto: 2,  nombre: 'iPad Air',                   precio: 699.9,  activo: true, stock: 15 },
  { id_producto: 3,  nombre: 'iPhone 17 Pro',              precio: 899.9,  activo: true, stock: 9  },
  { id_producto: 4,  nombre: 'Watch Ultra 3',              precio: 399.9,  activo: true, stock: 15 },
  { id_producto: 5,  nombre: 'AirPods Max',                precio: 299.9,  activo: true, stock: 9  },
  { id_producto: 6,  nombre: 'AirPods Pro 3',              precio: 159.9,  activo: true, stock: 8  },
  { id_producto: 7,  nombre: 'iMac Chip M4',               precio: 1599.9, activo: true, stock: 15 },
  { id_producto: 8,  nombre: 'Mac Pro',                    precio: 1299.9, activo: true, stock: 20 },
  { id_producto: 9,  nombre: 'Mac mini',                   precio: 599.9,  activo: true, stock: 25 },
  { id_producto: 10, nombre: 'MacBook Pro',                precio: 699.9,  activo: true, stock: 20 },
  { id_producto: 11, nombre: 'MacBook Air de 13 pulgadas', precio: 999.9,  activo: true, stock: 1  },
];

async function bootstrap() {
  try {
    // sync({ force: false }) crea las tablas si no existen, sin borrar datos
    await sequelize.sync({ force: false });
    console.log('[Sequelize] Tablas sincronizadas ✓');

    // Seed solo si la tabla está vacía
    const count = await Producto.count();
    if (count === 0) {
      await Producto.bulkCreate(SEED_PRODUCTS);
      console.log(`[Seed] ${SEED_PRODUCTS.length} productos insertados ✓`);
    }
 await sequelize.query(
      `SELECT setval(pg_get_serial_sequence('productos', 'id_producto'), MAX(id_producto)) FROM productos;`
    );
    console.log('[Sequence] Secuencia de productos sincronizada ✓');

    app.listen(PORT, () => {
      console.log(`\n🍎 Apple Store corriendo en http://localhost:${PORT}`);
      console.log(`   API:  http://localhost:${PORT}/productos`);
      console.log(`   Ventas: http://localhost:${PORT}/ventas\n`);
    });
  } catch (e) {
    console.error('[bootstrap] No se pudo iniciar:', e.message);
    process.exit(1);
  }
}

bootstrap();
