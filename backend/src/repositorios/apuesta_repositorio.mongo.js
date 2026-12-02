const Apuesta = require('../modelos/apuesta.modelo');

class ApuestaRepositorioMongo {
    async listar(usuarioId = null) {
        const filtro = usuarioId ? { usuarioId } : {};
        const apuestas = await Apuesta.find(filtro).sort({ fecha: -1 }).lean();
        return apuestas.map(a => this._aObjeto(a));
    }

    async buscarPorId(id) {
        return this._aObjeto(await Apuesta.findById(id).lean());
    }

    async crear(datos) {
        const apuesta = await Apuesta.create(datos);
        return this._aObjeto(apuesta.toObject());
    }

    async reemplazar(id, datos) {
        const apuesta = await Apuesta.findOneAndReplace({ _id: id }, datos, {
            returnDocument: 'after', runValidators: true
        }).lean();
        return this._aObjeto(apuesta);
    }

    async actualizar(id, cambios) {
        const apuesta = await Apuesta.findByIdAndUpdate(id, { $set: cambios }, {
            new: true, runValidators: true
        }).lean();
        return this._aObjeto(apuesta);
    }

    async eliminar(id) {
        const eliminada = await Apuesta.findByIdAndDelete(id).lean();
        return eliminada !== null;
    }

    async eliminarDeUsuario(usuarioId) {     // Cuando se borra una cuenta, también se borran sus apuestas
        await Apuesta.deleteMany({ usuarioId });
    }

    // Convierte lo que devuelve MongoDB en lo que espera el frontend:
    // "id" como texto en vez de "_id", y sin "__v" (número de versión interno de Mongo)
    _aObjeto(documento) {
        if (!documento) return null;
        const { _id, __v, ...resto } = documento;
        return { id: String(_id), ...resto };
    }
}

module.exports = ApuestaRepositorioMongo;
