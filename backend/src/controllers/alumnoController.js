const Alumno = require('../models/alumno');
const Asistencia = require('../models/asistencia'); 

exports.getAllAlumnos = async (req, res) => {
    try {
        const { fecha } = req.query;
        const [y, m, d] = (fecha || new Date().toISOString().split('T')[0]).split('-').map(Number);
        const inicio = new Date(y, m - 1, d, 0, 0, 0);
        const fin = new Date(y, m - 1, d, 23, 59, 59, 999);

        const alumnos = await Alumno.find().lean();
        const asistencias = await Asistencia.find({ fecha: { $gte: inicio, $lte: fin } });

        const resultado = alumnos.map(al => {
            const reg = asistencias.find(as => as.alumnoId.toString() === al._id.toString());
            return {
                ...al,
                asistenciaHoy: reg ? reg.estatus.toUpperCase() : 'PENDIENTE'
            };
        });

        res.json(resultado);
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createAlumno = async (req, res) => {
    try {
        const nuevo = new Alumno(req.body);
        await nuevo.save();
        res.status(201).json(nuevo);
    } catch (error) {
        res.status(400).json({ mensaje: "Error al registrar", detalle: error.message });
    }
};

exports.deleteAlumno = async (req, res) => {
    try {
        const resultado = await Alumno.findByIdAndDelete(req.params.id);
        if (!resultado) {
            return res.status(404).json({ mensaje: "Alumno no encontrado" });
        }
        res.json({ mensaje: "Alumno eliminado correctamente" });
    } catch (error) {
        res.status(500).json({ mensaje: "Error al eliminar", error });
    }
};

exports.updateAlumno = async (req, res) => {
    try {
        const { id } = req.params;
        const datosActualizados = req.body;
        const alumno = await Alumno.findByIdAndUpdate(id, datosActualizados, { new: true });

        if (!alumno) {
            return res.status(404).json({ message: "No se encontró el estudiante" });
        }
        res.json(alumno);
    } catch (error) {
        res.status(500).json({ message: "Error interno del servidor", error: error.message });
    }
};