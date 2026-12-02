const express = require('express');
const logger = require('./middlewares/logger');
const rutaNoEncontrada = require('./middlewares/rutaNoEncontrada');
const manejadorErrores = require('./middlewares/manejadorErrores');

const app = express();

app.disable('x-powered-by'); // no avisa al cliente que el servidor usa expess

app.use(logger); // 1. registra cada peticion
app.use(express.json()); // 2. convierte el cuerpo json en req.body

// 3. Rutas de la api. Aqui se montan los routers de cada entidad
//    juegos, usuarios y apuestas
app.get('/api/salud', (req, res) => {
    res.json({ estado: 'ok' }); // para comprobar rapido que la api responde
});

app.use(rutaNoEncontrada); // 4. si ninguna ruta respondio: 404 propio
app.use(manejadorErrores); // 5. siempre al final: traduce cualquier error a (error)

module.exports = app;