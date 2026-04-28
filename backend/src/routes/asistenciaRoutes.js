const express = require('express');
const router = express.Router();
const asistenciaController = require('../controllers/asistenciaController');
const { verificarUsuario, esAdmin } = require('../middleware/auth');

const permitePasarLista = (req, res, next) => {
    const rol = req.headers.rol || req.query.rol;
    if (rol === 'admin' || rol === 'docente') {
        next();
    } else {
        res.status(403).json({ mensaje: "Acceso denegado: Rol insuficiente" });
    }
};

router.post('/', verificarUsuario, permitePasarLista, asistenciaController.registrarAsistencia);
router.post('/registrar', verificarUsuario, permitePasarLista, asistenciaController.registrarAsistencia);

router.get('/stats', verificarUsuario, esAdmin, asistenciaController.getStats);

module.exports = router;