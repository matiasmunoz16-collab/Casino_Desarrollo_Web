function numeroDeFormulario(valor) {
    if (typeof valor === 'number') return valor;
    if (typeof valor === 'string' && valor.trim() !== '') return Number(valor);
    return NaN;
}

const ErrorApi = require('../errores/ErrorApi');

const TIPOS = ['Ruleta', 'Blackjack', 'Otro'];
const ESTADOS = ['activo', 'inactivo'];
const CAMPOS = ['nombre', 'tipo', 'descripcion', 'imagen', 'apuestaMin', 'apuestaMax', 'estado']; // los que se pueden cambiar

class JuegoServicio {
    constructor(repositorio) {
        this.repositorio = repositorio; // inyeccion de dependencias: no crea el repositorio, lo recibe
    }

    async listar() {
        return this.repositorio.listar();
    }

    async obtener(id) {
        const juego = await this.repositorio.buscarPorId(id);
        if (!juego) {
            throw new ErrorApi(404, 'El juego no existe.');
        }
        return juego;
    }

    async crear(datos) {
        const juego = this._validar(datos); // 400 si falta algo o viene mal
        await this._revisarNombreLibre(juego.nombre); // 409 si el nombre ya existe
        return this.repositorio.crear(juego);
    }

    async reemplazar(id, datos) { // PUT: exige el juego completo
        await this.obtener(id); // 404 si no existe
        const juego = this._validar(datos);
        await this._revisarNombreLibre(juego.nombre, id);
        const guardado = await this.repositorio.reemplazar(id, juego);
        if (!guardado) throw new ErrorApi(404, 'El juego no existe.');
        return guardado;
    }

    async actualizar(id, cambios) { // PATCH: solo los campos que se envian
        const actual = await this.obtener(id);
        const enviados = this._filtrarCampos(cambios);
        if (Object.keys(enviados).length === 0) {
            throw new ErrorApi(400, 'No enviaste ningún campo para cambiar.');
        }

        const juego = this._validar({ ...actual, ...enviados }); // valida cómo quedaria el juego completo
        if (enviados.nombre !== undefined) {
            await this._revisarNombreLibre(juego.nombre, id);
        }

        const limpios = {};
        Object.keys(enviados).forEach((campo) => { limpios[campo] = juego[campo]; }); // solo guarda lo enviado ya limpio
        const guardado = await this.repositorio.actualizar(id, limpios);
        if (!guardado) throw new ErrorApi(404, 'El juego no existe.');
        return guardado;
    }

    async eliminar(id) {
        const eliminado = await this.repositorio.eliminar(id);
        if (!eliminado) {
            throw new ErrorApi(404, 'El juego no existe.');
        }
    }

    // Deja solo los campos permitidos (si llega id u otra cosa, se ignora).
    _filtrarCampos(datos) {
        const resultado = {};
        if (datos && typeof datos === 'object') {
            CAMPOS.forEach((campo) => {
                if (datos[campo] !== undefined) resultado[campo] = datos[campo];
            });
        }
        return resultado;
    }


    _validar(datos) {
        if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
            throw new ErrorApi(400, 'El cuerpo de la petición debe ser un objeto JSON.');
        }

        const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
        if (nombre.length < 2) {
            throw new ErrorApi(400, 'El nombre debe tener al menos 2 caracteres.');
        }
        if (nombre.length > 30) {
            throw new ErrorApi(400, 'El nombre no puede superar los 30 caracteres.');
        }

        if (!TIPOS.includes(datos.tipo)) {
            throw new ErrorApi(400, 'El tipo debe ser Ruleta, Blackjack u Otro.');
        }

        const descripcion = datos.descripcion ?? ''; // si no viene queda vacia
        if (typeof descripcion !== 'string' || descripcion.trim().length > 200) {
            throw new ErrorApi(400, 'La descripción debe ser un texto de máximo 200 caracteres.');
        }

        const imagen = datos.imagen ?? '';
        if (typeof imagen !== 'string' || (imagen !== '' && !imagen.startsWith('data:image/'))) {
            throw new ErrorApi(400, 'La imagen no es válida.');
        }
        if (imagen.length > 400000) { // aprox. 290 KB
            throw new ErrorApi(400, 'La imagen es muy pesada. Usa una de menos de 290 KB.');
        }

        const apuestaMin = numeroDeFormulario(datos.apuestaMin);
        const apuestaMax = numeroDeFormulario(datos.apuestaMax);
        if (!Number.isFinite(apuestaMin) || apuestaMin <= 0) {
            throw new ErrorApi(400, 'La apuesta mínima debe ser un número mayor que 0.');
        }
        if (!Number.isFinite(apuestaMax) || apuestaMax <= apuestaMin) {
            throw new ErrorApi(400, 'La apuesta máxima debe ser un número mayor que la mínima.');
        }

        const estado = datos.estado ?? 'activo';
        if (!ESTADOS.includes(estado)) {
            throw new ErrorApi(400, 'El estado debe ser activo o inactivo.');
        }

        return { nombre, tipo: datos.tipo, descripcion: descripcion.trim(), imagen, apuestaMin, apuestaMax, estado };
    }

    async _revisarNombreLibre(nombre, idActual = null) {
        const otro = await this.repositorio.buscarPorNombre(nombre);
        if (otro && otro.id !== idActual) { // si es el mismo juego que se edita no cuenta como repetido
            throw new ErrorApi(409, 'Ya existe un juego con ese nombre.');
        }
    }
}

module.exports = JuegoServicio;