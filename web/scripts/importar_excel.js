const fs = require("fs");

const archivo = process.argv[2];
const salida = process.argv[3] || "src/assets/informatica.json";
if (!archivo) {
  console.error("Uso: node scripts/importar_excel.js <archivo.xls> [salida.json]");
  process.exit(1);
}

const decodificar = (texto) =>
  texto
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .trim();

const texto = fs.readFileSync(archivo, "utf8");
const filas = [...texto.matchAll(/<Row\b[^>]*>([\s\S]*?)<\/Row>/g)]
  .map(([, fila]) =>
    [...fila.matchAll(/<Cell\b[^>]*>([\s\S]*?)<\/Cell>/g)].map(([, celda]) => {
      const dato = celda.match(/<Data\b[^>]*>([\s\S]*?)<\/Data>/);
      return dato ? decodificar(dato[1]) : "";
    })
  )
  .slice(1)
  .filter((fila) => fila.some(Boolean));

const incompletas = filas.filter((fila) => !fila[0] || !fila[10]);
if (incompletas.length) {
  throw new Error(`${incompletas.length} filas con datos no tienen código o paquete.`);
}

const bloques = {
  "08:30 - 09:50": ["A"],
  "10:00 - 11:20": ["B"],
  "11:30 - 12:50": ["C"],
  "13:00 - 14:20": ["D"],
  "14:30 - 15:50": ["E"],
  "14:30 - 15:20": ["E"],
  "16:00 - 17:20": ["F"],
  "17:25 - 18:45": ["G"],
  "18:50 - 20:10": ["H"],
  "20:15 - 21:35": ["I"],
  "08:30 - 11:20": ["A", "B"],
  "10:00 - 12:50": ["B", "C"],
  "11:30 - 14:20": ["C", "D"],
  "13:00 - 15:50": ["D", "E"],
  "14:30 - 17:20": ["E", "F"],
  "16:00 - 18:45": ["F", "G"],
  "17:25 - 20:10": ["G", "H"],
  "18:50 - 21:30": ["H", "I"],
  "18:50 - 21:35": ["H", "I"],
};
const dias = new Set(["LU", "MA", "MI", "JU", "VI", "SA"]);
const parsearHorario = (horario, descripcion, profesor) => {
  const resultado = [];
  for (const evento of horario.split(";").map((parte) => parte.trim())) {
    const coincidencia = evento.match(/^((?:[A-Z]{2}\s+)+)(\d{2}:\d{2} - \d{2}:\d{2})$/);
    if (!coincidencia) throw new Error(`Horario no reconocido: ${evento}`);
    const diasEvento = coincidencia[1].trim().split(/\s+/);
    const horasEvento = bloques[coincidencia[2]];
    if (!horasEvento) throw new Error(`Bloque no reconocido: ${coincidencia[2]}`);
    for (const dia of diasEvento) {
      if (!dias.has(dia)) throw new Error(`Día no reconocido: ${dia}`);
      for (const hora of horasEvento) {
        resultado.push([dia, hora, descripcion, profesor, coincidencia[2]]);
      }
    }
  }
  return resultado;
};

const ramos = {};
const porClave = new Map();
for (const fila of filas) {
  const [id, nombre, creditos, sede, seccion, descripcion, horario, profesor, referencia, categoria, paquete, vacantes] = fila;
  if (!id || !nombre || !seccion || !paquete) throw new Error(`Fila incompleta: ${JSON.stringify(fila)}`);
  const clave = `${id}|${seccion}|${paquete}`;
  let ramo = porClave.get(clave);
  if (!ramo) {
    ramo = {
      id_ramo: id,
      nombre,
      creditos_asignatura: creditos,
      asignatura_referenciada: referencia,
      seccion,
      horarios: [],
      sede,
      categoria_paquete: categoria,
      paquete,
      vacantes_paquete: vacantes,
      profesor: "",
      profesor_lab: "",
      ayudante: "",
      actividades_sin_horario: [],
    };
    porClave.set(clave, ramo);
    (ramos[id] ||= []).push(ramo);
  }
  const cupos = Number(vacantes);
  if (Number.isFinite(cupos) && cupos > Number(ramo.vacantes_paquete || 0)) ramo.vacantes_paquete = String(cupos);
  if (!horario) {
    ramo.actividades_sin_horario.push({ descripcion, profesor });
  } else {
    ramo.horarios.push(...parsearHorario(horario, descripcion, profesor));
  }
  if (/^CÁTEDRA\b/i.test(descripcion)) ramo.profesor ||= profesor;
  else if (/^LAB(?:ORATORIO|\.)/i.test(descripcion)) ramo.profesor_lab ||= profesor;
  else if (/^AYUDANTÍA\b/i.test(descripcion)) ramo.ayudante ||= profesor;
}

for (const secciones of Object.values(ramos)) {
  for (const ramo of secciones) {
    const unicos = new Map();
    for (const horario of ramo.horarios) {
      const clave = `${horario[0]}|${horario[1]}|${horario[2]}|${horario[4]}`;
      const existente = unicos.get(clave);
      if (!existente) unicos.set(clave, [...horario]);
      else {
        existente[3] = [...new Set([existente[3], horario[3]].filter(Boolean))].join(", ");
      }
    }
    ramo.horarios = [...unicos.values()];
    if (!ramo.actividades_sin_horario.length) delete ramo.actividades_sin_horario;
  }
}

fs.writeFileSync(
  salida,
  `${JSON.stringify(ramos, null, 2)}\n`,
  "utf8"
);
console.log(`${Object.keys(ramos).length} asignaturas, ${porClave.size} secciones, ${filas.length} filas importadas en ${salida}.`);
