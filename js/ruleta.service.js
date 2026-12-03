class RuletaService {
    constructor() {
        this.numerosRojos = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]; // rojos de la ruleta
    }

    girar() {
        const numero = Math.floor(Math.random() * 37); // numero al azar entre 0 y 36
        return { numero, color: this.colorDe(numero) };
    }

    colorDe(numero) {
        if (numero === 0) { // el 0 es verde: con el pierden todos
            return 'verde';
        }
        return this.numerosRojos.includes(numero) ? 'rojo' : 'negro';
    }

    jugar(colorElegido, monto) {
        if (colorElegido !== 'rojo' && colorElegido !== 'negro') { // solo se puede apostar a estos dos colores
            throw new Error('Elige rojo o negro.');
        }
        const tirada = this.girar(); // gira la ruleta
        const gano = tirada.color === colorElegido; // gana si sale el color elegido
        return {
            ...tirada, // numero y color que salieron
            resultado: gano ? 'ganada' : 'perdida',
            ganancia: gano ? Number(monto) * 2 : 0 // si gana recibe el doble de lo apostado
        };
    }
}