const express = require('express');
const router = express.Router();
const reportesController = require('../controllers/reportesController');
const { esAdmin } = require('../middleware/auth');

const permiteAmbos = (req, res, next) => {
    // Verificamos si el rol viene en los headers
    const rol = req.headers.rol; 
    console.log("Rol recibido en Backend:", rol); // Mira tu terminal para confirmar
    
    if (rol === 'admin' || rol === 'docente') {
        next();
    } else {
        res.status(403).json({ mensaje: "Acceso denegado" });
    }
};

router.get('/grado/:grado', esAdmin, reportesController.reporteGrado);
router.get('/ausentes/:grado', esAdmin, reportesController.reporteAusentesGrado);
router.get('/global-diario', esAdmin, reportesController.reporteGlobalDiario);
router.get('/mensual', esAdmin, reportesController.reporteMensual);

router.get('/datos-preview', permiteAmbos, reportesController.obtenerDatosPreview);
router.get('/historial/:id', permiteAmbos, reportesController.historialAlumno);
router.get('/pdf-historial/:id', permiteAmbos, reportesController.pdfHistorialAlumno);

module.exports = router;