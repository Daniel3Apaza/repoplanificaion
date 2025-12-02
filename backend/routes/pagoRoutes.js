const express = require('express');
const router = express.Router();
const PagoController = require('../controllers/pagoController');

const authModule = require('../middleware/auth') || {};
const auth = authModule.auth || ((req, res, next) => next());
const adminOnly = authModule.adminOnly || ((req, res, next) => {
    if (req.usuario?.rol === 'admin' || req.user?.rol === 'admin') return next();
    return res.status(403).json({ error: 'Forbidden' });
});

const docenteOrAdmin = (req, res, next) => {
    const u = req.usuario || req.user || {};
    const candidates = new Set();

    if (u.rol) candidates.add(String(u.rol).toLowerCase());
    if (u.role) candidates.add(String(u.role).toLowerCase());
    if (u.tipo) candidates.add(String(u.tipo).toLowerCase());
    if (u.roleId) candidates.add(String(u.roleId).toLowerCase());
    if (u.role_id) candidates.add(String(u.role_id).toLowerCase());
    if (u.isAdmin || u.admin) candidates.add('admin');

    if (Array.isArray(u.roles)) u.roles.forEach(r => candidates.add(String(r).toLowerCase()));
    if (Array.isArray(u.role_ids)) u.role_ids.forEach(r => candidates.add(String(r).toLowerCase()));

    const roleList = Array.from(candidates);
    const adminAliases = ['admin', 'administrador', 'administrator', 'superadmin', 'owner', '1'];
    const docenteAliases = ['docente', 'teacher', 'profesor', 'professor', '2'];

    const matchesAdmin = roleList.some(r => adminAliases.includes(r));
    const matchesDocente = roleList.some(r => docenteAliases.includes(r));

    if (matchesAdmin || matchesDocente) return next();

    console.debug('[pagoRoutes] docenteOrAdmin denied — req.usuario=', JSON.stringify(u));

    return res.status(403).json({ error: 'Forbidden' });
};
const estudianteOnly = authModule.estudianteOnly || ((req, res, next) => {
    if (req.usuario?.rol === 'estudiante' || req.user?.rol === 'estudiante') return next();
    return res.status(403).json({ error: 'Forbidden' });
});

const ensure = (fn) =>
    typeof fn === 'function'
        ? fn
        : (req, res) => res.status(501).json({ error: 'Handler not implemented' });

router.post('/', auth, estudianteOnly, ensure(PagoController.crear));
router.get('/mis-pagos', auth, ensure(PagoController.obtenerPorEstudiante));
router.get('/docente/mis-pagos', auth, ensure(PagoController.obtenerPorDocente));
router.get('/docente/salario', auth, ensure(PagoController.obtenerSalarioDocente));

router.post('/administrativo', auth, adminOnly, ensure(PagoController.crearAdministrativo));
router.get('/administrativos', auth, adminOnly, ensure(PagoController.obtenerAdministrativos));

router.get('/estudiante/:id', auth, adminOnly, ensure(PagoController.obtenerPorEstudiante));

router.get('/', auth, adminOnly, ensure(PagoController.obtenerTodos));

module.exports = router;
