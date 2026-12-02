const Juego = require('../modelos/juego_modelo');

class JuegoRepositorioMongo {
    async listar() {
        const juegos = await Juego.find().sort({ nombre: 1 }).lean(); // todos ordenados por nombre
        return juegos.map((j) => this._aObjeto(j));
    }

    async buscarPorId(id) {
        return this._aObjeto(await Juego.findById(id).lean()); // null si no existe
    }

    async buscarPorNombre(nombre) {
        const juego = await Juego.findOne({ nombre })
            .collation({ locale: 'es', strength: 2 }) // compara sin importar mayusculas
            .lean();
        return this._aObjeto(juego);
    }

    async crear(datos) {
        const juego = await Juego.create(datos); // aqui Mongoose valida contra el esquema
        return this._aObjeto(juego.toObject());
    }

    async reemplazar(id, datos) { // para PUT cambia el documento completo
        const juego = await Juego.findOneAndReplace({ _id: id }, datos, {
            returnDocument: 'after', // devuelve el juego ya cambiado
            runValidators: true // vuelve a revisar el esquema
        }).lean();
        return this._aObjeto(juego);
    }

    async actualizar(id, cambios) { // para PATCH cambia solo los campos enviados
        const juego = await Juego.findByIdAndUpdate(id, { $set: cambios }, {
            new: true,
            runValidators: true
        }).lean();
        return this._aObjeto(juego);
    }

    async eliminar(id) {
        const eliminado = await Juego.findByIdAndDelete(id).lean();
        return eliminado !== null; // true si existia y se borro
    }

    // Convierte el documento de MongoDB en lo que espera el frontend:
    _aObjeto(documento) {
        if (!documento) return null;
        const { _id, __v, ...resto } = documento;
        return { id: String(_id), ...resto };
    }
}

module.exports = JuegoRepositorioMongo;