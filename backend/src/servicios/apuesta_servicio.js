function numeroDeFormulario(valor) {
    if (typeof valor === 'number') return valor;
    if (typeof valor === 'string' && valor.trim() !== '') return Number(valor);
    return NaN;
}

const ErrorApi = require('../errores/ErrorApi'); //clase de error de Diego

const RESULTADOS = ['ganada', 'perdida', 'pendiente']; // unicos resultados validos
const CAMPOS = ['juego', 'monto', 'resultado', 'ganancia', 'fecha', 'nota']; // campos que se pueden cambiar con patch

class ApuestaService {
     constructor(apuestaRepositorio, usuarioRepositorio, emailAdmin) { // recibe el de apuestas (para guardarlas) y el de usuarios (para revisar el saldo).
        this.apuestas = apuestaRepositorio;
        this.usuarios = usuarioRepositorio;
        this.emailAdmin = (emailAdmin || '').trim().toLowerCase(); // correo de la cuenta admin
    }

    // el admin se reconoce por su correo
    async _esAdmin(usuarioActual) {
        if (!this.emailAdmin) return false;
        const usuario = await this.usuarios.buscar(usuarioActual.id);
        return !!usuario && usuario.email === this.emailAdmin;
    }

    async listar(usuarioActual) { // el admin ve todas las apuestas, en cambio un jugador solo las suyas
        if (await this._esAdmin(usuarioActual)) return this.apuestas.listar();
        return this.apuestas.listar(usuarioActual.id);
    }

    async obtener(id, usuarioActual) { // 404 si no existe; 403 si es de otro (el admin si puede verla)
        const apuesta = await this.apuestas.buscarPorId(id);
        if (!apuesta) throw new ErrorApi(404, 'La apuesta no existe.');
        if (apuesta.usuarioId !== usuarioActual.id && !(await this._esAdmin(usuarioActual))) {
            throw new ErrorApi(403, 'Esta apuesta no te pertenece.');
        }
        return apuesta;
    }

    async crear(datos, usuarioActual) { //guarda cada jugada de ruleta y blackjack
        const apuesta = this._validar(datos); // capa de validación

        const usuario = await this.usuarios.buscar(usuarioActual.id); // se busca al usuario del token para conocer su saldo actual
        if (!usuario) throw new ErrorApi(401, 'Tu cuenta ya no existe.');

        if (apuesta.monto > usuario.creditos) { //no se puede apostar más de lo que se tiene
            throw new ErrorApi(400, 'No tienes créditos suficientes para esa apuesta.');
        }

        const creada = await this.apuestas.crear({ ...apuesta, usuarioId: usuarioActual.id });

        // el saldo lo calcula el servidor a partir de la apuesta
        // si gano suma la ganancia y resta lo apostado y si perdio, resta lo apostado
        if (apuesta.resultado !== 'pendiente') {
            await this.usuarios.ajustarCreditos(usuarioActual.id, apuesta.ganancia - apuesta.monto);
        }
        return creada;
    }

    // reemplaza la apuesta completa (exige todos los campos)
    async reemplazar(id, datos, usuarioActual) {
        await this._verificarDueno(id, usuarioActual); // 404 o 403 si corresponde
        const apuesta = this._validar(datos);
        const guardado = await this.apuestas.reemplazar(id, { ...apuesta, usuarioId: usuarioActual.id });
        if (!guardado) throw new ErrorApi(404, 'La apuesta no existe.');
        return guardado;
    }

