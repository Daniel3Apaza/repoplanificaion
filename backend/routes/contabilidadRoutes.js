const express = require('express');
const router = express.Router();
const ContabilidadController = require('../controllers/contabilidadController');
const auth = require('../middleware/auth').auth;
const adminOnly = require('../middleware/auth').adminOnly;

// Plan de cuentas
router.get('/plan-cuentas', auth, adminOnly, ContabilidadController.obtenerPlanCuentas);
router.post('/plan-cuentas', auth, adminOnly, ContabilidadController.crearCuenta);

// Libro diario
router.get('/libro-diario', auth, adminOnly, ContabilidadController.obtenerLibroDiario);

// Balance general
router.get('/balance-general', auth, adminOnly, ContabilidadController.obtenerBalanceGeneral);

// Estado de resultado
router.get('/estado-resultado', auth, adminOnly, ContabilidadController.obtenerEstadoResultado);

// Libro mayor
router.get('/libro-mayor', auth, adminOnly, ContabilidadController.obtenerLibroMayor);

module.exports = router;
