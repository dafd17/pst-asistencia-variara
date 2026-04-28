const mongoose = require('mongoose');

const AsistenciaSchema = new mongoose.Schema({
    alumnoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Alumno', required: true },
    nombreAlumno: { type: String, required: true },
    grado: { type: String, required: true },
    estatus: { type: String, enum: ['presente', 'ausente'], required: true },
    fecha: { type: Date, default: Date.now, required: true },
    docenteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' }
}, {
    collection: 'asistencias',
    versionKey: false
});

module.exports = mongoose.model('Asistencia', AsistenciaSchema);