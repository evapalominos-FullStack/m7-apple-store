// src/routes/productos.js
const express = require('express');
const router  = express.Router();
const pool    = require('../db/pool');
const { Producto } = require('../models');

// ─── GET /productos (Sequelize) ─────────────────────────────────────────────
// Lista todos los productos activos ordenados por id
router.get('/', async (req, res) => {
  try {
    const productos = await Producto.findAll({
      order: [['id_producto', 'ASC']],
    });
    res.status(200).json(productos);
  } catch (e) {
    console.error('[GET /productos]', e.message);
    res.status(500).json({ error: 'Error al obtener productos' });
  }
});

// ─── GET /productos/raw (pg + prepared statement) ───────────────────────────
// Evidencia consulta parametrizada con pg (sin Sequelize)
router.get('/raw', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id_producto, nombre, precio, activo, stock FROM productos WHERE stock >= $1 ORDER BY id_producto',
      [0]
    );
    res.status(200).json(rows);
  } catch (e) {
    console.error('[GET /productos/raw]', e.message);
    res.status(500).json({ error: 'Error al consultar productos (raw)' });
  }
});

// ─── POST /producto ──────────────────────────────────────────────────────────
// Crea un producto nuevo
router.post('/', async (req, res) => {
  try {
    const { nombre, precio, activo = true, stock = 0 } = req.body;

    if (!nombre || precio == null) {
      return res.status(400).json({ error: 'nombre y precio son requeridos' });
    }

    const producto = await Producto.create({ nombre, precio, activo, stock });
    res.status(201).json(producto);
  } catch (e) {
    console.error('[POST /producto]', e.message);
    if (e.name === 'SequelizeValidationError') {
      return res.status(400).json({ error: e.errors.map((err) => err.message) });
    }
    res.status(500).json({ error: 'Error al crear producto' });
  }
});

// ─── PUT /producto ───────────────────────────────────────────────────────────
// Actualiza datos de un producto por id_producto (en body)
router.put('/', async (req, res) => {
  try {
    const { id_producto, nombre, precio, activo, stock } = req.body;

    if (!id_producto) {
      return res.status(400).json({ error: 'id_producto es requerido' });
    }

    const producto = await Producto.findByPk(id_producto);
    if (!producto) {
      return res.status(404).json({ error: `Producto ${id_producto} no encontrado` });
    }

    const campos = {};
    if (nombre  !== undefined) campos.nombre  = nombre;
    if (precio  !== undefined) campos.precio  = precio;
    if (activo  !== undefined) campos.activo  = activo;
    if (stock   !== undefined) campos.stock   = stock;

    await producto.update(campos);
    res.status(200).json(producto);
  } catch (e) {
    console.error('[PUT /producto]', e.message);
    if (e.name === 'SequelizeValidationError') {
      return res.status(400).json({ error: e.errors.map((err) => err.message) });
    }
    res.status(500).json({ error: 'Error al actualizar producto' });
  }
});

// ─── DELETE /producto ────────────────────────────────────────────────────────
// Elimina un producto por id_producto (en body o query)
router.delete('/', async (req, res) => {
  try {
    const id_producto = req.body.id_producto || req.query.id_producto;
    if (!id_producto) {
      return res.status(400).json({ error: 'id_producto es requerido' });
    }

    const producto = await Producto.findByPk(id_producto);
    if (!producto) {
      return res.status(404).json({ error: `Producto ${id_producto} no encontrado` });
    }

    await producto.destroy();
    res.status(200).json({ mensaje: `Producto ${id_producto} eliminado` });
  } catch (e) {
    console.error('[DELETE /producto]', e.message);
    res.status(500).json({ error: 'Error al eliminar producto' });
  }
});

module.exports = router;
