const ErrorHttp = require('../errores/ErrorHttp');

const ID_ADMIN = 'admin';                                   // id fijo de la cuenta administrador
const RESULTADOS = ['ganada', 'perdida', 'pendiente'];      // unicos resultados validos
const CAMPOS = ['juego', 'monto', 'resultado', 'ganancia', 'fecha', 'nota']; // campos que se pueden cambiar con patch

class ApuestaService {
    constructor(apuestaRepositorio, usuarioRepositorio) {     // recibe: el de apuestas (para guardarlas) y el de usuarios (para revisar el saldo).
        this.apuestas = apuestaRepositorio;
        this.usuarios = usuarioRepositorio;
    }

    async listar(usuarioActual) { // El admin ve todas las apuestas, en cambio un jugador solo las suyas
        if (usuarioActual.id === ID_ADMIN) return this.apuestas.listar();
        return this.apuestas.listar(usuarioActual.id);
    }

    async obtener(id, usuarioActual) { // 404 si no existe; 403 si es de otro (el admin sí puede verla)
        const apuesta = await this.apuestas.buscarPorId(id);
        if (!apuesta) throw ErrorHttp.noEncontrado('La apuesta no existe.');
        if (apuesta.usuarioId !== usuarioActual.id && usuarioActual.id !== ID_ADMIN) {
            throw ErrorHttp.prohibido('Esta apuesta no te pertenece.');
        }
        return apuesta;
    }

    async crear(datos, usuarioActual) { //guarda cada jugada de ruleta y blackjack
        const apuesta = this._validar(datos); // capa de validación

        const usuario = await this.usuarios.buscarPorId(usuarioActual.id); // Se busca al usuario del token para conocer su saldo actual
        if (!usuario) throw ErrorHttp.noAutenticado('Tu cuenta ya no existe.');

        // REGLA DEL NEGOCIO: no se puede apostar más de lo que se tiene -> 400
        if (apuesta.monto > usuario.creditos) { //no se puede apostar más de lo que se tiene
            throw ErrorHttp.solicitudInvalida('No tienes créditos suficientes para esa apuesta.');
        }

        // el dueño es siempre el usuario del token. si el frontend mando otro
        // usuarioId en el cuerpo, aqui se sobrescribe y se ignora.
        return this.apuestas.crear({ ...apuesta, usuarioId: usuarioActual.id });
    }

    // reemplaza la apuesta completa (exige todos los campos)
    async reemplazar(id, datos, usuarioActual) {
        await this._verificarDueno(id, usuarioActual); // 404 o 403 si corresponde
        const apuesta = this._validar(datos);
        return this.apuestas.reemplazar(id, { ...apuesta, usuarioId: usuarioActual.id });
    }

    // cambia solo lo que se envía.
    // el frontend lo usa para guardar la nota del historial: { "nota": "..." }
    async actualizar(id, cambios, usuarioActual) {
        const actual = await this._verificarDueno(id, usuarioActual);

        // se queda solo con los campos permitidos que llegaron
        const enviados = {};
        if (cambios && typeof cambios === 'object') {
            CAMPOS.forEach(campo => { if (cambios[campo] !== undefined) enviados[campo] = cambios[campo]; });
        }
        if (Object.keys(enviados).length === 0) {
            throw ErrorHttp.solicitudInvalida('Envía al menos un campo para actualizar.');
        }

        // mezcla la apuesta actual con los cambios y valida el resultado completo
        // (así no puede quedar una apuesta inválida aunque solo se cambie un campo)
        const { id: _id, usuarioId, ...datosActuales } = actual;
        const apuesta = this._validar({ ...datosActuales, ...enviados });

        // guarda solo los campos que se cambiaron, ya validados
        const cambiosValidados = {};
        Object.keys(enviados).forEach(campo => { cambiosValidados[campo] = apuesta[campo]; });
        return this.apuestas.actualizar(id, cambiosValidados);
    }

    // solo el dueño puede borrar
    async eliminar(id, usuarioActual) {
        await this._verificarDueno(id, usuarioActual);
        await this.apuestas.eliminar(id);
    }

    // borra todas las apuestas de un usuario (cuando elimina su cuenta)
    async eliminarDeUsuario(usuarioId) {
        await this.apuestas.eliminarDeUsuario(usuarioId);
    }

    // funciones internas (el "_" indica que son de uso interno)

    // ni el admin puede modificar apuestas ajenas (solo verlas).
    async _verificarDueno(id, usuarioActual) {
        const apuesta = await this.apuestas.buscarPorId(id);
        if (!apuesta) throw ErrorHttp.noEncontrado('La apuesta no existe.');
        if (apuesta.usuarioId !== usuarioActual.id) {
            throw ErrorHttp.prohibido('Esta apuesta no te pertenece.');
        }
        return apuesta;
    }

    // revisa antes de llegar a la base, con mensajes claros, y devuelve la apuesta "limpia".
    _validar(datos) {
        // el cuerpo tiene que ser un objeto json
        if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
            throw ErrorHttp.solicitudInvalida('El cuerpo de la petición debe ser un objeto JSON.');
        }

        // juego: texto, no vacío, máx. 30
        const juego = typeof datos.juego === 'string' ? datos.juego.trim() : '';
        if (juego === '' || juego.length > 30) {
            throw ErrorHttp.solicitudInvalida('Indica el juego de la apuesta.');
        }

        // monto: numero mayor que 0. Number() acepta también "200" escrito como texto
        const monto = Number(datos.monto);
        if (!Number.isFinite(monto) || monto <= 0) {
            throw ErrorHttp.solicitudInvalida('El monto debe ser un número mayor que 0.');
        }

        // resultado: uno de los 3 validos; si no viene, "pendiente"
        const resultado = datos.resultado === undefined ? 'pendiente' : datos.resultado;
        if (!RESULTADOS.includes(resultado)) {
            throw ErrorHttp.solicitudInvalida('El resultado debe ser ganada, perdida o pendiente.');
        }

        // ganancia: número >= 0; si no viene, 0
        const ganancia = datos.ganancia === undefined ? 0 : Number(datos.ganancia);
        if (!Number.isFinite(ganancia) || ganancia < 0) {
            throw ErrorHttp.solicitudInvalida('La ganancia debe ser un número mayor o igual a 0.');
        }

        // fecha: fecha válida; si no viene, ahora
        const fecha = datos.fecha === undefined ? new Date() : new Date(datos.fecha);
        if (Number.isNaN(fecha.getTime())) {
            throw ErrorHttp.solicitudInvalida('La fecha no es válida.');
        }

        // nota: texto de max. 100 caracteres
        if (datos.nota !== undefined && typeof datos.nota !== 'string') {
            throw ErrorHttp.solicitudInvalida('La nota debe ser texto.');
        }
        const nota = (datos.nota || '').trim();
        if (nota.length > 100) {
            throw ErrorHttp.solicitudInvalida('La nota no puede superar los 100 caracteres.');
        }

        // el dueño lo pone crear() con el id del token
        return { juego, monto, resultado, ganancia, fecha, nota };
    }
}

module.exports = ApuestaService;
