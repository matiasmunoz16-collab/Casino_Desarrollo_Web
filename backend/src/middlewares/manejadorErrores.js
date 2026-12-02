const ErrorApi = require('../errores/ErrorApi');

function traducirError(err) {
    if (err instanceof ErrorApi) { // error lanzado por un servicio o por el 404
        return { status: err.status, mensaje: err.message };
    }
    if (err.name === 'ValidationError') { // el dato no cumple el esquema
        const mensajes = Object.values(err.errors).map((e) => e.message);
        return { status: 400, mensaje: mensajes.join(' ') };
    }
    if (err.name === 'CastError') { // por ejemplo un id con formato invalido
        return { status: 400, mensaje: `El valor del campo ${err.path} no tiene un formato válido.` };
    }
    if (err.code === 11000) { // se repitio un campo marcado como unique
        const campo = Object.keys(err.keyValue || {})[0] || 'dato';
        return { status: 409, mensaje: `Ya existe un registro con ese ${campo}.` };
    }
    if (err.type === 'entity.parse.failed') { // el cuerpo no es un json valido
        return { status: 400, mensaje: 'El cuerpo de la petición no es un JSON válido.' };
    }
    if (err.expose && err.status >= 400 && err.status < 500) { // otros errores 4xx de expres
        return { status: err.status, mensaje: 'La petición no se pudo procesar.' };
    }
    return { status: 500, mensaje: 'Error interno del servidor.' }; // cualquier otro: no se muestran detalles al cliente
}

function manejadorErrores(err, req, res, next) {
    const { status, mensaje } = traducirError(err);

    if (status >= 500) {
        console.error(`[ERROR ${status}] ${req.method} ${req.originalUrl}`, err); // el stack completo queda solo en el servidor
    } else {
        console.warn(`[${status}] ${req.method} ${req.originalUrl}: ${mensaje}`);
    }

    res.status(status).json({ error: mensaje });
}

module.exports = manejadorErrores;