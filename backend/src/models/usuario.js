const mongoose = require('mongoose');

const UsuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  password: { type: String, required: true },
  rol: { type: String, enum: ['admin', 'docente'], default: 'docente' },
  gradoAsignado: { type: String } 
}, {
  collection: 'usuarios',
  versionKey: false
});

module.exports = mongoose.model('Usuario', UsuarioSchema);