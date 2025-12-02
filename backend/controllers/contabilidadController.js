// backend/controllers/contabilidadController.js
const db = require('../config/database');

class ContabilidadController {
  // =========================
  // PLAN DE CUENTAS
  // =========================
  static async obtenerPlanCuentas(req, res) {
    try {
      const [rows] = await db.execute(
        `SELECT id, codigo, nombre, tipo, nivel, cuenta_padre_id
         FROM plan_cuentas
         ORDER BY codigo`
      );
      return res.json(rows);
    } catch (err) {
      console.error('[Contabilidad] obtenerPlanCuentas error:', err);
      return res.status(500).json({ error: 'Error al obtener plan de cuentas' });
    }
  }

  static async crearCuenta(req, res) {
    try {
      const { codigo, nombre, tipo, nivel, cuenta_padre_id } = req.body;

      if (!codigo || !nombre || !tipo) {
        return res.status(400).json({ error: 'codigo, nombre y tipo son obligatorios' });
      }

      const [existe] = await db.execute(
        'SELECT id FROM plan_cuentas WHERE codigo = ?',
        [codigo]
      );
      if (existe.length) {
        return res.status(409).json({ error: 'Ya existe una cuenta con ese código' });
      }

      const [result] = await db.execute(
        `INSERT INTO plan_cuentas (codigo, nombre, tipo, nivel, cuenta_padre_id)
         VALUES (?, ?, ?, ?, ?)`,
        [codigo, nombre, tipo, nivel || 1, cuenta_padre_id || null]
      );

      return res.status(201).json({
        id: result.insertId,
        codigo,
        nombre,
        tipo,
        nivel: nivel || 1,
        cuenta_padre_id: cuenta_padre_id || null
      });
    } catch (err) {
      console.error('[Contabilidad] crearCuenta error:', err);
      return res.status(500).json({ error: 'Error al crear cuenta contable' });
    }
  }

  // =========================
  // LIBRO DIARIO
  // =========================
  static async obtenerLibroDiario(req, res) {
    try {
      const { fecha_inicio, fecha_fin } = req.query;

      const params = [];
      let where = '1=1';

      if (fecha_inicio) {
        where += ' AND a.fecha >= ?';
        params.push(fecha_inicio);
      }
      if (fecha_fin) {
        where += ' AND a.fecha <= ?';
        params.push(fecha_fin);
      }

      const [rows] = await db.execute(
        `
        SELECT 
          a.id              AS asiento_id,
          a.fecha,
          a.descripcion,
          a.referencia,
          d.id              AS detalle_id,
          pc.codigo         AS cuenta_codigo,
          pc.nombre         AS cuenta_nombre,
          d.debe,
          d.haber
        FROM asientos a
        JOIN asiento_detalle d ON d.asiento_id = a.id
        JOIN plan_cuentas pc ON pc.id = d.cuenta_id
        WHERE ${where}
        ORDER BY a.fecha, a.id, d.id
        `,
        params
      );

      return res.json(rows);
    } catch (err) {
      console.error('[Contabilidad] obtenerLibroDiario error:', err);
      return res.status(500).json({ error: 'Error al obtener libro diario' });
    }
  }

  // =========================
  // LIBRO MAYOR
  // =========================
  static async obtenerLibroMayor(req, res) {
    try {
      const { fecha_inicio, fecha_fin } = req.query;

      const params = [];
      let where = '1=1';

      if (fecha_inicio) {
        where += ' AND a.fecha >= ?';
        params.push(fecha_inicio);
      }
      if (fecha_fin) {
        where += ' AND a.fecha <= ?';
        params.push(fecha_fin);
      }

      const [rows] = await db.execute(
        `
        SELECT
          pc.id           AS cuenta_id,
          pc.codigo       AS cuenta_codigo,
          pc.nombre       AS cuenta_nombre,
          pc.tipo,
          SUM(d.debe)     AS total_debe,
          SUM(d.haber)    AS total_haber,
          SUM(d.debe - d.haber) AS saldo
        FROM asientos a
        JOIN asiento_detalle d ON d.asiento_id = a.id
        JOIN plan_cuentas pc ON pc.id = d.cuenta_id
        WHERE ${where}
        GROUP BY pc.id, pc.codigo, pc.nombre, pc.tipo
        ORDER BY pc.codigo
        `,
        params
      );

      return res.json(rows);
    } catch (err) {
      console.error('[Contabilidad] obtenerLibroMayor error:', err);
      return res.status(500).json({ error: 'Error al obtener libro mayor' });
    }
  }

  // =========================
  // BALANCE GENERAL
  // =========================
  static async obtenerBalanceGeneral(req, res) {
    try {
      const { fecha_fin } = req.query;

      const params = [];
      let where = '1=1';
      if (fecha_fin) {
        where += ' AND a.fecha <= ?';
        params.push(fecha_fin);
      }

      const [rows] = await db.execute(
        `
        SELECT
          pc.tipo,
          pc.codigo,
          pc.nombre,
          SUM(d.debe - d.haber) AS saldo
        FROM asientos a
        JOIN asiento_detalle d ON d.asiento_id = a.id
        JOIN plan_cuentas pc ON pc.id = d.cuenta_id
        WHERE ${where}
          AND pc.tipo IN ('activo','pasivo','patrimonio')
        GROUP BY pc.tipo, pc.codigo, pc.nombre
        ORDER BY pc.tipo, pc.codigo
        `,
        params
      );

      return res.json(rows);
    } catch (err) {
      console.error('[Contabilidad] obtenerBalanceGeneral error:', err);
      return res.status(500).json({ error: 'Error al obtener balance general' });
    }
  }

  // =========================
  // ESTADO DE RESULTADO
  // =========================
  static async obtenerEstadoResultado(req, res) {
    try {
      const { fecha_inicio, fecha_fin } = req.query;

      const params = [];
      let where = '1=1';
      if (fecha_inicio) {
        where += ' AND a.fecha >= ?';
        params.push(fecha_inicio);
      }
      if (fecha_fin) {
        where += ' AND a.fecha <= ?';
        params.push(fecha_fin);
      }

      const [rows] = await db.execute(
        `
        SELECT
          pc.tipo,
          pc.codigo,
          pc.nombre,
          SUM(d.debe - d.haber) AS saldo
        FROM asientos a
        JOIN asiento_detalle d ON d.asiento_id = a.id
        JOIN plan_cuentas pc ON pc.id = d.cuenta_id
        WHERE ${where}
          AND pc.tipo IN ('ingreso','gasto')
        GROUP BY pc.tipo, pc.codigo, pc.nombre
        ORDER BY pc.tipo, pc.codigo
        `,
        params
      );

      return res.json(rows);
    } catch (err) {
      console.error('[Contabilidad] obtenerEstadoResultado error:', err);
      return res.status(500).json({ error: 'Error al obtener estado de resultado' });
    }
  }
}

// Alias por si en las rutas usas otros nombres
ContabilidadController.listarPlanCuentas    = ContabilidadController.obtenerPlanCuentas;
ContabilidadController.libroDiario          = ContabilidadController.obtenerLibroDiario;
ContabilidadController.libroMayor           = ContabilidadController.obtenerLibroMayor;
ContabilidadController.balanceGeneral       = ContabilidadController.obtenerBalanceGeneral;
ContabilidadController.estadoResultado      = ContabilidadController.obtenerEstadoResultado;

module.exports = ContabilidadController;
