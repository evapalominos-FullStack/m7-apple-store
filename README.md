# 🍎 Apple Store — Módulo 7

API REST con Node.js + Express + PostgreSQL (pg + Sequelize), DML/TCL y frontend SPA.

## Requisitos

- Node.js 18+
- PostgreSQL corriendo con una base de datos vacía llamada `tienda_apple`

## Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Crear el archivo .env a partir del ejemplo
cp .env.example .env
# Editar .env con tus credenciales:
# DATABASE_URL=postgres://postgres:tu_password@localhost:5432/tienda_apple

# 3. Iniciar en modo desarrollo (Sequelize crea las tablas automáticamente + seed)
npm run dev

# 4. Producción
npm start
```

La app queda disponible en **http://localhost:3000**

---

## Endpoints API

| Método | Ruta              | Descripción                                              |
|--------|-------------------|----------------------------------------------------------|
| GET    | `/`               | Sirve el frontend SPA                                    |
| GET    | `/productos`      | Lista todos los productos (Sequelize)                    |
| GET    | `/productos/raw`  | Lista productos con pg + prepared statement (evidencia) |
| POST   | `/producto`       | Crea un producto                                         |
| PUT    | `/producto`       | Actualiza un producto                                    |
| DELETE | `/producto`       | Elimina un producto por `id_producto`                    |
| POST   | `/venta`          | Registra una venta con transacción TCL (pg)              |
| GET    | `/ventas`         | Lista todas las ventas con ítems (Sequelize + JOIN)      |

---

## Cuerpos de ejemplo

### POST /producto
```json
{ "nombre": "Vision Pro", "precio": 3499.90, "stock": 5, "activo": true }
```

### PUT /producto
```json
{ "id_producto": 1, "precio": 899.90, "stock": 12 }
```

### DELETE /producto
```json
{ "id_producto": 1 }
```

### POST /venta
```json
{
  "items": [
    { "id_producto": 3, "cantidad": 2, "precio_unit": 899.90 },
    { "id_producto": 5, "cantidad": 1, "precio_unit": 299.90 }
  ]
}
```

---

## Códigos HTTP usados

| Código | Situación |
|--------|-----------|
| 200    | Lectura / actualización exitosa |
| 201    | Recurso creado (producto, venta) |
| 400    | Datos inválidos o faltantes |
| 404    | Recurso no encontrado |
| 409    | Stock insuficiente / conflicto |
| 500    | Error interno no controlado |

---

## Cómo probar la transacción TCL

### Caso OK
```bash
curl -X POST http://localhost:3000/venta \
  -H "Content-Type: application/json" \
  -d '{"items":[{"id_producto":1,"cantidad":1,"precio_unit":999.9}]}'
# → 201 { id_venta: N, total: 999.9 }
```

### Caso con stock insuficiente (ROLLBACK)
```bash
curl -X POST http://localhost:3000/venta \
  -H "Content-Type: application/json" \
  -d '{"items":[{"id_producto":1,"cantidad":999,"precio_unit":999.9}]}'
# → 409 { error: "Stock insuficiente para ..." }
```

---

## Estructura del proyecto

```
m7-apple-store/
├─ src/
│  ├─ db/
│  │  ├─ pool.js          # pg Pool (consultas nativas / TCL)
│  │  └─ sequelize.js     # Instancia Sequelize
│  ├─ models/
│  │  ├─ index.js         # Carga modelos + define asociaciones
│  │  ├─ Producto.js
│  │  ├─ Venta.js
│  │  └─ VentaItem.js
│  ├─ routes/
│  │  ├─ productos.js     # CRUD productos
│  │  └─ ventas.js        # POST /venta (TCL) + GET /ventas
│  └─ server.js           # Bootstrap: sync + seed + listen
├─ public/
│  └─ index.html          # Frontend SPA (sin frameworks)
├─ .env.example
├─ package.json
└─ README.md
```

---

## Tecnologías

- **Express** — servidor HTTP y router
- **pg** — cliente nativo PostgreSQL (transacciones TCL, prepared statements)
- **Sequelize** — ORM (modelos, sync, asociaciones, queries)
- **dotenv** — variables de entorno
- **nodemon** — recarga en desarrollo
