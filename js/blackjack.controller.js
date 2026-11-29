function crearBlackjackController(blackjackService, apuestasService, usuarioService) {
    return {
        monto: '', // creditos que apuesta el jugador
        ultimaPartida: null, // cartas y puntos de la ultima partida
        saldo: null, // creditos del jugador
        estado: 'listo', // listo o jugando
        errorGeneral: '', // mensaje cuando algo falla
        mensaje: '', // mensaje con el resultado

        async init() {
            const sesion = await usuarioService.obtenerSesionActual(); // usuario con sesion o null
            this.saldo = sesion ? sesion.creditos : null;
        },

        async jugar() {
            this.errorGeneral = '';
            this.mensaje = '';
            this.estado = 'jugando'; // bloquea el boton mientras se juega
            try {
                const sesion = await usuarioService.obtenerSesionActual();
                const partida = blackjackService.jugar(this.monto); // el servicio reparte y decide el resultado
                await apuestasService.guardarApuesta({ // valida y guarda la apuesta en el historial
                    usuarioId: sesion ? sesion.id : null,
                    juego: 'Blackjack',
                    monto: this.monto,
                    resultado: partida.resultado,
                    ganancia: partida.ganancia,
                    fecha: new Date().toISOString()
                }, sesion ? sesion.creditos : undefined);
                const actualizada = await usuarioService.actualizarCreditos(partida.ganancia - Number(this.monto)); // suma o resta creditos
                this.saldo = actualizada.creditos;
                this.ultimaPartida = partida;
                this.mensaje = partida.resultado === 'ganada'
                    ? `¡Ganaste! ${partida.puntosJugador} contra ${partida.puntosCrupier}. Recibes ${partida.ganancia} créditos.`
                    : `Perdiste: ${partida.puntosJugador} contra ${partida.puntosCrupier}.`;
                this.$dispatch('creditos-actualizados'); // avisa al encabezado que cambio el saldo
            } catch (error) {
                this.errorGeneral = error.message; // muestra el mensaje del servicio
            } finally {
                this.estado = 'listo';
            }
        },

        textoCarta(carta) {
            return `${carta.valor}${carta.palo}`;
        },

        esRoja(carta) {
            return carta.palo === '♥' || carta.palo === '♦'; // corazones y diamantes se pintan rojos
        }
    };
}