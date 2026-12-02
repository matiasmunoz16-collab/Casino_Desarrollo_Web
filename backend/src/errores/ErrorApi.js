// El manejador de errores lo lee y responde con ese codigo
class ErrorApi extends Error {
    constructor(status, mensaje) {
        super(mensaje); // guarda el mensaje como cualquier error
        this.name = 'ErrorApi'; // nombre para reconocerlo en los logs
        this.status = status; //  400 403 404 409
    }
}

module.exports = ErrorApi;