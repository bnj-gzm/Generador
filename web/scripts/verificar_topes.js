const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const sourcePath = path.join(__dirname, "../src/utils/detectarTopes.js");
const source = fs.readFileSync(sourcePath, "utf8")
  .replace("export { detectarTopesEntre, intervaloHorario };", "module.exports = { detectarTopesEntre, intervaloHorario, detectarTopes };")
  .replace("export default detectarTopes;", "");
const contexto = { module: { exports: {} } };
vm.runInNewContext(source, contexto, { filename: sourcePath });
const { detectarTopes, detectarTopesEntre, intervaloHorario } = contexto.module.exports;

const seccion = (id, horarios) => ({
  id_ramo: id,
  nombre: id,
  seccion: `${id} sección 1`,
  paquete: `${id}_01`,
  horarios,
});
const actividad = (dia, bloque, tipo, hora) => [dia, bloque, tipo, "Docente", hora];

const actividadA = actividad("MA", "A", "CÁTEDRA", "08:30 - 09:50");
const mismoTramo = seccion("A", [actividadA]);
const cruceExacto = seccion("B", [actividad("MA", "A", "LABORATORIO", "08:30 - 09:50")]);
assert.strictEqual(detectarTopes([mismoTramo, cruceExacto]).length, 1, "debe detectar mismo tramo entre tipos de actividad");

const parcial = seccion("B", [actividad("MA", "B", "AYUDANTÍA", "09:45 - 10:30")]);
assert.strictEqual(detectarTopes([mismoTramo, parcial]).length, 1, "debe detectar solapamiento parcial aunque cambie el bloque");
const consecutiva = seccion("B", [actividad("MA", "B", "LABORATORIO", "09:50 - 11:10")]);
assert.strictEqual(detectarTopes([mismoTramo, consecutiva]).length, 0, "no debe detectar actividades consecutivas");
const otroDia = seccion("B", [actividad("MI", "A", "LABORATORIO", "08:30 - 09:50")]);
assert.strictEqual(detectarTopes([mismoTramo, otroDia]).length, 0, "no debe detectar actividades de días distintos");

const seccionConVariasActividades = seccion("C", [
  actividad("LU", "C", "CÁTEDRA", "11:30 - 12:50"),
  actividad("JU", "E", "LABORATORIO", "14:30 - 15:50"),
  actividad("VI", "F", "AYUDANTÍA", "16:00 - 17:20"),
]);
const topaAyudantia = seccion("D", [actividad("VI", "F", "OTRA ACTIVIDAD", "16:15 - 16:45")]);
assert.strictEqual(detectarTopes([seccionConVariasActividades, topaAyudantia]).length, 1, "debe revisar todas las actividades de una sección");

const seccionActual = seccion("E", [actividad("MA", "A", "CÁTEDRA", "08:30 - 09:50")]);
const alternativa = seccion("E", [actividad("MA", "A", "CÁTEDRA", "08:30 - 09:50")]);
assert.strictEqual(detectarTopesEntre(alternativa, [seccionActual]).length, 1, "la comparación explícita contra otra selección sí detecta cruce");
assert.strictEqual(detectarTopesEntre(alternativa, []).length, 0, "al cambiar sección se excluye el ramo actual");

const oficialG = intervaloHorario(["MA", "G", "CÁTEDRA", "Docente"]);
assert.strictEqual(oficialG.texto, "17:30 - 18:50", "G debe usar el bloque oficial cuando no hay hora explícita");
assert.strictEqual(intervaloHorario(actividad("MA", "G", "CÁTEDRA", "17:25 - 18:45")).texto, "17:25 - 18:45", "debe conservar horarios explícitos fuera del bloque nominal");

const dataDir = path.join(__dirname, "../src/assets");
const conteos = {};
for (const archivo of ["informatica.json", "obras_civiles.json", "cfg.json"]) {
  const datos = JSON.parse(fs.readFileSync(path.join(dataDir, archivo), "utf8"));
  const secciones = Object.values(datos).flat();
  assert(secciones.every((item) => Array.isArray(item.horarios)), `${archivo}: los horarios deben ser una lista`);
  assert(
    secciones.every((item) => item.horarios.every((horario) => intervaloHorario(horario))),
    `${archivo}: cada actividad debe tener un intervalo usable para validación`
  );
  conteos[archivo] = { asignaturas: Object.keys(datos).length, secciones: secciones.length };
}

console.log("Validaciones de topes: 9 escenarios aprobados.");
console.log(JSON.stringify(conteos, null, 2));
