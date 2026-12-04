const ErrorApi = require('../errores/ErrorApi');

module.exports = (usuarioRepositorio, emailAdmin) => async (req, res, next) => {
    const correoAdmin = (emailAdmin || '').trim().toLowerCase();
    const usuario = correoAdmin ? await usuarioRepositorio.buscar(req.usuario.id) : null;
    if (!usuario || usuario.email !== correoAdmin) {
        return next(new ErrorApi(403, 'Solo el administrador puede modificar los juegos.'));
    }
    next();
};