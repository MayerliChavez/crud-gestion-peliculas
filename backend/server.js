// Punto de entrada: lee la configuración y enciende el servidor.
const { loadConfig } = require('./config');
const { createApp } = require('./app');

const { port, eventManagerUrl } = loadConfig();

createApp({ eventManagerUrl }).listen(port, () => {
  console.log(`CRUD de películas disponible en http://localhost:${port}`);
  console.log(`Eventos enviados a ${eventManagerUrl}`);
});
