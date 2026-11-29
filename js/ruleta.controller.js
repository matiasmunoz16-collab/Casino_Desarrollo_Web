function crearRuletaController(ruletaService, apuestasService, usuarioService) {
    return {
        monto: '', // creditos que apuesta el jugador
        colorElegido: 'rojo', // color al que apuesta
        ultimaTirada: null, // numero, color y resultado del ultimo giro
        saldo: null, // creditos del jugador
        estado: 'listo', // listo o girando
        errorGeneral: '', // mensaje cuando algo falla
        mensaje: '', // mensaje con el resultado

        async init() {
            const sesion = await usuarioService.obtenerSesionActual(); // usuario con sesion, o null
            this.saldo = sesion ? sesion.creditos : null;
        },

        async jugar() {
            this.errorGeneral = '';
            this.mensaje = '';
            this.estado = 'girando'; // bloquea el boton mientras se juega
            try {
                const sesion = await usuarioService.obtenerSesionActual();
                const tirada = ruletaService.jugar(this.colorElegido, this.monto); // el servicio decide el resultado
                await apuestasService.guardarApuesta({ // valida y guarda la apuesta en el historial
                    usuarioId: sesion ? sesion.id : null,
                    juego: 'Ruleta',
                    monto: this.monto,
                    resultado: tirada.resultado,
                    ganancia: tirada.ganancia,
                    fecha: new Date().toISOString()
                }, sesion ? sesion.creditos : undefined);
                const actualizada = await usuarioService.actualizarCreditos(tirada.ganancia - Number(this.monto)); // suma o resta creditos
                this.saldo = actualizada.creditos;
                this.ultimaTirada = tirada;
                this.mensaje = tirada.resultado === 'ganada'
                    ? `¡Salió el ${tirada.numero} ${tirada.color}! Ganaste ${tirada.ganancia} créditos.`
                    : `Salió el ${tirada.numero} ${tirada.color}. Perdiste ${this.monto} créditos.`;
                this.$dispatch('creditos-actualizados'); // avisa al encabezado que cambio el saldo
            } catch (error) {
                this.errorGeneral = error.message; // muestra el mensaje del servicio
            } finally {
                this.estado = 'listo';
            }
        },

        claseNumero() {
            return this.ultimaTirada ? `numero-${this.ultimaTirada.color}` : ''; // clase css segun el color
        }
    };
}