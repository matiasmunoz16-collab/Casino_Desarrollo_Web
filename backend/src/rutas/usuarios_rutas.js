
//va a traducior la peticiones del usuario en HTTP en llamadas del servicio
//usando node con express y nececita service
const express = require('express');

exports.auth = servicio => {
  const router = express.Router();
  router.post('/registro', async (req, res) => {
    const sesion = await servicio.registrar(req.body);
    // 201 indica creación. Location apunta al perfil recién creado.
    res.location('/api/usuarios/' + sesion.usuario.id).status(201).json(sesion);
  });
  router.post('/login', async (req, res) => res.json(await servicio.entrar(req.body)));
  return router;
};

exports.usuarios = servicio => {
  const router = express.Router();
  router.get('/', async (req, res) => res.json([await servicio.obtener(req.usuario.id, req.usuario.id)]));
  // el ranking tiene una ruta fija que debe ir antes de /:id, que acepta cualquier segmento.
  router.get('/ranking', async (req, res) => res.json(await servicio.ranking()));
  router.get('/:id', async (req, res) => res.json(await servicio.obtener(req.usuario.id, req.params.id)));
  router.put('/:id', async (req, res) => res.json(await servicio.editar(req.usuario.id, req.params.id, req.body))); // actualiza el saldo despues de una jugada
  router.patch('/:id', async (req, res) => res.json(await servicio.actualizarCreditos(req.usuario.id, req.params.id, req.body)));
  router.post('/:id/bonos', async (req, res) => res.json(await servicio.bono(req.usuario.id, req.params.id)));
  router.delete('/:id', async (req, res) => {
    await servicio.eliminar(req.usuario.id, req.params.id);
    // 204 confirma el borrado sin enviar un cuerpo.
    res.sendStatus(204);
  });
  return router;
};
