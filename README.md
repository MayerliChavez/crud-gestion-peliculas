# CineLibro, videoclub personal

Aplicación web para llevar tus películas y saber a quién se las prestaste y cuándo vuelven. Cada cambio se registra como un evento en el [EPN Event Manager](https://github.com/MayerliChavez/mantenimiento-software-equipo), que es el dueño de los datos.

## Arquitectura

```text
Navegador ──► backend (:8082) ──► EPN Event Manager (:3000)
  frontend/     valida, crea el      GET  /events
                evento y lo envía    POST /events
                     │
                     └─► data/temporal.json
                         copia del historial y cambios pendientes
```

El navegador solo habla con el backend, así que no se necesita CORS y nadie puede registrar eventos arbitrarios desde la página.

```text
backend/
  server.js                      Punto de entrada
  app.js                         Une los módulos y maneja los errores
  config.js                      Lee .env y las variables de entorno
  common/                        Errores, JSON y archivos estáticos
  modules/
    peliculas/
      peliculas.rutas.js         Rutas /api/peliculas
      peliculas.servicio.js      Agregar, editar, eliminar, prestar y devolver
      pelicula.modelo.js         Validación de la película y del préstamo
      pelicula.eventos.js        Película a evento, e historial a catálogo
    eventos/
      eventos.almacen.js         Sincroniza el gestor con la copia temporal
      copia-temporal.js          Lee y escribe data/temporal.json
      gestor.cliente.js          Comunicación HTTP con el Event Manager
      payload.js                 Convierte el payload de texto a objeto
frontend/
  index.html
  css/estilos.css
  img/icono.svg
  fonts/                         Bungee, Anton y Outfit (licencia OFL)
  js/
    app.js                       Coordina la interfaz
    api.js                       Peticiones al backend
    catalogo.js                  Página principal
    portadas.js                  Portada ilustrada de cada género
    detalle.js                   Ficha e historial de una película
    formularios.js               Agregar, editar y prestar
    utiles.js                    Funciones compartidas
test/                            Pruebas automáticas
```

El orden por módulos es el mismo que usa el Event Manager.

## Copia temporal

`data/temporal.json` no es una base de datos. Contiene:

- **Una copia del último historial leído**, para mostrar el catálogo aunque el gestor esté apagado.
- **Los cambios pendientes**, que se envían en orden cuando el gestor vuelve.

Siempre que el gestor responde, su historial reemplaza a la copia. Cada cambio lleva un `eventoId`, así un evento no se repite si solo se perdió la respuesta. El archivo se crea solo, no se sube a Git y se puede borrar cuando no hay cambios pendientes.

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

| Acción | Ruta | Evento |
| --- | --- | --- |
| Listar | `GET /api/peliculas` | Ninguno |
| Ver el historial | `GET /api/peliculas/:id/historial` | Ninguno |
| Agregar | `POST /api/peliculas` | `CREATE` |
| Editar | `PUT /api/peliculas/:id` | `UPDATE` |
| Prestar | `POST /api/peliculas/:id/prestamo` | `UPDATE` |
| Devolver | `DELETE /api/peliculas/:id/prestamo` | `UPDATE` |
| Eliminar | `DELETE /api/peliculas/:id` | `DELETE` |

Prestar y devolver son `UPDATE` porque el gestor solo acepta `CREATE`, `UPDATE`, `DELETE` y `QUERY`; se distinguen por el título. Ejemplo del evento de un préstamo:

```json
{
  "source": "crud-maye",
  "entity": "pelicula",
  "action": "UPDATE",
  "title": "Película prestada",
  "description": "Se prestó Interestelar a Ana hasta el 2027-01-06",
  "payload": {
    "id": "identificador-de-la-pelicula",
    "titulo": "Interestelar",
    "director": "Christopher Nolan",
    "genero": "Ciencia ficción",
    "idioma": "Español",
    "anio": 2014,
    "duracion": 169,
    "disponible": false,
    "prestamo": { "persona": "Ana", "desde": "2026-12-30", "hasta": "2027-01-06" },
    "eventoId": "identificador-del-evento"
  }
}
```

Errores que devuelve la API:

| Código | Motivo |
| --- | --- |
| `400` | Datos inválidos |
| `404` | La película o la ruta no existe |
| `409` | Prestar una película prestada, devolver una disponible o eliminar una prestada |
| `502` | El gestor rechazó el evento |

Para que las películas eliminadas no reaparezcan se necesita la versión actual de `main` del Event Manager, que ya guarda los eventos `DELETE`.

## Pruebas

```bash
npm test
```

Usan un gestor simulado; no necesitan iniciar el Event Manager real.
