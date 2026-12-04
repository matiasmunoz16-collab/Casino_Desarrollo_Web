const mongoose = require('mongoose');

const TIPOS = ['Ruleta', 'Blackjack', 'Otro']; // las opciones del select de admin.html
const ESTADOS = ['activo', 'inactivo'];

const juegoSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre es obligatorio.'],
        trim: true, // quita espacios al inicio y al final
        minlength: [2, 'El nombre debe tener al menos 2 caracteres.'],
        maxlength: [30, 'El nombre no puede superar los 30 caracteres.'],
        unique: true // no puede haber dos juegos con el mismo nombre
    },
    tipo: {
        type: String,
        required: [true, 'El tipo es obligatorio.'],
        enum: { values: TIPOS, message: 'El tipo debe ser Ruleta, Blackjack u Otro.' } // solo acepta estas palabras
    },
    descripcion: {
        type: String,
        trim: true,
        maxlength: [200, 'La descripción no puede superar los 200 caracteres.'],
        default: ''
    },
    imagen: {
        type: String, // la imagen llega como texto 
        maxlength: [400000, 'La imagen es muy pesada. Usa una de menos de 290 KB.'],
        default: ''
    },
    apuestaMin: {
        type: Number,
        required: [true, 'La apuesta mínima es obligatoria.'],
        min: [1, 'La apuesta mínima debe ser mayor que 0.']
    },
    apuestaMax: {
        type: Number,
        required: [true, 'La apuesta máxima es obligatoria.'],
        min: [1, 'La apuesta máxima debe ser mayor que 0.']
    },
    estado: {
        type: String,
        enum: { values: ESTADOS, message: 'El estado debe ser activo o inactivo.' },
        default: 'activo' // todo juego nuevo parte activo
    }
});

module.exports = mongoose.model('Juego', juegoSchema); // coleccion juegos en mongoDB