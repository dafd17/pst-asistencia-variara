const express = require('express');
const router = express.Router();
const alumnoController = require('../controllers/alumnoController');
const { esAdmin } = require('../middleware/auth');

router.get('/', alumnoController.getAllAlumnos);
router.post('/', alumnoController.createAlumno);
router.delete('/:id', esAdmin, alumnoController.deleteAlumno);
router.put('/:id', esAdmin, alumnoController.updateAlumno);

module.exports = router;