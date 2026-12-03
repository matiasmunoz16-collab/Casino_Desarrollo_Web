const CLAVE_TOKEN = 'casino_delfines_token'; // donde el adaptador de usuarios guarda el token al iniciar sesion

class ApiJuegoRepository extends JuegoRepository {
    constructor(urlBase) {
        super();
        this.urlBase = urlBase; // por ejemplo /api/juegos
    }

    async listar() {
        return this._pedir('GET', this.urlBase); // 200 con la lista de juegos
    }

    async crear(juego) {
        const { id, ...datos } = juego; // el id lo genera MongoDB, no el navegador
        const creado = await this._pedir('POST', this.urlBase, datos); // 201 con el juego creado
        Object.assign(juego, creado); // el servicio devuelve este mismo objeto: asi queda con el id real
    }

    async editar(juego) {
        const { id, ...datos } = juego;
        const actualizado = await this._pedir('PUT', `${this.urlBase}/${id}`, datos); // reemplaza el juego completo
        Object.assign(juego, actualizado);
    }

    async eliminar(id) {
        await this._pedir('DELETE', `${this.urlBase}/${id}`); // 204 sin cuerpo
    }

    // Hace la petición y traduce la respuesta, si la API responde error , lanza ese mensaje
    // para que el controlador lo muestre igual que antes
    async _pedir(metodo, url, cuerpo) {
        const headers = { 'Accept': 'application/json' };
        if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';

        const token = this._leerToken();
        if (token) headers['Authorization'] = `Bearer ${token}`; // crear, editar y borrar exigen sesion

        let respuesta;
        try {
            respuesta = await fetch(url, {
                method: metodo,
                headers,
                body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined
            });
        } catch (e) {
            throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.'); // sin red o API caida
        }

        if (respuesta.status === 204) return null; // Delete: no hay cuerpo

        const datos = await respuesta.json().catch(() => null); // por si el cuerpo no es JSON
        if (!respuesta.ok) {
            throw new Error(datos?.error || `Error ${respuesta.status} al hablar con el servidor.`);
        }
        return datos;
    }

    _leerToken() {
        try {
            return localStorage.getItem(CLAVE_TOKEN); // el token si puede vivir en el navegador, los juegos ya no
        } catch (e) {
            return null;
        }
    }
}