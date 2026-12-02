
class ApuestasRepository {
    async obtener() { throw new Error('No implementado'); } // devuelve todas las apuestas
    async guardar(jugada) { throw new Error('No implementado'); } // guarda una apuesta y la devuelve con su id
    async eliminar(id) { throw new Error('No implementado'); } // elimina la apuesta con ese id
    async actualizarNota(id, nota) { throw new Error('No implementado'); } // cambia la nota de una apuesta
}

class LocalStorageApuestasRepository extends ApuestasRepository {
    constructor() {
        super(); // se usa antes de usar this en una clase hija
        this.clave = 'historial_apuestas'; // guarda las apuestas en el navegador
    }

    async obtener() {
        const datos = localStorage.getItem(this.clave); // lee el texto guardado
        return datos ? JSON.parse(datos) : []; // convierte el texto enarreglo
    }

    async guardar(jugada) {
        const historial = await this.obtener(); // trae las apuestas que ya existen
        const nueva = { ...jugada, id: Date.now() }; // copia la jugada y le da un id unico
        historial.push(nueva); // la agrega al final
        localStorage.setItem(this.clave, JSON.stringify(historial)); // guarda el arreglo actualizado como texto
        return nueva; //devuelve la apuesta con su id
    }

    async eliminar(id) {
        const historial = await this.obtener(); // trae las apuestas actuales
        const restantes = historial.filter(j => String(j.id) !== String(id)); // deja todas menos el id indicado
        localStorage.setItem(this.clave, JSON.stringify(restantes)); // guarda el resultado
    }

    async actualizarNota(id, nota) {
        const historial = await this.obtener(); // trae las apuestas actuales
        const indice = historial.findIndex(j => String(j.id) === String(id)); // busca la posicion de la apuesta
        if (indice === -1) { // si no existe pone un error
            throw new Error('No se encontró la apuesta.');
        }
        historial[indice].nota = nota; // cambia la nota
        localStorage.setItem(this.clave, JSON.stringify(historial)); // guarda el cambio
        return historial[indice]; // devuelve la apuesta actualizada
    }
}

// antes las apuestas se guardaban en localstorage (solo en ese navegador).
// ahoraa se guardan en el servidor, asi que se ven desde cualquier dispositivo.

// Clave donde se guarda el token JWT al iniciar sesión
const CLAVE_TOKEN_API = 'casino_delfines_token';

// hace una petición a /api/apuestas y devuelve la respuesta en JSON.
// si la API responde { error }, lanza un Error con ese mensaje (el historial muestra su estado de error)
async function pedirApiApuestas(metodo, ruta, cuerpo) {
    const cabeceras = {};
    const token = localStorage.getItem(CLAVE_TOKEN_API);
    if (token) cabeceras['Authorization'] = 'Bearer ' + token; // agrega el token: Authorization: Bearer <token>
    if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';

    let respuesta;
    try {
        respuesta = await fetch('/api/apuestas' + ruta, {
            method: metodo,
            headers: cabeceras,
            body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined
        });
    } catch (e) {
        throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.');
    }

    if (respuesta.status === 204) return null; // DELETE responde sin cuerpo

    let datos = null;
    try { datos = await respuesta.json(); } catch (e) { datos = null; }

    if (!respuesta.ok) {
        throw new Error((datos && datos.error) || 'Ocurrió un error en el servidor.');
    }
    return datos;
}

class ApiApuestasRepository extends ApuestasRepository {
    // ahora lee GET /api/apuestas
    async obtener() {
        return await pedirApiApuestas('GET', '');
    }

    // ahora lo lee POST, y el id lo pone MongoDB
    async guardar(jugada) {
        return await pedirApiApuestas('POST', '', jugada);
    }

    // ahora DELETE /api/apuestas/:id (responde 204)
    async eliminar(id) {
        await pedirApiApuestas('DELETE', '/' + id);
    }

    // ahora: PATCH, que cambia solo la nota
    async actualizarNota(id, nota) {
        return await pedirApiApuestas('PATCH', '/' + id, { nota });
    }
}