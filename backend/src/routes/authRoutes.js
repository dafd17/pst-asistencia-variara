const express = require('express');
const router = express.Router();
const { esAdmin } = require('../middleware/auth');
const authController = require('../controllers/authController');

router.post('/login', authController.login);
router.put('/asignar-grado', esAdmin, authController.asignarGrado);
router.get('/docentes', esAdmin, authController.getDocentes);
router.post('/registrar-docente', esAdmin, authController.registrarDocente);
router.put('/actualizar-docente/:id', esAdmin, authController.actualizarDocente);
router.delete('/docentes/:id', esAdmin, authController.eliminarDocente);

module.exports = router;