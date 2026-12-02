const OBLIGATORIAS = ['MONGODB_URI', 'JWT_SECRET']; // sin estas dos la api no puede funcionar

function validarEntorno() {
    const faltantes = OBLIGATORIAS.filter((nombre) => !process.env[nombre]); // las que no vienen o vienen vacias
    if (faltantes.length > 0) {
        console.error(`Faltan variables de entorno: ${faltantes.join(', ')}. Crea el archivo .env usando .env.example como guía.`);
        process.exit(1); // detiene el proceso, no tiene sentido escuchar peticiones sin configuracion
    }
    return {
        puerto: Number(process.env.PORT) || 3000, // si no viene port usa el 3000
        mongoUri: process.env.MONGODB_URI
    };
}

module.exports = { validarEntorno };