    // cambia solo lo que se envía.
    async actualizar(id, cambios, usuarioActual) {
        const actual = await this._verificarDueno(id, usuarioActual);

        // se queda solo con los campos permitidos que llegaron
        const enviados = {};
        if (cambios && typeof cambios === 'object') {
            CAMPOS.forEach(campo => { if (cambios[campo] !== undefined) enviados[campo] = cambios[campo]; });
        }
        if (Object.keys(enviados).length === 0) {
            throw new ErrorApi(400, 'Envía al menos un campo para actualizar.');
        }

        // mezcla la apuesta actual con los cambios y valida el resultado completo
        // (así no puede quedar una apuesta inválida aunque solo se cambie un campo)
        const { id: _id, usuarioId, ...datosActuales } = actual;
        const apuesta = this._validar({ ...datosActuales, ...enviados });

        // guarda solo los campos que se cambiaron, ya validados
        const cambiosValidados = {};
        Object.keys(enviados).forEach(campo => { cambiosValidados[campo] = apuesta[campo]; });
        const guardado = await this.apuestas.actualizar(id, cambiosValidados);
        if (!guardado) throw new ErrorApi(404, 'La apuesta no existe.');
        return guardado;
    }

    // solo el dueño puede borrar
    async eliminar(id, usuarioActual) {
        await this._verificarDueno(id, usuarioActual);
        const eliminada = await this.apuestas.eliminar(id);
        if (!eliminada) throw new ErrorApi(404, 'La apuesta no existe.');
    }

    // borra todas las apuestas de un usuario (cuando elimina su cuenta)
    async eliminarDeUsuario(usuarioId) {
        await this.apuestas.eliminarDeUsuario(usuarioId);
    }

    // ni el admin puede modificar apuestas ajenas (solo verlas).
    async _verificarDueno(id, usuarioActual) {
        const apuesta = await this.apuestas.buscarPorId(id);
        if (!apuesta) throw new ErrorApi(404, 'La apuesta no existe.');
        if (apuesta.usuarioId !== usuarioActual.id) {
            throw new ErrorApi(403, 'Esta apuesta no te pertenece.');
        }
        return apuesta;
    }

    // revisa antes de llegar a la base, con mensajes claros, y devuelve la apuesta "limpia".
    _validar(datos) {
        // el cuerpo tiene que ser un objeto json
        if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
            throw new ErrorApi(400, 'El cuerpo de la petición debe ser un objeto JSON.');
        }

        // juego: texto, no vacío, máx. 30
        const juego = typeof datos.juego === 'string' ? datos.juego.trim() : '';
        if (juego === '' || juego.length > 30) {
            throw new ErrorApi(400, 'Indica el juego de la apuesta.');
        }

        // monto: numero mayor que 0. Number() acepta también "200" escrito como texto
        const monto = numeroDeFormulario(datos.monto);
        if (!Number.isFinite(monto) || monto <= 0) {
            throw new ErrorApi(400, 'El monto debe ser un número mayor que 0.');
        }

        // resultado: uno de los 3 validos; si no viene, "pendiente"
        const resultado = datos.resultado === undefined ? 'pendiente' : datos.resultado;
        if (!RESULTADOS.includes(resultado)) {
            throw new ErrorApi(400, 'El resultado debe ser ganada, perdida o pendiente.');
        }

        // ganancia: número >= 0; si no viene, 0
        const ganancia = datos.ganancia === undefined ? 0 : numeroDeFormulario(datos.ganancia);
        if (!Number.isFinite(ganancia) || ganancia < 0) {
            throw new ErrorApi(400, 'La ganancia debe ser un número mayor o igual a 0.');
        }

        // fecha: fecha válida; si no viene, ahora
        const fecha = datos.fecha === undefined ? new Date() : new Date(datos.fecha);
        if (Number.isNaN(fecha.getTime())) {
            throw new ErrorApi(400, 'La fecha no es válida.');
        }

        // nota: texto de max. 100 caracteres
        if (datos.nota !== undefined && typeof datos.nota !== 'string') {
            throw new ErrorApi(400, 'La nota debe ser texto.');
        }
        const nota = (datos.nota || '').trim();
        if (nota.length > 100) {
            throw new ErrorApi(400, 'La nota no puede superar los 100 caracteres.');
        }

        // el dueño lo pone crear() con el id del token
        return { juego, monto, resultado, ganancia, fecha, nota };
    }
}

module.exports = ApuestaService;
