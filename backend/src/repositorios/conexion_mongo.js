const mongoose = require('mongoose');

async function conectarBaseDatos(uri) {
    await mongoose.connect(uri); // si la URI esta mala o la base no responde y tira un error
    console.log('Conectado a MongoDB');
}

module.exports = { conectarBaseDatos };