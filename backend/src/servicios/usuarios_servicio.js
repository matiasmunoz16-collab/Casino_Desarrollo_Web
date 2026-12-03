//se implementara el registrar() y entrar() a futuro

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const ErrorApi = require('../errores/ErrorApi');

// Normaliza los datos tanto en registro como en edición para que las reglas coincida
function validarPerfil(datos) {
  const nombre = typeof datos?.nombre === 'string' ? datos.nombre.trim() : '';
  const email = typeof datos?.email === 'string' ? datos.email.trim().toLowerCase() : '';
  if (nombre.length < 3 || nombre.length > 50 || nombre.includes('@')) {
    throw new ErrorApi(400, 'Usa un nombre de 3 a 50 caracteres sin @.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErrorApi(400, 'Correo inválido.');
  return { nombre, nombreClave: nombre.toLowerCase(), email };
}

class ServicioUsuarios {
  constructor(repo, secreto) {
    this.repo = repo;
    this.secreto = secreto;
  }

  // sub identifica al dueño del token. expiresIn limita el tiempo durante el cual 
  sesion(usuario) {
    const token = jwt.sign({}, this.secreto, { subject: usuario.id, expiresIn: '1h', algorithm: 'HS256' });
    return { usuario, token };
  }

  async registrar(datos) {
    const perfil = validarPerfil(datos);
    const clave = datos.password;
    if (typeof clave !== 'string' || clave.length < 5 || Buffer.byteLength(clave) > 72) {
      throw new ErrorApi(400, 'La clave debe tener al menos 5 caracteres y hasta 72 bytes.');
    }
    // bcrypt genera una sal al crear el hash. MongoDB recibe el resultado
    const passwordHash = await bcrypt.hash(clave, 12);
    return this.sesion(await this.repo.crear({ ...perfil, passwordHash }));
  }

  async entrar(datos) {
    const identificador = typeof datos?.identificador === 'string' ? datos.identificador.trim().toLowerCase() : '';
    const clave = datos?.password;
    if (!identificador || typeof clave !== 'string' || !clave) {
      throw new ErrorApi(400, 'Falta el identificador o la clave.');
    }
    if (Buffer.byteLength(clave) > 72) {
      throw new ErrorApi(401, 'Usuario o contraseña incorrectos.');
    }

    const cuenta = await this.repo.credenciales(identificador);
    if (!cuenta || !await bcrypt.compare(clave, cuenta.hash)) {
      throw new ErrorApi(401, 'Usuario o contraseña incorrectos.');
    }
    return this.sesion(cuenta.usuario);
  }

  // actual viene del token verificado
  comprobarDueno(actual, solicitado) {
    if (typeof solicitado !== 'string' || !/^[0-9a-f]{24}$/i.test(solicitado)) {
      throw new ErrorApi(400, 'Identificador inválido.');
    }
    if (actual !== solicitado.toLowerCase()) throw new ErrorApi(403, 'Acceso denegado.');
  }

  async obtener(actual, id) {
    this.comprobarDueno(actual, id);
    const usuario = await this.repo.buscar(id);
    if (!usuario) throw new ErrorApi(404, 'Usuario inexistente.');
    return usuario;
  }

  async editar(actual, id, datos) {
    this.comprobarDueno(actual, id);
    const usuario = await this.repo.editar(id, validarPerfil(datos));
    if (!usuario) throw new ErrorApi(404, 'Usuario inexistente.');
    return usuario;
  }
   // Comprueba el dueño y delega la actualización condicional del sald
  async bono(actual, id) {
    this.comprobarDueno(actual, id);
    const usuario = await this.repo.reclamarBono(id);
    if (usuario) return usuario;

    if (!await this.repo.buscar(id)) {
      throw new ErrorApi(404, 'Usuario inexistente.');
    }
    throw new ErrorApi(409, 'Bono no disponible.');
  }

  async eliminar(actual, id) {
    this.comprobarDueno(actual, id);
    if (!await this.repo.eliminar(id)) throw new ErrorApi(404, 'Usuario inexistente.');
  }

  // guarda el saldo despues de jugar
  // eso si revisa que sea la cuenta del jugador y que sea valido el numero
  async actualizarCreditos(actual, id, datos) {
    this.comprobarDueno(actual, id);
    const creditos = Number(datos?.creditos);
    if (!Number.isFinite(creditos) || creditos < 0) {
      throw new ErrorApi(400, 'Los creditos deben ser un numero mayor o igual a 0.');
    }
    const usuario = await this.repo.editar(id, { creditos });
    if (!usuario) throw new ErrorApi(404, 'Usuario inexistente.');
    return usuario;
  }

  async ranking() { return this.repo.ranking(); }
}
  module.exports = ServicioUsuarios;
