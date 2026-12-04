document.addEventListener('alpine:init', () => {
    Alpine.data('usuarioController', () => ({
        sesionActiva: null,
        ranking: [],
        errorGeneral: '',
        mensajeExito: '',
        vistaLogin: true, 
        datosRegistro: {nombre: '', email: '' , password: '', confirmar: '' },
        datosLogin: {identificador: '', password: '' },

        async init(){
            await this.cargarSesion();
        },
        
        async cargarSesion() {
            this.sesionActiva = await window.usuarioService.obtenerSesionActual();
        },

        async cargarRanking() {
            this.ranking = await window.usuarioService.obtenerRanking();
        },

        async registrarse() {
            this.errorGeneral = '';
            try {
                await window.usuarioService.registrar(this.datosRegistro);
                window.location.href = 'index.html';
            } catch (error) {
                this.errorGeneral = error.message;
            }
        },

        async iniciarSesion() {
            this.errorGeneral = '';
            try {
                await window.usuarioService.iniciarSesion(this.datosLogin.identificador, this.datosLogin.password);
                
                if (this.datosLogin.identificador.toLowerCase() === 'admin' || this.datosLogin.identificador === 'admin@casino.cl') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'index.html';
                }
            } catch (error) {
                this.errorGeneral = error.message;
            }
        },

        async reclamarBonoBienvenida() {
            this.errorGeneral = '';
            this.mensajeExito = '';
            try {
                this.sesionActiva = await window.usuarioService.reclamarBono();
                this.mensajeExito = '¡$1.000 creditos añadidos a tu cuenta!';
            } catch (error) {
                this.errorGeneral = error.message;
            }
        },

        async salir() {
            await window.usuarioService.cerrarSesion();
            this.sesionActiva = null;
            window.location.href = 'index.html';
        },

        cambiarModo() {
            this.vistaLogin = !this.vistaLogin;
            this.errorGeneral = '';
        },
        
        enviarFormulario() {
            if (this.vistaLogin) {
            this.iniciarSesion();
        } else {
            this.registrarse();
        }
        },

        tituloFormulario() {
            return this.vistaLogin ? 'Iniciar Sesión' : 'Crear Cuenta';
        },

        textoBoton() {
            return this.vistaLogin ? 'Ingresar' : 'Crear Cuenta';
        },

        puesto(index) {
            return '#' + (index + 1);
        },

        formatoCreditos(monto) {
            return '$' + Number(monto ?? 0).toLocaleString('es-CL');
        },

        nombreJugador() {
            return this.sesionActiva ? this.sesionActiva.nombre : 'Jugador';
        },
    }));
});