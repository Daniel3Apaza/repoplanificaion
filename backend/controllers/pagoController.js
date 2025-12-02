const Pago = require('../models/Pago');
const Materia = require('../models/Materia');
const EstudianteMateria = require('../models/EstudianteMateria');
const db = require('../config/database');

class PagoController {
  static async crear(req, res) {
    try {
      const estudiante_id = (req.usuario && req.usuario.id) || (req.user && req.user.id) || req.body.estudiante_id;
      const { materia_id, porcentaje, monto, descripcion, tipo_pago, docente_id, categoria } = req.body;

      if (!estudiante_id) return res.status(400).json({ error: 'Usuario no autenticado' });
      if (!materia_id && !monto) return res.status(400).json({ error: 'materia_id o monto requerido' });

      const pct = Number(porcentaje) || (materia_id ? 100 : null);
      let finalMonto = Number(monto || 0);
      if ((!finalMonto || finalMonto <= 0) && materia_id) {
        const m = (typeof Materia.obtenerPorId === 'function') ? await Materia.obtenerPorId(materia_id) : null;
        const precioBase = m ? Number(m.precio ?? m.costo ?? m.monto ?? 0) : 0;
        finalMonto = (precioBase * (pct || 100)) / 100;
      }

      let fecha_vencimiento = null;
      let estado = 'pagado';
      if (pct && pct < 100) {
        fecha_vencimiento = new Date();
        fecha_vencimiento.setDate(fecha_vencimiento.getDate() + 30);
        estado = 'parcial';
      }

      let newId = null;
      if (typeof Pago.crear === 'function') {
        newId = await Pago.crear({
          tipo_pago: tipo_pago || 'estudiante',
          estudiante_id,
          materia_id: materia_id || null,
          docente_id: docente_id || null,
          monto: finalMonto,
          porcentaje: pct || null,
          descripcion: descripcion || null,
          categoria: categoria || null,
          fecha_vencimiento: fecha_vencimiento ? fecha_vencimiento.toISOString().slice(0, 19).replace('T', ' ') : null,
          estado
        });
      } else {
        const [result] = await db.execute(
          `INSERT INTO pagos (tipo_pago, estudiante_id, materia_id, docente_id, monto, porcentaje, descripcion, categoria, fecha_pago, fecha_vencimiento, estado)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?)`,
          [tipo_pago || 'estudiante', estudiante_id, materia_id || null, docente_id || null, finalMonto, pct || null, descripcion || null, categoria || null, fecha_vencimiento ? fecha_vencimiento.toISOString().slice(0, 19).replace('T', ' ') : null, estado]
        );
        newId = result.insertId;
      }

      let porcentaje_total = null;
      try {
        if (typeof Pago.obtenerTotalPagadoPorMateria === 'function') {
          porcentaje_total = await Pago.obtenerTotalPagadoPorMateria(estudiante_id, materia_id);
        } else {
          const [rows] = await db.execute(
            `SELECT SUM(monto) as totalPagado FROM pagos WHERE estudiante_id = ? AND materia_id = ?`,
            [estudiante_id, materia_id]
          );
          const totalPagado = rows && rows[0] ? Number(rows[0].totalPagado || 0) : 0;
          let precioBase = 0;
          const m = (typeof Materia.obtenerPorId === 'function') ? await Materia.obtenerPorId(materia_id) : null;
          precioBase = m ? Number(m.precio ?? m.costo ?? m.monto ?? 0) : 0;
          porcentaje_total = precioBase ? Math.round((totalPagado / precioBase) * 100) : null;
        }
      } catch (e) {
        console.warn('[pagoController] fallo al calcular porcentaje_total:', e.message || e);
        porcentaje_total = null;
      }

      return res.status(201).json({
        message: 'Pago creado',
        id: newId,
        estado,
        fecha_vencimiento,
        porcentaje_total
      });
    } catch (err) {
      console.error('[pagoController] crear error:', err);
      return res.status(500).json({ error: err.message || 'Error interno al crear pago' });
    }
  }

    // GET /api/pagos/estudiante/:id  (y /api/pagos/mis-pagos usando auth)
  static async obtenerPorEstudiante(req, res) {
    try {
      // Si viene :id en la ruta (admin viendo a alguien), úsalo
      // Si no, usa el usuario logueado (mis pagos)
      const authUser = req.usuario || req.user || {};
      const studentId = req.params.id || authUser.id;

      if (!studentId) {
        return res.status(400).json({ error: 'ID de estudiante requerido' });
      }

      const [rows] = await db.execute(
        `
        SELECT
          p.*,
          u_est.nombre AS estudiante_nombre,
          u_doc.nombre AS docente_nombre,
          m.nombre    AS materia_nombre
        FROM pagos p
        LEFT JOIN usuarios u_est ON p.estudiante_id = u_est.id
        LEFT JOIN usuarios u_doc ON p.docente_id   = u_doc.id
        LEFT JOIN materias m     ON p.materia_id   = m.id
        WHERE p.estudiante_id = ?
          AND p.tipo_pago = 'estudiante'
        ORDER BY p.fecha_pago DESC, p.id DESC
      `,
        [studentId]
      );

      return res.json(rows);
    } catch (err) {
      console.error('[pagoController] obtenerPorEstudiante error:', err);
      return res.status(500).json({ error: 'Error interno al obtener pagos' });
    }
  }

