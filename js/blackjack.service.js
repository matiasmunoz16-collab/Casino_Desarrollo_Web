class BlackjackService {
    constructor() {
        this.palos = ['♠', '♥', '♦', '♣']; // los cuatro palos de la baraja
        this.valores = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']; // las 13 cartas de cada palo
    }

    crearMazo() {
        const mazo = [];
        for (const palo of this.palos) { // recorre cada palo
            for (const valor of this.valores) { // y cada valor
                mazo.push({ valor, palo }); // agrega la carta al mazo (52 en total)
            }
        }
        return mazo;
    }

    sacarCarta(mazo) {
        const indice = Math.floor(Math.random() * mazo.length); // posicion al azar
        return mazo.splice(indice, 1)[0]; // saca esa carta del mazo para que no se repita
    }

    valorMano(mano) {
        let total = 0;
        let ases = 0;
        for (const carta of mano) {
            if (carta.valor === 'A') { // el as vale 11
                total += 11;
                ases++;
            } else if (['J', 'Q', 'K'].includes(carta.valor)) { // las figuras valen 10
                total += 10;
            } else {
                total += Number(carta.valor); // las demas valen su numero
            }
        }
        while (total > 21 && ases > 0) { // pero vale 1 si con 11 se pasa de 21
            total -= 10;
            ases--;
        }
        return total;
    }

    jugarMano(mazo) {
        const mano = [this.sacarCarta(mazo), this.sacarCarta(mazo)]; // reparte dos cartas
        while (this.valorMano(mano) < 17) { // pide cartas mientras tenga menos de 17
            mano.push(this.sacarCarta(mazo));
        }
        return mano;
    }

    jugar(monto) {
        const mazo = this.crearMazo(); // mazo nuevo en cada partida
        const jugador = this.jugarMano(mazo);
        const crupier = this.jugarMano(mazo);
        const puntosJugador = this.valorMano(jugador);
        const puntosCrupier = this.valorMano(crupier);
        // gana si no se paso y el crupier se paso o tiene menos puntos (en empate gana la casa)
        const gano = puntosJugador <= 21 && (puntosCrupier > 21 || puntosJugador > puntosCrupier);
        return {
            jugador,
            crupier,
            puntosJugador,
            puntosCrupier,
            resultado: gano ? 'ganada' : 'perdida',
            ganancia: gano ? Number(monto) * 2 : 0 // si gana recibe el doble
        };
    }
}