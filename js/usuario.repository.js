class UsuarioRepository {
    async listar() { throw new Error('No implementado'); }
    async crear(usuario) { throw new Error('No implementado'); }
    async editar(usuario) { throw new Error('No implementado'); }
    async eliminar(id) { throw new Error('No implementado'); }
    async obtenerSesion() { throw new Error('No implementado'); }
    async guardarSesion(usuario) { throw new Error('No implementado'); }
    async cerrarSesion() { throw new Error('No implementado'); }
}

class LocalStorageUsuarioRepository extends UsuarioRepository {
    constructor(){
        super ();
        this.claveUsuarios = 'casino_delfines_usuarios';
        this.claveSesion = 'casino_delfines_sesion';
    }

    async listar() {
        const datos = localStorage.getItem(this.claveUsuarios);
        if(!datos) {
            const iniciales = [
                { id: 'u1', nombre: 'DelfinMaestro', email: 'maestro@delfines.cl', password: '12345', creditos: 50250, bonoReclamado: true },
                { id: 'u2',nombre: 'CarlosPro99', email: 'carlos@delfines.cl', password: '12345', creditos: 42100, bonoReclamado: true },
                { id: 'admin', nombre: 'admin', email: 'admin@casino.cl', password: '1234', creditos: 0, bonoReclamado: true }
            ];
            localStorage.setItem(this.claveUsuarios, JSON.stringify(iniciales));
            return iniciales;
        }
        const usuarios = JSON.parse(datos);
        if (!usuarios.some(u => u.id === 'admin')) {
            usuarios.push({ id: 'admin', nombre: 'admin', email: 'admin@casino.cl', password: '1234', creditos: 0, bonoReclamado: true });
            localStorage.setItem(this.claveUsuarios, JSON.stringify(usuarios));
        }
        return usuarios;
    }

    async crear(usuario) {
         const usuarios = await this.listar();
        usuarios.push(usuario);
        localStorage.setItem(this.claveUsuarios, JSON.stringify(usuarios));
        return usuario;
    }

    async editar(usuarioActualizado) {
        const usuarios = await this.listar();
        const index = usuarios.findIndex(u => u.id === usuarioActualizado.id);
        if (index === -1) throw new Error('Usuario no encontrado');
        usuarios[index] = usuarioActualizado;
        localStorage.setItem(this.claveUsuarios, JSON.stringify(usuarios));
        return usuarioActualizado;
    }

    async eliminar(id) {
        const usuarios = await this.listar();
        const filtrados = usuarios.filter(u => u.id !== id);
        localStorage.setItem(this.claveUsuarios, JSON.stringify(filtrados));
        return true;
    }

    async obtenerSesion() {
        const sesion = localStorage.getItem(this.claveSesion);
        return sesion ? JSON.parse(sesion) : null; 
    }

    async guardarSesion(usuario) {
        localStorage.setItem(this.claveSesion, JSON.stringify(usuario));
        return usuario;
    }

    async cerrarSesion() {
        localStorage.removeItem(this.claveSesion);
        return true;
    }
}

// cumple lo mimso que LocalStorageUsuarioRepository, mas iniciarsesion y registrar.
// guarda el token en 'casino_delfines_token': ahi lo leen los adaptadores de juegos y apuestas.

const CLAVE_TOKEN_USUARIOS = 'casino_delfines_token';

// Envia cada peticion al servidor con el token del usuario y avisa si hubo un error
async function pedirApiUsuarios(metodo, ruta, cuerpo) {
    const cabeceras = {};
    const token = localStorage.getItem(CLAVE_TOKEN_USUARIOS);
    if (token) cabeceras['Authorization'] = 'Bearer ' + token;
    if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';

    let respuesta;
    try {
        respuesta = await fetch('/api' + ruta, {
            method: metodo,
            headers: cabeceras,
            body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined
        });
    } catch (e) {
        throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.');
    }

    if (respuesta.status === 204) return null;

    let datos = null;
    try { datos = await respuesta.json(); } catch (e) { datos = null; }

    if (!respuesta.ok) {
        // token vencido o invalido: se cierra la sesion guardada
        if (respuesta.status === 401 && token && !ruta.startsWith('/auth/')) {
            localStorage.removeItem(CLAVE_TOKEN_USUARIOS);
            localStorage.removeItem('casino_delfines_sesion');
        }
        throw new Error((datos && datos.error) || 'Ocurrió un error en el servidor.');
    }
    return datos;
}

class ApiUsuarioRepository extends UsuarioRepository {
    constructor() {
        super();
        this.claveSesion = 'casino_delfines_sesion';
    }

    // todos los usuarios ordenados por creditos (ranking y panel admin)
    async listar() {
        return await pedirApiUsuarios('GET', '/usuarios/ranking');
    }

    async crear(usuario) {
        return await this.registrar(usuario);
    }

    // guarda los cambios del usuario en la API:
    // nombre y correo con PUT, el bono con POST /bonos y los creditos con PATCH
    async editar(usuario) {
        let actualizado = await pedirApiUsuarios('PUT', '/usuarios/' + usuario.id, {
            nombre: usuario.nombre,
            email: usuario.email
        });
        if (usuario.bonoReclamado && !actualizado.bonoReclamado) {
            actualizado = await pedirApiUsuarios('POST', '/usuarios/' + usuario.id + '/bonos');
        }
        if (Number(usuario.creditos) !== actualizado.creditos) {
            actualizado = await pedirApiUsuarios('PATCH', '/usuarios/' + usuario.id, { creditos: Number(usuario.creditos) });
        }
        return actualizado;
    }

    async eliminar(id) {
        await pedirApiUsuarios('DELETE', '/usuarios/' + id);
        return true;
    }

    async obtenerSesion() {
        const sesion = localStorage.getItem(this.claveSesion);
        if (!sesion || !localStorage.getItem(CLAVE_TOKEN_USUARIOS)) return null;
        return JSON.parse(sesion);
    }

    async guardarSesion(usuario) {
        localStorage.setItem(this.claveSesion, JSON.stringify(usuario));
        return usuario;
    }

    async cerrarSesion() {
        localStorage.removeItem(this.claveSesion);
        localStorage.removeItem(CLAVE_TOKEN_USUARIOS);
        return true;
    }

    // login y registro la API revisa la clave y devuelve (usuario y token)
    async iniciarSesion(identificador, password) {
        const { usuario, token } = await pedirApiUsuarios('POST', '/auth/login', { identificador, password });
        return this._guardarToken(usuario, token);
    }

    async registrar(datos) {
        const { usuario, token } = await pedirApiUsuarios('POST', '/auth/registro', {
            nombre: datos.nombre, email: datos.email, password: datos.password
        });
        return this._guardarToken(usuario, token);
    }

    async _guardarToken(usuario, token) {
        localStorage.setItem(CLAVE_TOKEN_USUARIOS, token);
        await this.guardarSesion(usuario);
        return usuario;
    }
}