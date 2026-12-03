
// escribi este JNT es el middleware. Diego lo monta para juegos y Felipe lo usa para apuestas.
// o eso es por ahora  usando node con express
const jwt = require('jsonwebtoken');
const ErrorApi = require('../errores/ErrorApi');

module.exports = secreto => (req, res, next) => {
  const token = /^Bearer (\S+)$/i.exec(req.get('Authorization') || '')?.[1];

  if (!token) {
    return next(new ErrorApi(401, 'Sesión inválida o vencida.'));
  }

  let payload;
  try {
    payload = jwt.verify(token, secreto, { algorithms: ['HS256'] });
  } catch {
    return next(new ErrorApi(401, 'Sesión inválida o vencida.'));
  }

  if (typeof payload?.sub !== 'string' || !/^[0-9a-f]{24}$/i.test(payload.sub) || !Number.isFinite(payload.exp)) {
    return next(new ErrorApi(401, 'Sesión inválida o vencida.'));
  }

  req.usuario = { id: payload.sub.toLowerCase() };
  next();
};