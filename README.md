# CRUD ligero de películas

Aplicación web sencilla para administrar películas y enviar cada cambio al EPN Event Manager. Este proyecto no guarda películas en una base propia: el Event Manager es el único servicio que persiste los eventos.

## Arquitectura

```text
Navegador ──► server.js (:8082) ──► EPN Event Manager (:3000)
  /api/peliculas     valida la película        GET  /events
                     y crea el evento          POST /events
```

El navegador solo conoce películas. El servidor valida los datos, crea el evento y lo envía al gestor, así que nadie puede registrar eventos arbitrarios desde la página y no se necesita CORS.

```text
server.js                          Punto de entrada
src/
  config.js                        Lee .env y las variables de entorno
  app.js                           Une las capas y maneja los errores
  errores.js                       Error con código HTTP
  http/
    json.js                        Lee y responde JSON
    estaticos.js                   Entrega los archivos de public/
  peliculas/
    peliculas.rutas.js             Rutas /api/peliculas
    peliculas.servicio.js          Crear, listar, editar y eliminar
    pelicula.modelo.js             Validación de una película
    pelicula.eventos.js            Película a evento, e historial a catálogo
  eventos/
    gestor-eventos.cliente.js      Comunicación HTTP con el Event Manager
public/
  index.html, styles.css, comb.svg
  js/
    app.js                         Coordina la interfaz
    api.js                         Peticiones al servidor
    vista.js                       Dibuja la página
    formulario.js                  Ventana de crear y editar
test/                              Pruebas de la API y del historial
```

Cada capa solo usa la que sigue: rutas, servicio y cliente del gestor. Para agregar un campo a la película se cambian `pelicula.modelo.js`, `index.html`, `formulario.js` y `vista.js`.

## Ejecutar

Requiere Node.js 20 o posterior. No hay dependencias externas:

```bash
npm start
```

Abre <http://localhost:8082>. Para desarrollo con reinicio automático:

```bash
npm run start:dev
```

## Configuración

Copia `.env.example` como `.env` si deseas cambiar la configuración:

```env
PORT=8082
EVENT_MANAGER_URL=http://127.0.0.1:3000
```

## Conectar con el Event Manager local

1. En una terminal, entra en la carpeta `epn-event-manager` del repositorio de mantenimiento y ejecuta `npm run start:dev`. Su puerto predeterminado es `3000`.
2. En otra terminal, inicia este proyecto con `npm start` y abre <http://localhost:8082>.

La ruta `POST /events` y su formato corresponden al [controlador del Event Manager](https://github.com/MayerliChavez/mantenimiento-software-equipo/blob/main/epn-event-manager/src/modules/events/events.controller.ts).

## Operaciones

La interfaz permite crear, listar, buscar, filtrar, editar y eliminar películas.

| Acción | Ruta | Evento |
| --- | --- | --- |
| Listar | `GET /api/peliculas` | Ninguno |
| Crear | `POST /api/peliculas` | `CREATE` |
| Editar | `PUT /api/peliculas/:id` | `UPDATE` |
| Eliminar | `DELETE /api/peliculas/:id` | `DELETE` |

El servidor envía cada cambio como evento a `POST /events` con el formato:

```json
{
  "source": "crud-maye",
  "entity": "pelicula",
  "action": "CREATE",
  "title": "Película creada",
  "description": "Se registró una nueva película",
  "payload": {
    "id": "identificador-de-la-pelicula",
    "titulo": "Interestelar",
    "director": "Christopher Nolan",
    "genero": "Ciencia ficción",
    "idioma": "Español",
    "anio": 2014,
    "duracion": 169,
    "disponible": true
  }
}
```

El catálogo se reconstruye con los eventos de `source: "crud-maye"` y `entity: "pelicula"`.

Los datos inválidos reciben HTTP `400` y una película inexistente, `404`; en ambos casos no se registra ningún evento. Si el gestor no está disponible, la API responde `502` y la interfaz lo informa. No se guarda una copia local. Para que las películas eliminadas no reaparezcan se necesita la versión actual de `main` del Event Manager, que ya guarda los eventos `DELETE`.

## Pruebas

```bash
npm test
```

Las pruebas usan el servidor HTTP local y un gestor simulado; no necesitan iniciar el Event Manager real.
