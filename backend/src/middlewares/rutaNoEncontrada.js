const ErrorApi = require('../errores/ErrorApi');

function rutaNoEncontrada(req, res, next) {
    next(new ErrorApi(404, `No existe la ruta ${req.method} ${req.originalUrl}`)); // lo pasa al manejador de errores
}

module.exports = rutaNoEncontrada;