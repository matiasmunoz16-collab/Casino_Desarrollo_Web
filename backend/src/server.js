const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') }); // lee backend/.env sin importar desde que carpeta se ejecute

const { validarEntorno } = require('./config/entorno');
const { conectarBaseDatos } = require('./repositorios/conexion_mongo');
const app = require('./app');

async function iniciar() {
    const entorno = validarEntorno(); // si falta una variable, se detiene aqui

    try {
        await conectarBaseDatos(entorno.mongoUri); // conecta antes de aceptar peticiones
    } catch (error) {
        console.error('No se pudo conectar a MongoDB:', error.message);
        process.exit(1);
    }

    app.listen(entorno.puerto, () => { // recien ahora escucha
        console.log(`API escuchando en el puerto ${entorno.puerto}`);
    });
}

iniciar();