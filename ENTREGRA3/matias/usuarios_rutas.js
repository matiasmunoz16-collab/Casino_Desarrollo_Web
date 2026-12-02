
//va a traducior la peticiones del usuario en HTTP en llamadas del servicio
//usando node con express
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