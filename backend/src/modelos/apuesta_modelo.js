const mongoose = require('mongoose'); // Mongoose es la librería que conecta Node.js con MongoDB

const apuestaSchema = new mongoose.Schema({ // Schema = la plantilla que dice qué datos tiene una apuesta y qué reglas deben cumplir

    // dueño de la apuesta: el id del jugador que la hizo.
    usuarioId: {
        type: String,
        ref: 'Usuario',   // indica que apunta a un documento de la colecciOn de usuarios
        required: [true, 'La apuesta debe pertenecer a un usuario.'],
        index: true       // indice: hace rapida la búsqueda "apuestas de este usuario" (el historial)
    },

    // nombre del juego
    juego: {
        type: String,
        required: [true, 'El juego es obligatorio.'],
        trim: true,       // quita espacios al principio y al final
        maxlength: [30, 'El nombre del juego no puede superar los 30 caracteres.']
    },

    // cuanto se aposto. min 1 (no se puede apostar 0 ni negativo)
    monto: {
        type: Number,
        required: [true, 'El monto es obligatorio.'],
        min: [1, 'El monto debe ser mayor que 0.']
    },

    // como termino la jugada. "enum" = solo acepta estas 3 palabras, cualquier otra da error
    resultado: {
        type: String,
        enum: { values: ['ganada', 'perdida', 'pendiente'], message: 'El resultado debe ser ganada, perdida o pendiente.' },
        default: 'pendiente'
    },

    // cuanto se gano (0 si perdio). No puede ser negativa
    ganancia: {
        type: Number,
        min: [0, 'La ganancia no puede ser negativa.'],
        default: 0
    },

    // cuando se jugo. si no viene, se pone el momento actual.
    // el historial se ordena por este campo.
    fecha: {
        type: Date,
        default: Date.now
    },

    // comentario que el jugador escribe en el historial (max. 100 caracteres)
    nota: {
        type: String,
        trim: true,
        maxlength: [100, 'La nota no puede superar los 100 caracteres.'],
        default: ''
    }
});
// mongoDB agrega solo el campo _id (identificador unico). El repositorio lo convierte en "id" antes de mandarlo al frontend.
// se crea el modelo "Apuesta": con el se hacen las consultas (find, create, etc.)
module.exports = mongoose.model('Apuesta', apuestaSchema);
