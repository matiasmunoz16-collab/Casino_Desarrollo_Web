const EMAIL_ADMIN = 'admin@casino.cl'; // la cuenta admin se reconoce por su correo 
class UsuarioService {
    constructor(repo){
        this.repo = repo;
    }

    async obtenerRanking() {
        const usuarios = await this.repo.listar();
        const jugadores = usuarios.filter(u => u.email !== EMAIL_ADMIN);
        return jugadores.sort((a, b) => b.creditos - a.creditos);
    }

    async obtenerSesionAdmin() {
        const sesion = await this.repo.obtenerSesion();
        if (!sesion || sesion.email !== EMAIL_ADMIN) {
            throw new Error('Acceso solo para el administrador.');
        }
        return sesion;
    }

    async obtenerSesionActual() {
        return await this.repo.obtenerSesion();
    }

    async registrar(datos) {
            const nombre = datos.nombre ? datos.nombre.trim() : '';
            const email = datos.email ? datos.email.trim() : '';
            const password = datos.password || '';
            const confirmar = datos.confirmar || '';

            if (nombre.length < 3) {
                throw new Error('El nombre debe tener al menos 3 caracteres.');
            }
            if (!email.includes('@')){
                throw new Error('Ingresa un correo valido.');
            }
            if (password.length < 5) {
                throw new Error('La contraseña debe tener al menos 5 caracteres.');
            }
            if (password !== confirmar) {
                throw new Error('Las contraseñas no coinciden.');
            }

            // la API revisa si el nomre o correo ya existen (409), guarda la clave como hash y devuelve el token
            return await this.repo.registrar({ nombre, email, password });
    }

    async iniciarSesion(identificador, password) {
        if(!identificador || !password) {
            throw new Error('Ingresa tus datos para entrar')
        }

        // la clave se revisa en el servidor y el repositorio guarda el token
        return await this.repo.iniciarSesion(identificador.trim(), password);
    }

    async reclamarBono() {
        const sesion = await this.repo.obtenerSesion();
        if (!sesion) {
            throw new Error('Debes iniciar sesion para reclamar tus creditos.');
        }
        if (sesion.bonoReclamado) {
            throw new Error('Ya reclamaste tu bono de bienvendia.');
        }

        sesion.creditos += 1000;
        sesion.bonoReclamado = true;

        await this.repo.editar(sesion);
        await this.repo.guardarSesion(sesion);
        return sesion;
    }

    // Suma o resta créditos al usuario con sesión (positivo si gana, negativo si pierde).
    async actualizarCreditos(diferencia) {
        const sesion = await this.repo.obtenerSesion();
        if (!sesion) {
            throw new Error('Debes iniciar sesion para jugar.');
        }

        const nuevoSaldo = sesion.creditos + Number(diferencia);
        if (nuevoSaldo < 0) { // regla del caso: el saldo nunca queda negativo
            throw new Error('No tienes creditos suficientes.');
        }

        sesion.creditos = nuevoSaldo;
        await this.repo.editar(sesion);
        await this.repo.guardarSesion(sesion);
        return sesion;
    }

    async editarPerfil(id, nuevosDatos) {
        const nombre = nuevosDatos.nombre ? nuevosDatos.nombre.trim() : '';
        if (nombre.length < 3) {
            throw new Error('El nombre debe tener al menos 3 caracteres.');
        }

        const lista = await this.repo.listar();
        const usuario = lista.find(u => u.id === id);
        if (!usuario) {
            throw new Error('Usuario no encontrado.');
        }

        usuario.nombre = nombre;
        if(nuevosDatos.email && nuevosDatos.email.includes('@')) {
            usuario.email = nuevosDatos.email.trim();
        }

        await this.repo.editar(usuario);
        await this.repo.guardarSesion(usuario);
        return usuario;
    }

    async eliminarCuenta(id) {
        await this.repo.eliminar(id);
        await this.repo.cerrarSesion();
        return true;
    }

    async cerrarSesion() {
        return await this.repo.cerrarSesion();
    }
}