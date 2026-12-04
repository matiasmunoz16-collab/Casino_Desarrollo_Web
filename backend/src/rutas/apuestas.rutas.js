const express = require('express');

// recibe el servicio por parametro (no lo crea): se lo entrega app.js
function crearRutasApuestas(apuestaService) {
    // router = un "mini servidor" solo para apuestas.
    const router = express.Router();

    // 200 con la lista (solo las propias; el admin ve todas)
    // la usa el historial y el panel admin
    router.get('/', async (req, res) => {
        res.json(await apuestaService.listar(req.usuario)); // res.json responde 200 por defecto
    });

    router.get('/:id', async (req, res) => {
        res.json(await apuestaService.obtener(req.params.id, req.usuario));
    });
    
    // la usan la ruleta y el blackjack para guardar cada jugada
    // req.body = el JSON que mandó el frontend
    router.post('/', async (req, res) => {
        const apuesta = await apuestaService.crear(req.body, req.usuario);
        res.status(201).location(`${req.baseUrl}/${apuesta.id}`).json(apuesta);
    });

    // reemplaza la apuesta completa
    router.put('/:id', async (req, res) => {
        res.json(await apuestaService.reemplazar(req.params.id, req.body, req.usuario));
    });

    // cambia solo lo enviado
    // la usa el historial para guardar la nota: { "nota": "..." }
    router.patch('/:id', async (req, res) => {
        res.json(await apuestaService.actualizar(req.params.id, req.body, req.usuario));
    });

    // 204 = "hecho, sin contenido" (no se manda cuerpo)
    // la usa el botón eliminar del historial
    router.delete('/:id', async (req, res) => {
        await apuestaService.eliminar(req.params.id, req.usuario);
        res.status(204).end();
    });

    return router;
}

module.exports = crearRutasApuestas;
