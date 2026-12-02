const express = require('express');
const logger = require('./middlewares/logger');
const rutaNoEncontrada = require('./middlewares/rutaNoEncontrada');
const manejadorErrores = require('./middlewares/manejadorErrores');

// repositorio de usuarios y middleware del token
const UsuarioRepositorio = require('./repositorios/usuario_repositorio');
const crearAutenticar = require('./middlewares/autenticar');

// repositorio, servicio y rutas
const ApuestaRepositorioMongo = require('./repositorios/apuesta_repositorio.mongo');
const ApuestaService = require('./servicios/apuesta_servicio');
const crearRutasApuestas = require('./rutas/apuestas.rutas');

const app = express();

app.disable('x-powered-by'); // no avisa al cliente que el servidor usa expess

app.use(logger); // 1. registra cada peticion
app.use(express.json()); // 2. convierte el cuerpo json en req.body

// NUEVO - app.js es la raiz de composicion: el unico lugar donde se hace "new"
const usuarioRepositorio = new UsuarioRepositorio();
const autenticar = crearAutenticar(process.env.JWT_SECRET); // middleware que revisa el token

// el servicio recibe sus repositorios ya creados
// necesita el de usuarios para revisar el saldo antes de aceptar una apuesta
const apuestaRepositorio = new ApuestaRepositorioMongo();
const apuestaService = new ApuestaService(apuestaRepositorio, usuarioRepositorio);

// 3. Rutas de la api. Aqui se montan los routers de cada entidad
//    juegos, usuarios y apuestas
app.get('/api/salud', (req, res) => {
    res.json({ estado: 'ok' }); // para comprobar rapido que la api responde
});

// todo lo que llega a /api/apuestas pasa primero por el token: sin token valido responde 401
app.use('/api/apuestas', autenticar, crearRutasApuestas(apuestaService));

app.use(rutaNoEncontrada); // 4. si ninguna ruta respondio: 404 propio
app.use(manejadorErrores); // 5. siempre al final: traduce cualquier error a (error)

module.exports = app;