// profe es la colección de usuarios en MongoDB.
const mongoose = require('mongoose');

const esquema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, minlength: 3, maxlength: 50 },
 
  nombreClave: { type: String, required: true, unique: true },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  creditos: { type: Number, default: 0, min: 0 },
  bonoReclamado: { type: Boolean, default: false }
});

module.exports = mongoose.model('Usuario', esquema);