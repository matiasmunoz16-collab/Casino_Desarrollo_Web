# Casino Delfines

## Descripción
Casino Delfines es una página web de casino hecha para el ramo, solo con fines académicos. Se juega con créditos virtuales, no con plata real. Los jugadores se registran, reclaman un bono de bienvenida, juegan Ruleta y Blackjack, ven su historial de apuestas y aparecen en un ranking. El administrador puede manejar los juegos y ver las métricas del casino.

## Estado del proyecto (Entrega 3)
En esta entrega le agregamos un backend propio al proyecto: una API REST hecha con Node.js y Express, con base de datos MongoDB y login con JWT. El frontend de la Entrega 2 (Alpine.js y PWA) ya no guarda los datos en localStorage, ahora los pide y los guarda en la API. Para eso creamos repositorios nuevos que usan fetch, y los controladores y las vistas quedaron igual que antes.

## Información académica
* Universidad: Universidad Diego Portales
* Curso: CIT2308, Sección 02 - Desarrollo Web y Móvil
* Integrantes:

| Integrante | Parte que hizo |
| --- | --- |
| Matías Muñoz | Usuarios: modelo, servicio y rutas, registro y login con bcrypt y JWT, middleware que revisa el token |
| Diego Miranda | Base de la API (app.js, server.js, configuración, conexión a MongoDB, ErrorApi, logger, 404 y manejador de errores), CRUD de juegos con su adaptador fetch y el middleware soloAdmin |
| Felipe Miranda | CRUD de apuestas (dueño de cada apuesta y control de saldo), adaptadores fetch de apuestas y usuarios, conexión del login con el token, service worker y catálogo de endpoints |

## URL pública
* IP elástica: 34.234.232.163
* Página: http://34.234.232.163
* API: http://34.234.232.163/api

Para comprobar que la API está funcionando se puede entrar a http://34.234.232.163/api/salud, que responde `{"estado":"ok"}`. Es la misma IP elástica que usamos en la Entrega 2. Como está asociada a la instancia, no cambia aunque se reinicie el laboratorio de AWS.

## Usuarios de prueba
| Rol | Correo | Contraseña |
| --- | --- | --- |
| Jugador | jugador@casino.cl | 12345 |
| Administrador | admin@casino.cl | Admin12345 |

Con el jugador se puede probar el bono, la ruleta, el blackjack, el historial y el ranking. Con el administrador se entra al panel de admin. También se puede crear una cuenta nueva desde "Registrar cuenta"; las cuentas nuevas parten con 0 créditos y pueden reclamar el bono de 1000 créditos una sola vez.

