const db = require('../config/database');

class Pago {
  static async crear(pago) {
    const {
      tipo_pago, estudiante_id, materia_id, docente_id,
      monto, porcentaje, descripcion, categoria, fecha_vencimiento, estado
    } = pago;

    const [result] = await db.execute(
      `INSERT INTO pagos
       (tipo_pago, estudiante_id, materia_id, docente_id, monto, porcentaje, descripcion, categoria, fecha_pago, fecha_vencimiento, estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?)`,
      [
        tipo_pago || 'estudiante',
        estudiante_id || null,
        materia_id || null,
        docente_id || null,
        monto || 0,
        porcentaje ?? null,
        descripcion ?? null,
        categoria ?? null,
        fecha_vencimiento ?? null,
        estado ?? 'pagado'
      ]
    );

    // devolver fila creada con info de materia
    const insertId = result.insertId;
    const [rows] = await db.execute(
      `SELECT p.*, m.nombre as materia_nombre, m.precio as materia_precio
       FROM pagos p
       LEFT JOIN materias m ON p.materia_id = m.id
       WHERE p.id = ? LIMIT 1`,
      [insertId]
    );
    return rows[0];
  }

  static async crearAdministrativo(pago) {
    const { docente_id, monto, descripcion, categoria } = pago;
    const [result] = await db.execute(
      'INSERT INTO pagos (tipo_pago, docente_id, monto, descripcion, categoria, fecha_pago) VALUES (?, ?, ?, ?, ?, NOW())',
      ['administrativo', docente_id || null, monto, descripcion, categoria]
    );
    return result.insertId;
  }

  // --- cambiado: consulta tolerante para evitar columnas que no existen ---
  static async obtenerPorEstudiante(estudiante_id) {
    const [rows] = await db.execute(
      `SELECT p.id, p.tipo_pago, p.monto, p.porcentaje, p.descripcion, p.categoria,
              p.fecha_pago, p.fecha_vencimiento, p.estado, p.materia_id,
              m.nombre AS materia_nombre,
              u.nombre AS docente_nombre
       FROM pagos p
       LEFT JOIN materias m ON p.materia_id = m.id
       LEFT JOIN usuarios u ON m.docente_id = u.id
       WHERE p.estudiante_id = ?
       ORDER BY p.fecha_pago DESC`,
      [estudiante_id]
    );
    return rows;
  }

  // --- cambiado: listado general tolerante ---
  static async obtenerTodos() {
    const [rows] = await db.execute(
      `SELECT p.id, p.tipo_pago, p.monto, p.porcentaje, p.descripcion, p.categoria,
              p.fecha_pago, p.fecha_vencimiento, p.estado, p.materia_id, p.estudiante_id,
              m.nombre AS materia_nombre,
              u.nombre AS docente_nombre,
              eu.nombre AS estudiante_nombre
       FROM pagos p
       LEFT JOIN materias m ON p.materia_id = m.id
       LEFT JOIN usuarios u ON m.docente_id = u.id
       LEFT JOIN usuarios eu ON p.estudiante_id = eu.id
       ORDER BY p.fecha_pago DESC`
    );
    return rows;
  }

  // helper seguro para total pagado por materia (suma montos)
  static async obtenerTotalPagadoPorMateria(estudiante_id, materia_id) {
    const [rows] = await db.execute(
      `SELECT COALESCE(SUM(monto),0) AS totalPagado
       FROM pagos
       WHERE estudiante_id = ? AND materia_id = ?`,
      [estudiante_id, materia_id]
    );
    return rows && rows[0] ? Number(rows[0].totalPagado || 0) : 0;
  }
}

module.exports = Pago;

