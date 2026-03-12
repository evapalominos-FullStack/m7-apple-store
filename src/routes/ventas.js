// src/routes/ventas.js
const express  = require('express');
const router   = express.Router();
const pool     = require('../db/pool');
const { sequelize, Venta, VentaItem, Producto } = require('../models');

// ─── POST /venta (TCL con pg nativo) ────────────────────────────────────────
// Registra una venta:
//   1. BEGIN
//   2. INSERT en ventas → obtiene id_venta
//   3. Para cada ítem: UPDATE stock + INSERT venta_items
//   4. UPDATE ventas SET total
//   5. COMMIT  — o ROLLBACK si algo falla
router.post('/', async (req, res) => {
  const client = await pool.connect();
  try {
    const { items } = req.body; // [{ id_producto, cantidad, precio_unit }]

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Se requiere al menos un ítem en la venta' });
    }

    // Validación básica de campos requeridos
    for (const it of items) {
      if (!it.id_producto || !it.cantidad || !it.precio_unit) {
        return res.status(400).json({ error: 'Cada ítem debe tener id_producto, cantidad y precio_unit' });
      }
      if (it.cantidad < 1) {
        return res.status(400).json({ error: 'La cantidad debe ser >= 1' });
      }
    }

    await client.query('BEGIN');

    // Insertar cabecera de venta
    const { rows: v } = await client.query(
      'INSERT INTO ventas (fecha, total) VALUES (now(), 0) RETURNING id_venta',
    );
    const idVenta = v[0].id_venta;

    let total = 0;

    for (const it of items) {
      // Descontar stock atómicamente; rowCount = 0 → stock insuficiente
      const { rowCount } = await client.query(
        'UPDATE productos SET stock = stock - $1 WHERE id_producto = $2 AND stock >= $1',
        [it.cantidad, it.id_producto],
      );

      if (rowCount === 0) {
        // Verificar si el producto existe o simplemente no hay stock
        const { rows: p } = await client.query(
          'SELECT id_producto, nombre, stock FROM productos WHERE id_producto = $1',
          [it.id_producto],
        );
        const msg = p.length === 0
          ? `Producto ${it.id_producto} no encontrado`
          : `Stock insuficiente para "${p[0].nombre}" (disponible: ${p[0].stock})`;
        throw new Error(msg);
      }

      const subtotal = parseFloat(it.cantidad) * parseFloat(it.precio_unit);
      total += subtotal;

      await client.query(
        'INSERT INTO venta_items (id_venta, id_producto, cantidad, precio_unit, subtotal) VALUES ($1, $2, $3, $4, $5)',
        [idVenta, it.id_producto, it.cantidad, it.precio_unit, subtotal.toFixed(2)],
      );
    }

    // Actualizar total de la venta
    await client.query(
      'UPDATE ventas SET total = $1 WHERE id_venta = $2',
      [total.toFixed(2), idVenta],
    );

    await client.query('COMMIT');
    res.status(201).json({ id_venta: idVenta, total: parseFloat(total.toFixed(2)), items });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('[POST /venta]', e.message);

    const isStock    = e.message.includes('Stock insuficiente') || e.message.includes('stock');
    const isNotFound = e.message.includes('no encontrado');
    const status     = isStock ? 409 : isNotFound ? 404 : 500;

    res.status(status).json({ error: e.message });
  } finally {
    client.release();
  }
});

// ─── GET /ventas ─────────────────────────────────────────────────────────────
// Lista todas las ventas con sus ítems y nombres de producto (Sequelize)
router.get('/', async (req, res) => {
  try {
    const ventas = await Venta.findAll({
      include: [
        {
          model: VentaItem,
          as: 'items',
          include: [{ model: Producto, as: 'producto', attributes: ['nombre'] }],
        },
      ],
      order: [['id_venta', 'DESC']],
    });
    res.status(200).json(ventas);
  } catch (e) {
    console.error('[GET /ventas]', e.message);
    res.status(500).json({ error: 'Error al obtener ventas' });
  }
});

module.exports = router;
