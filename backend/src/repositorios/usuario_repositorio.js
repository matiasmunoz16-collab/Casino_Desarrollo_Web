const mongoose = require('mongoose');
const Usuario = require('../modelos/usuario_model');

// Elige explícitamente los campos que pueden salir al navegador y entrega el id como texto.
function perfil(doc) {
  if (!doc) return null;
  const { nombre, email, creditos, bonoReclamado } = doc;
  return { id: doc.id, nombre, email, creditos, bonoReclamado };
}

class Usuarios {
  async conectar(uri) {
    await mongoose.connect(uri);
    // Espera los índices únicos antes de aceptar registros simultáneos.
    await Usuario.init();
  }

  async cerrar() { await mongoose.disconnect(); }

  async crear(datos) { return perfil(await Usuario.create(datos)); }

//usca por correo o nombre normalizado y devuelve el hash únicamente al servicio.
  async credenciales(identificador) {
    const campo = identificador.includes('@') ? 'email' : 'nombreClave';
    const doc = await Usuario.findOne({ [campo]: identificador }).select('+passwordHash');
    return doc && { usuario: perfil(doc), hash: doc.passwordHash };
  }

  async buscar(id) { return perfil(await Usuario.findById(id)); }


}