## Video de presentación
[Video de la Entrega 3](https://youtu.be/uR8XYKUKdgc)

## Tecnologías
* Frontend: HTML, CSS, JavaScript, Alpine.js y Service Worker (PWA)
* Backend: Node.js 20, Express 5 y Mongoose 8
* Base de datos: MongoDB
* Seguridad: bcryptjs para las contraseñas, jsonwebtoken para los tokens y dotenv para las variables de entorno
* Servidor: AWS EC2 con IP elástica, nginx y pm2

## Arquitectura

```
Navegador (HTML + Alpine.js)
  controlador -> servicio -> repositorio fetch
        |
        |  fetch('/api/...') con el token en Authorization
        v
AWS EC2
  nginx (puerto 80)
    /       -> archivos del frontend
    /api/   -> API en Node.js (puerto 3000)
        |
        v
  API Express
    logger -> rutas -> autenticar (token) -> servicio -> repositorio -> modelo
    si algo falla: 404 propio o manejador de errores, siempre responden { error }
        |
        v
  MongoDB (127.0.0.1:27017)
```

El backend está separado en cuatro capas y cada una solo usa a la siguiente:

| Capa | Carpeta | Qué hace |
| --- | --- | --- |
| Rutas | backend/src/rutas/ | Reciben la petición, llaman al servicio y responden con el código HTTP |
| Servicios | backend/src/servicios/ | Tienen las reglas del negocio (validaciones, saldo, dueño). No usan req/res ni Mongoose |
| Repositorios | backend/src/repositorios/ | Son los únicos que consultan MongoDB. Devuelven `id` en vez de `_id` y sin `__v` |
| Modelos | backend/src/modelos/ | Esquemas de Mongoose, que son la primera validación de los datos |

Otras cosas de la arquitectura:
* `app.js` es la raíz de composición: es el único archivo donde se crean los repositorios y servicios con `new` y se conectan entre sí. `server.js` solo carga el .env, se conecta a MongoDB y pone a escuchar la API.
* Usamos inyección de dependencias: cada servicio recibe su repositorio en el constructor, por ejemplo `new ApuestaService(apuestaRepositorio, usuarioRepositorio, emailAdmin)`.
* Hay un router por entidad, montado en `/api/<recurso>`, con el recurso en plural y el id en la URL.
* Los errores se manejan en un solo lugar. Los servicios lanzan `ErrorApi` (una clase que extiende Error y tiene `status`), y el manejador de errores, que va al final después del 404, responde siempre `{ "error": "mensaje" }` sin mostrar el stack. También convierte los errores de Mongoose: ValidationError y CastError a 400, y los duplicados a 409.
* El logger registra el método, la URL, el código de respuesta y cuánto demoró cada petición.
* Si falta `MONGODB_URI` o `JWT_SECRET`, el servidor no parte y avisa qué variable falta.
* En el frontend, `js/main.js` sigue siendo la raíz de composición. Solo cambiamos los repositorios de localStorage por `ApiUsuarioRepository`, `ApiApuestasRepository` y `ApiJuegoRepository`, que tienen los mismos métodos.

## Estructura de carpetas
```
Casino_Desarrollo_Web/
  index.html, Login.html, Creditos.html, Ranking.html
  ruleta.html, blackjack.html, historial.html, admin.html
  manifest.json, sw.js
  ccs_front/, imagenes/
  js/
    main.js
    usuario.controller.js, usuario.service.js, usuario.repository.js
    apuestas.controller.js, apuestas.service.js, apuestas.repository.js
    ruleta y blackjack (controller y service)
    Dominio_admin/
    Dominio_Juego/   (api_repositorio.js es el adaptador fetch de juegos)
  backend/
    package.json, package-lock.json, .gitignore, .env.example
    src/
      server.js
      app.js
      config/        entorno.js
      errores/       ErrorApi.js
      middlewares/   logger.js, autenticar.js, soloAdmin.js, rutaNoEncontrada.js, manejadorErrores.js
      modelos/       usuario_model.js, juego_modelo.js, apuesta_modelo.js
      repositorios/  conexion_mongo.js, usuario_repositorio.js, juego_repositorio.mongo.js, apuesta_repositorio.mongo.js
      servicios/     usuarios_servicio.js, juego_servicio.js, apuesta_servicio.js
      rutas/         usuarios_rutas.js, juego_rutas.js, apuestas.rutas.js
```

## Modelo de datos

Colección `usuarios`:

| Campo | Tipo | Reglas |
| --- | --- | --- |
| _id | ObjectId | Lo genera MongoDB; la API lo devuelve como `id` |
| nombre | String | Obligatorio, de 3 a 50 caracteres y sin @ |
| nombreClave | String | El nombre en minúsculas, único (sirve para entrar con el nombre) |
| email | String | Obligatorio, en minúsculas y único |
| passwordHash | String | La contraseña con hash de bcrypt. Nunca se devuelve en las respuestas |
| creditos | Number | Mínimo 0, parte en 0 |
| bonoReclamado | Boolean | Parte en false |

Colección `juegos`:

| Campo | Tipo | Reglas |
| --- | --- | --- |
| nombre | String | Obligatorio, de 2 a 30 caracteres y único |
| tipo | String | Ruleta, Blackjack u Otro |
| descripcion | String | Máximo 200 caracteres |
| imagen | String | Imagen en base64, de máximo unos 290 KB |
| apuestaMin | Number | Mayor que 0 |
| apuestaMax | Number | Mayor que apuestaMin |
| estado | String | activo o inactivo, parte en activo |

Colección `apuestas`:

| Campo | Tipo | Reglas |
| --- | --- | --- |
| usuarioId | String | Dueño de la apuesta (ref a Usuario, con índice). Siempre sale del token, nunca del cuerpo |
| juego | String | Obligatorio, máximo 30 caracteres |
| monto | Number | Mayor que 0 y no puede ser mayor que los créditos del usuario |
| resultado | String | ganada, perdida o pendiente |
| ganancia | Number | Mayor o igual a 0 |
| fecha | Date | Si no viene, la fecha en que se creó |
| nota | String | Máximo 100 caracteres |

## Endpoints

Las rutas que dicen "Sí" en la columna Token necesitan la cabecera `Authorization: Bearer <token>`. Si no se manda el token, o está malo o vencido, responden 401 con `{"error":"Sesión inválida o vencida."}`. El token se obtiene al registrarse o iniciar sesión y dura 1 hora. Todos los errores vienen con el formato `{ "error": "mensaje" }`.

### Salud
| Método | Ruta | Token | Respuesta |
| --- | --- | --- | --- |
| GET | /api/salud | No | 200 `{"estado":"ok"}` |

### Autenticación
| Método | Ruta | Token | Cuerpo | Respuesta correcta | Errores |
| --- | --- | --- | --- | --- | --- |
| POST | /api/auth/registro | No | `{ nombre, email, password }` | 201 con `{ usuario, token }` y la cabecera Location | 400 si los datos están mal, 409 si el correo o el nombre ya existen |
| POST | /api/auth/login | No | `{ identificador, password }` (correo o nombre) | 200 con `{ usuario, token }` | 400 si faltan datos, 401 "Usuario o contraseña incorrectos." |

En el login se responde el mismo mensaje si el usuario no existe o si la contraseña está mala, para no dar pistas de qué cuentas existen.

### Usuarios
Todas necesitan token y cada usuario solo puede ver o cambiar su propia cuenta.

| Método | Ruta | Cuerpo | Respuesta correcta | Errores |
| --- | --- | --- | --- | --- |
| GET | /api/usuarios | - | 200 con un arreglo con el perfil propio | 401 |
| GET | /api/usuarios/ranking | - | 200 con todos los usuarios ordenados por créditos (sin contraseñas) | 401 |
| GET | /api/usuarios/:id | - | 200 con el perfil | 400 id inválido, 403 cuenta de otro, 404 no existe |
| PUT | /api/usuarios/:id | `{ nombre, email }` | 200 con el perfil actualizado | 400, 403, 404, 409 si el correo o nombre ya existe |
| POST | /api/usuarios/:id/bonos | - | 200 con el perfil y 1000 créditos más | 403, 404, 409 "Bono no disponible." si ya lo reclamó |
| DELETE | /api/usuarios/:id | - | 204 sin cuerpo | 403, 404 |

### Juegos
Todas necesitan token. Ver los juegos lo puede hacer cualquier usuario con sesión, pero crear, editar y borrar solo lo puede hacer el administrador (la cuenta con el correo de `ADMIN_EMAIL`); si lo intenta otro usuario responde 403 "Solo el administrador puede modificar los juegos.".

| Método | Ruta | Token | Cuerpo | Respuesta correcta | Errores |
| --- | --- | --- | --- | --- | --- |
| GET | /api/juegos | Sí | - | 200 con la lista de juegos | 401 |
| GET | /api/juegos/:id | Sí | - | 200 con el juego | 400 id inválido, 404 no existe |
| POST | /api/juegos | Sí (admin) | `{ nombre, tipo, descripcion, imagen, apuestaMin, apuestaMax, estado }` | 201 con el juego y la cabecera Location | 400 datos inválidos (por ejemplo apuestaMax menor o igual a apuestaMin), 403, 409 nombre repetido |
| PUT | /api/juegos/:id | Sí (admin) | El juego completo | 200 con el juego reemplazado | 400, 403, 404, 409 |
| PATCH | /api/juegos/:id | Sí (admin) | Solo lo que se quiere cambiar, por ejemplo `{ "estado": "inactivo" }` | 200 con el juego actualizado | 400, 403, 404, 409 |
| DELETE | /api/juegos/:id | Sí (admin) | - | 204 sin cuerpo | 400, 403, 404 |

### Apuestas
Todas necesitan token. El dueño de la apuesta se saca del token. Cada jugador solo ve y cambia sus propias apuestas; el administrador puede ver todas (las usa para las métricas del panel), pero no puede modificar las de otros. Cuando se crea una apuesta ganada o perdida, el servidor actualiza los créditos del usuario (le suma la ganancia y le resta lo apostado).

| Método | Ruta | Cuerpo | Respuesta correcta | Errores |
| --- | --- | --- | --- | --- |
| GET | /api/apuestas | - | 200 con las apuestas propias, de la más nueva a la más antigua (el admin recibe todas) | 401 |
| GET | /api/apuestas/:id | - | 200 con la apuesta | 403 si es de otro, 404 no existe |
| POST | /api/apuestas | `{ juego, monto, resultado, ganancia, fecha, nota }` | 201 con la apuesta y la cabecera Location | 400 datos inválidos o "No tienes créditos suficientes para esa apuesta." |
| PUT | /api/apuestas/:id | La apuesta completa (juego y monto son obligatorios) | 200 con la apuesta reemplazada | 400, 403, 404 |
| PATCH | /api/apuestas/:id | Solo lo que se quiere cambiar, por ejemplo `{ "nota": "buena racha" }` | 200 con la apuesta actualizada | 400, 403, 404 |
| DELETE | /api/apuestas/:id | - | 204 sin cuerpo | 403, 404 |

### Otros errores
* Si la ruta no existe: 404 `{"error":"No existe la ruta GET /api/..."}`
* Si el cuerpo no es un JSON válido: 400 `{"error":"El cuerpo de la petición no es un JSON válido."}`
* Si pasa un error inesperado: 500 con `{ error }`, sin mostrar el stack. El detalle queda solo en el log del servidor.

### Ejemplo con curl
```bash
# iniciar sesión y guardar el token
TOKEN=$(curl -s -X POST http://34.234.232.163/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identificador":"jugador@casino.cl","password":"12345"}' \
  | sed 's/.*"token":"\([^"]*\)".*/\1/')

# crear una apuesta (responde 201)
curl -i -X POST http://34.234.232.163/api/apuestas \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"juego":"Ruleta","monto":100,"resultado":"ganada","ganancia":200}'

# ver mis apuestas
curl http://34.234.232.163/api/apuestas -H "Authorization: Bearer $TOKEN"

# sin token responde 401
curl -i http://34.234.232.163/api/apuestas
```

## Seguridad
* Las contraseñas se guardan con hash de bcrypt (12 rondas, con sal) y el hash nunca sale en las respuestas.
* El token JWT se firma con `JWT_SECRET`, que está en las variables de entorno, y vence en 1 hora. Dentro solo lleva el id del usuario.
* El middleware `autenticar` lee el token de la cabecera Authorization. Si no viene, está malo o vencido, responde 401; si está bien, deja el usuario en `req.usuario`. Protege todas las rutas de datos (usuarios, juegos y apuestas); solo `/api/auth` y `/api/salud` son públicas.
* El id del usuario siempre sale del token. Por eso nadie puede ver ni cambiar apuestas o cuentas de otros: si lo intenta, responde 403.
* El administrador se reconoce por su correo, que tiene que ser igual a `ADMIN_EMAIL`. Puede ver todas las apuestas y es el único que puede crear, editar y borrar juegos (eso lo revisa el middleware `soloAdmin`).
* Los créditos los calcula el servidor. El navegador nunca manda el saldo: cuando se guarda una apuesta, el servidor le suma la ganancia y le resta el monto al usuario con `$inc`, y la consulta no deja que el saldo quede negativo.
* Reglas del juego: no se puede apostar más de lo que se tiene (400) y el bono se reclama una sola vez (409).
* El `.env` está en el `.gitignore`, así que no se sube a GitHub. En el repositorio solo está `.env.example`, que tiene los nombres de las variables sin valores.

## Variables de entorno
Van en el archivo `backend/.env`. Se puede copiar `backend/.env.example` y completarlo. Si falta una obligatoria, el servidor no parte y dice cuál falta.

| Variable | Obligatoria | Ejemplo | Para qué sirve |
| --- | --- | --- | --- |
| MONGODB_URI | Sí | mongodb://127.0.0.1:27017/casino_delfines | Conexión a MongoDB |
| JWT_SECRET | Sí | un texto largo y aleatorio | Para firmar los tokens |
| PORT | No | 3000 | Puerto de la API (si no se pone, usa el 3000) |
| ADMIN_EMAIL | Sí, para el admin | admin@casino.cl | Correo de la cuenta administradora |

Para generar un JWT_SECRET:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Cómo instalarlo y correrlo
Se necesita Node.js 18 o superior y MongoDB.

```bash
git clone https://github.com/matiasmunoz16-collab/Casino_Desarrollo_Web.git
cd Casino_Desarrollo_Web/backend
npm install
cp .env.example .env
# completar MONGODB_URI, JWT_SECRET y ADMIN_EMAIL en el .env
npm start
```

Si todo está bien, en la consola aparece "Conectado a MongoDB" y "API escuchando en el puerto 3000". Como el frontend llama a rutas relativas (/api/...), tiene que estar en el mismo dominio que la API, igual que en el servidor con nginx.

## Despliegue en AWS EC2
1. En la instancia (Ubuntu) instalamos Node.js 20 y MongoDB, y dejamos MongoDB activo con `sudo systemctl enable --now mongod`. MongoDB solo escucha en 127.0.0.1, así que no se puede entrar desde afuera.
2. Hacemos `git pull` del repositorio y dentro de `backend/` corremos `npm install`.
3. Creamos el archivo `backend/.env` con las variables de arriba.
4. Dejamos la API corriendo con pm2, para que se reinicie sola si se cae o si se reinicia la instancia:
   ```bash
   sudo npm install -g pm2
   pm2 start src/server.js --name casino-api
   pm2 save
   pm2 startup
   ```
5. En nginx, la raíz muestra el frontend y lo que empieza con /api/ se manda a la API:
   ```nginx
   location /api/ {
       proxy_pass http://127.0.0.1:3000;
       proxy_set_header Host $host;
       client_max_body_size 2m;
   }
   ```
   Después: `sudo nginx -t && sudo systemctl reload nginx`
6. En el security group solo están abiertos los puertos 22 y 80. Los puertos 3000 y 27017 no se abren.
7. Para revisar que funciona: http://34.234.232.163/api/salud

## Conexión del frontend con la API
| Parte | Adaptador | Archivo | Línea en main.js |
| --- | --- | --- | --- |
| Usuarios | ApiUsuarioRepository | js/usuario.repository.js | `const usuarioRepo = new ApiUsuarioRepository();` |
| Apuestas | ApiApuestasRepository | js/apuestas.repository.js | `const apuestasRepo = new ApiApuestasRepository();` |
| Juegos | ApiJuegoRepository | js/Dominio_Juego/api_repositorio.js | `new ApiJuegoRepository('/api/juegos')` |

* Todas las peticiones usan rutas relativas (/api/...), sin localhost ni la IP escrita en el código, así que no hay problemas de CORS.
* Al iniciar sesión o registrarse, el token se guarda en localStorage (`casino_delfines_token`) y se manda en cada petición. Si la API responde 401, se cierra la sesión.
* Si la API responde un error, se muestra en la página con los estados que ya teníamos en la Entrega 2 (cargando, con datos, vacío y error).
* El service worker (`sw.js`, versión v5) no guarda en caché las peticiones a /api/, para que los datos siempre vengan del servidor.

Páginas y archivos de cada parte del frontend:
* Usuarios: index.html, Login.html, Creditos.html y Ranking.html usan usuario.controller.js, usuario.service.js y usuario.repository.js
* Apuestas: historial.html, ruleta.html y blackjack.html usan sus controladores, apuestas.service.js y apuestas.repository.js
* Admin y juegos: admin.html usa Dominio_admin/ y Dominio_Juego/
* Raíz de composición: js/main.js

## Git
* main: la versión final que entregamos
* develop: donde juntamos el trabajo
* feature/*: una rama para cada parte, que se junta con develop con un Pull Request

Ramas de la Entrega 3: `feature/diego` (base de la API, juegos y soloAdmin; PR #31, #34, #35 y #40), `feuture/entrega3_matias_seguridad` (usuarios y autenticación; PR #33 y #38) y `feature/apuestas` (apuestas, conexión del frontend y correcciones de seguridad; PR #32, #36 y #39).