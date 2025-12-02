const Materia = require('../models/Materia');
const EstudianteMateria = require('../models/EstudianteMateria');
const Pago = require('../models/Pago');
const Usuario = require('../models/Usuario');
const db = require('../config/database');

class MateriaController {
  static async crear(req, res) {
    try {
      const { nombre, horario } = req.body;
      const docente_id = req.usuario.id;

      if (!nombre || !horario) {
        return res.status(400).json({ error: 'Nombre y horario son requeridos' });
      }

      const materiaId = await Materia.crear({ nombre, horario, docente_id });
      res.status(201).json({
        message: 'Materia creada exitosamente',
        id: materiaId
      });
    } catch (error) {
      console.error('Error al crear materia:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  static async obtenerTodas(req, res) {
    try {
      const materias = await Materia.obtenerTodas();
      res.json(materias);
    } catch (error) {
      console.error('Error al obtener materias:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  static async obtenerPorId(req, res) {
    try {
      const { id } = req.params;
      const materia = await Materia.obtenerPorId(id);
      if (!materia) {
        return res.status(404).json({ error: 'Materia no encontrada' });
      }
      res.json(materia);
    } catch (error) {
      console.error('Error al obtener materia:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  static async obtenerPorDocente(req, res) {
    try {
      const docente_id = req.usuario.id;
      const materias = await Materia.obtenerPorDocente(docente_id);
      res.json(materias);
    } catch (error) {
      console.error('Error al obtener materias del docente:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  static async obtenerMateriasDelEstudiante(req, res) {
    try {
      const studentId = req.params.id || (req.usuario && req.usuario.id);
      if (!studentId) return res.status(400).json({ error: 'ID de estudiante requerido' });

      const [rows] = await db.execute(
        `SELECT m.*, COALESCE(u.nombre, NULL) AS docente_nombre, em.fecha_matricula
         FROM estudiante_materia em
         JOIN materias m ON em.materia_id = m.id
         LEFT JOIN usuarios u ON m.docente_id = u.id
         WHERE em.estudiante_id = ?
         ORDER BY em.fecha_matricula DESC`,
        [studentId]
      );
      return res.json(Array.isArray(rows) ? rows : []);
    } catch (err) {
      console.error('[materiaController] obtenerMateriasDelEstudiante error:', err);
      return res.status(500).json({ error: 'Error interno al obtener materias' });
    }
  }

  static async matricular(req, res) {
    try {
      const { materia_id } = req.body;
      const estudiante_id = req.usuario.id;

      if (!materia_id) {
        return res.status(400).json({ error: 'ID de materia es requerido' });
      }

      const totalPorcentaje = await Pago.obtenerTotalPagadoPorMateria(estudiante_id, materia_id);
      if (Number(totalPorcentaje) < 50) {
        return res.status(400).json({ error: 'Pago insuficiente para matricular. Se requiere mínimo 50%.' });
      }

      await EstudianteMateria.matricular(estudiante_id, materia_id);
      res.json({ message: 'Matriculado exitosamente' });
    } catch (error) {
      if (error.message === 'El estudiante ya está matriculado en esta materia') {
        return res.status(400).json({ error: error.message });
      }
      console.error('Error al matricular:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  static async eliminar(req, res) {
    try {
      const { id } = req.params;
      await Materia.eliminar(id);
      res.json({ message: 'Materia eliminada exitosamente' });
    } catch (error) {
      console.error('Error al eliminar materia:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }
}

module.exports = MateriaController;