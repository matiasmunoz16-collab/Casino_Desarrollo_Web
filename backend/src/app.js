const express = require('express');
const logger = require('./middlewares/logger');
const rutaNoEncontrada = require('./middlewares/rutaNoEncontrada');
const manejadorErrores = require('./middlewares/manejadorErrores');
const crearAutenticar = require('./middlewares/autenticar'); // middleware del token de matias

const JuegoRepositorioMongo = require('./repositorios/juego_repositorio.mongo');
const JuegoServicio = require('./servicios/juego_servicio');
const crearRouterJuegos = require('./rutas/juego_rutas');

const app = express();

app.disable('x-powered-by'); // no avisa al cliente que el servidor usa express

app.use(logger); // 1: registra cada peticion
app.use(express.json({ limit: '1mb' })); // 2: convierte el cuerpo JSON en req.body (1 MB para que quepan las imagenes de los juegos)

// 3: Rutas de la API: Aqui se montan los routers de cada entidad en /api/<recurso>
app.get('/api/salud', (req, res) => {
    res.json({ estado: 'ok' }); // para comprobar rapido que la API responde
});

const proteger = crearAutenticar(process.env.JWT_SECRET); // exige un token valido

// Juegos: repositorio -> servicio -> router
const juegoServicio = new JuegoServicio(new JuegoRepositorioMongo());
app.use('/api/juegos', crearRouterJuegos(juegoServicio, proteger));

app.use(rutaNoEncontrada); // 4: si ninguna ruta respondio: 404 propio
app.use(manejadorErrores); // 5: siempre al final: traduce cualquier error a { error }

module.exports = app;