  // GET /api/pagos  (dashboard, listado admin)
  static async obtenerTodos(req, res) {
    try {
      const [rows] = await db.execute(`
        SELECT
          p.*,
          u_est.nombre AS estudiante_nombre,
          u_doc.nombre AS docente_nombre,
          m.nombre    AS materia_nombre
        FROM pagos p
        LEFT JOIN usuarios u_est ON p.estudiante_id = u_est.id
        LEFT JOIN usuarios u_doc ON p.docente_id   = u_doc.id
        LEFT JOIN materias m     ON p.materia_id   = m.id
        ORDER BY p.fecha_pago DESC, p.id DESC
      `);

      return res.json(rows);
    } catch (err) {
      console.error('[pagoController] obtenerTodos error:', err);
      return res.status(500).json({ error: 'Error interno al obtener pagos' });
    }
  }


  static async obtenerPorDocente(req, res) {
    try {
      const authUser = req.usuario || req.user || {};
      const roleRaw = String(authUser.rol || authUser.role || '').toLowerCase();
      const adminAliases = ['admin', 'administrador', 'administrator', 'superadmin', 'owner', '1'];
      const docenteAliases = ['docente', 'teacher', 'profesor', 'professor', '2'];

      const requestedDocenteId = req.query.docente_id || req.params.id || authUser.id;
      if (!requestedDocenteId) {
        return res.status(400).json({ error: 'ID de docente requerido' });
      }

      if (docenteAliases.includes(roleRaw)) {
        if (String(requestedDocenteId) !== String(authUser.id)) {
          return res
            .status(403)
            .json({ error: 'Forbidden - solo puede ver sus propios pagos' });
        }
      } else if (!adminAliases.includes(roleRaw)) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const [rows] = await db.execute(
        `SELECT
          p.id,
          p.tipo_pago,
          p.monto,
          p.porcentaje,
          p.descripcion,
          p.fecha_pago,
          p.materia_id,
          p.estudiante_id,
          m.nombre   AS materia_nombre,
          u.nombre   AS docente_nombre,
          eu.nombre  AS estudiante_nombre
        FROM pagos p
        LEFT JOIN materias m ON p.materia_id = m.id
        LEFT JOIN usuarios u  ON m.docente_id = u.id
        LEFT JOIN usuarios eu ON p.estudiante_id = eu.id
        WHERE (m.docente_id = ? OR p.docente_id = ?)
        ORDER BY p.fecha_pago DESC`,
        [requestedDocenteId, requestedDocenteId]
      );

      return res.json(Array.isArray(rows) ? rows : []);
    } catch (err) {
      console.error('[pagoController] obtenerPorDocente error:', err);
      return res
        .status(500)
        .json({ error: 'Error interno al obtener pagos del docente' });
    }
  }


  static async obtenerSalarioDocente(req, res) {
    try {
      const authUser = req.usuario || req.user || {};
      const roleRaw = String(authUser.rol || authUser.role || '').toLowerCase();
      const adminAliases = ['admin', 'administrador', 'administrator', 'superadmin', 'owner', '1'];
      const docenteAliases = ['docente', 'teacher', 'profesor', 'professor', '2'];

      const requestedDocenteId = req.query.docente_id || req.params.id || authUser.id;
      if (!requestedDocenteId) return res.status(400).json({ error: 'ID de docente requerido' });

      if (docenteAliases.includes(roleRaw)) {
        if (String(requestedDocenteId) !== String(authUser.id)) {
          return res.status(403).json({ error: 'Forbidden - solo puede ver su propio salario' });
        }
      } else if (!adminAliases.includes(roleRaw)) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const [rows] = await db.execute(
        `SELECT COALESCE(SUM(p.monto),0) AS total_pagado, COUNT(p.id) AS pagos_count
         FROM pagos p
         LEFT JOIN materias m ON p.materia_id = m.id
         WHERE (m.docente_id = ? OR p.docente_id = ?)`,
        [requestedDocenteId, requestedDocenteId]
      );

      const result = rows && rows[0] ? rows[0] : { total_pagado: 0, pagos_count: 0 };
      return res.json({ total_pagado: Number(result.total_pagado || 0), pagos_count: Number(result.pagos_count || 0) });
    } catch (err) {
      console.error('[pagoController] obtenerSalarioDocente error:', err);
      return res.status(500).json({ error: 'Error interno al calcular salario del docente' });
    }
  }
}

module.exports = PagoController;

