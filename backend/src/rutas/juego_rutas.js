const express = require('express');

function crearRouterJuegos(servicio, proteger) {
    const router = express.Router();

    // Ver el catalogo es publico: lo usa la pagina de inicio
    router.get('/', async (req, res) => {
        res.json(await servicio.listar()); // 200 con la lista
    });

    router.get('/:id', async (req, res) => {
        res.json(await servicio.obtener(req.params.id)); // 200, o 404 desde el servicio
    });

    // Crear, editar y borrar pasan primero por proteger (el middleware del token)
    router.post('/', proteger, async (req, res) => {
        const juego = await servicio.crear(req.body);
        res.status(201) // 201 Created
            .location(`${req.baseUrl}/${juego.id}`) // header Location: /api/juegos/<id>
            .json(juego);
    });

    router.put('/:id', proteger, async (req, res) => {
        res.json(await servicio.reemplazar(req.params.id, req.body));
    });

    router.patch('/:id', proteger, async (req, res) => {
        res.json(await servicio.actualizar(req.params.id, req.body));
    });

    router.delete('/:id', proteger, async (req, res) => {
        await servicio.eliminar(req.params.id);
        res.status(204).end(); // 204 no content: se borro y no hay nada que devolver
    });

    return router;
}

module.exports = crearRouterJuegos;