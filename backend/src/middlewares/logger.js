function logger(req, res, next) {
    const inicio = Date.now(); // momento en que llege la peticion
    res.on('finish', () => { // se ejecuta cuando ya se envio la respuesta
        const duracion = Date.now() - inicio;
        console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duracion} ms)`);
    });
    next(); // deja pasar la peticion al siguiente middleware
}

module.exports = logger;