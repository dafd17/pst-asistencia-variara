const mongoose = require('mongoose');

const AlumnoSchema = new mongoose.Schema({
    id: Number,
    nombre: String,
    cedula: String,
    grado: String,
    genero: { type: String, enum: ['M', 'F'], default: 'M'}
}, {
    collection: 'Alumnos',
    versionKey: false
});

module.exports = mongoose.model('Alumno', AlumnoSchema);