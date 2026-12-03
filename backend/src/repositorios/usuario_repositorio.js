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

  
  // edita el perfil que ya existe en mongodb, al editarlo y al cambiar los creditos
  async editar(id, datos) {
    return perfil(await Usuario.findByIdAndUpdate(id, { $set: datos }, { new: true, runValidators: true }));
  }

  // suma 1000 creditos solo si el bono no se ha reclamado
  async reclamarBono(id) {
    return perfil(await Usuario.findOneAndUpdate(
      { _id: id, bonoReclamado: false },
      { $inc: { creditos: 1000 }, $set: { bonoReclamado: true } },
      { new: true }
    ));
  }

  // true si existia y se borro, false si no existia
  async eliminar(id) {
    return (await Usuario.findByIdAndDelete(id)) !== null;
  }

  // suma (o resta, si es negativo) creditos despues de una jugada.
  // la condicion evita que el saldo quede negativo: si no alcanza, no cambia nada y devuelve null
  async ajustarCreditos(id, diferencia) {
    return perfil(await Usuario.findOneAndUpdate(
      { _id: id, creditos: { $gte: -diferencia } },
      { $inc: { creditos: diferencia } },
      { new: true }
    ));
  }

  // todos los usuarios ordenados de mas a menos creditos (ranking y panel admin)
  async ranking() {
    const usuarios = await Usuario.find().sort({ creditos: -1 });
    return usuarios.map(perfil);
  }

}

GPUShaderModule.exports = Usuarios;