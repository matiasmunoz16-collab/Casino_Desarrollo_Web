const express = require('express');
const logger = require('./middlewares/logger');
const rutaNoEncontrada = require('./middlewares/rutaNoEncontrada');
const manejadorErrores = require('./middlewares/manejadorErrores');
const crearAutenticar = require('./middlewares/autenticar'); // middleware del token de matias
const crearSoloAdmin = require('./middlewares/soloAdmin'); // solo deja pasar al administrador
const JuegoRepositorioMongo = require('./repositorios/juego_repositorio.mongo');
const JuegoServicio = require('./servicios/juego_servicio');
const crearRouterJuegos = require('./rutas/juego_rutas');

// apuestas lo necesita para revisar el saldo
const UsuarioRepositorio = require('./repositorios/usuario_repositorio');

const ServicioUsuarios = require('./servicios/usuarios_servicio');
const rutasUsuarios = require('./rutas/usuarios_rutas');

// apuestas: repositorio, servicio y rutas
const ApuestaRepositorioMongo = require('./repositorios/apuesta_repositorio.mongo');
const ApuestaService = require('./servicios/apuesta_servicio');
const crearRutasApuestas = require('./rutas/apuestas.rutas');

const app = express();

app.disable('x-powered-by'); // no avisa al cliente que el servidor usa express

app.use(logger); // 1: registra cada peticion
app.use(express.json({ limit: '1mb' })); // 2: convierte el cuerpo JSON en req.body (1 MB para que quepan las imagenes de los juegos)

// 3: rutas de la API: Aqui se montan los routers de cada entidad en /api/<recurso>
app.get('/api/salud', (req, res) => {
    res.json({ estado: 'ok' }); // para comprobar rapido que la API responde
});

const proteger = crearAutenticar(process.env.JWT_SECRET); // exige un token valido


// registro y login son publicos; el resto exige token
const usuarioRepositorio = new UsuarioRepositorio();
const usuarioServicio = new ServicioUsuarios(usuarioRepositorio, process.env.JWT_SECRET);
app.use('/api/auth', rutasUsuarios.auth(usuarioServicio));
app.use('/api/usuarios', proteger, rutasUsuarios.usuarios(usuarioServicio));

// juegos: repositorio hacia servicio hacia el router
const juegoServicio = new JuegoServicio(new JuegoRepositorioMongo());
const soloAdmin = crearSoloAdmin(usuarioRepositorio, process.env.ADMIN_EMAIL); // crear, editar y borrar juegos: solo el admin
app.use('/api/juegos', proteger, crearRouterJuegos(juegoServicio, soloAdmin)); // todo juegos exige token; crear, editar y borrar ademas exigen ser admin

// necesita el de usuarios para revisar el saldo, y el correo del admin para saber quien ve todas
const apuestaService = new ApuestaService(new ApuestaRepositorioMongo(), usuarioRepositorio, process.env.ADMIN_EMAIL);
// todo lo que llega a /api/apuestas pasa primero por el token: sin token valido responde 401
app.use('/api/apuestas', proteger, crearRutasApuestas(apuestaService));

app.use(rutaNoEncontrada); // 4: si ninguna ruta respondio: 404 propio
app.use(manejadorErrores); // 5: siempre al final: traduce cualquier error a {error}

module.exports = app;