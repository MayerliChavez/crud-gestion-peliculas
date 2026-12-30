// Lee y escribe el archivo temporal. No es una base de datos:
// se puede borrar cuando no hay cambios pendientes y se vuelve a llenar desde el gestor.
const fs = require('node:fs');
const path = require('node:path');

const empty = () => ({ eventos: [], pendientes: [], rechazados: [] });

function createTemporaryCopy(file) {
  let lastSaved = '';

  return {
    load() {
      if (!fs.existsSync(file)) return empty();
      try {
        const data = JSON.parse(fs.readFileSync(file, 'utf8'));
        const state = empty();
        for (const key of Object.keys(state)) {
          if (Array.isArray(data[key])) state[key] = data[key];
        }
        return state;
      } catch {
        fs.renameSync(file, `${file}.danado`);
        console.error(`La copia temporal estaba dañada y se apartó en ${file}.danado`);
        return empty();
      }
    },

    // Escribe primero en otro archivo para no dejar la copia a medias si se corta la luz.
    save(state) {
      const content = JSON.stringify(state, null, 2);
      if (content === lastSaved) return;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.tmp`, content);
      fs.renameSync(`${file}.tmp`, file);
      lastSaved = content;
    },
  };
}

module.exports = { createTemporaryCopy };
