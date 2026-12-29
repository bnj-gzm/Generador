import mallaInformatica from "../assets/malla/data_INF.json";
import mallaObras from "../assets/malla/data_OBR.json";
import codigosOferta from "../assets/malla/codigos_oferta.json";
import ofertaCfg from "../assets/cfg.json";
import ofertaInformatica from "../assets/informatica.json";
import ofertaObras from "../assets/obras_civiles.json";

const mallas = { informatica: mallaInformatica, obras_civiles: mallaObras };
const ofertasCarrera = { informatica: ofertaInformatica, obras_civiles: ofertaObras };

export const normalizarCodigoCurricular = (codigo) => String(codigo || "").replace(/-/g, "").toUpperCase();

export const listarRamosCurriculares = (carrera) => {
  const malla = mallas[carrera] || {};
  return Object.entries(malla).flatMap(([clave, asignaturas]) =>
    asignaturas.map((dato, indice) => {
      const id = dato[5] || dato[1] || `${clave}-${indice + 1}`;
      return {
        id,
        nombre: dato[0],
        codigo: dato[1],
        codigoOferta: codigosOferta.porId[id] || codigosOferta.porCodigo[dato[1]] || dato[1],
        creditos: dato[2],
        categoria: dato[3],
        prerequisitos: dato[4] === null ? null : dato[4] || [],
        semestre: Number(clave.slice(1)),
      };
    })
  );
};

export const evaluarRamo = (ramo, perfil, ramosCurriculares = null) => {
  if (!ramo) return { estado: "validar", faltantes: [] };
  const aprobadas = perfil?.aprobadas?.[perfil.carrera] || [];
  if (aprobadas.includes(ramo.id)) return { estado: "aprobado", faltantes: [] };
  if (ramo.prerequisitos === null) return { estado: "validar", faltantes: [] };
  const semestreActual = Number(perfil?.semestreActual) || 1;
  const codigoCurricular = normalizarCodigoCurricular(ramo.codigo);
  // Inglés I se puede cursar desde el inicio, aunque su semestre
  // curricular recomendado sea posterior.
  const esInglesUno = ["CIG1012", "FIC1001"].includes(codigoCurricular);
  // En la malla OOCC 2020 Inglés II no tiene prerrequisito de Inglés I,
  // pero se ofrece académicamente desde el segundo semestre.
  const inglesDosObras = codigoCurricular === "FIC1002";
  if (inglesDosObras && semestreActual < 2) {
    return { estado: "bloqueado", faltantes: [], motivoBloqueo: "Disponible desde el segundo semestre." };
  }
  const ramos = ramosCurriculares || listarRamosCurriculares(perfil?.carrera);
  const faltantes = ramo.prerequisitos.filter((codigo) => {
    const requisito = ramos.find((item) => normalizarCodigoCurricular(item.codigo) === normalizarCodigoCurricular(codigo));
    return !requisito || !aprobadas.includes(requisito.id);
  });
  if (faltantes.length) return { estado: "bloqueado", faltantes };
  if (esInglesUno) return { estado: "habilitado", faltantes: [] };
  const semestreElegibilidad = inglesDosObras ? Math.max(2, ramo.semestre) : ramo.semestre;
  if (semestreElegibilidad < semestreActual) return { estado: "pendiente", faltantes: [] };
  if (semestreElegibilidad > semestreActual) return { estado: "adelantable", faltantes: [] };
  return { estado: "habilitado", faltantes: [] };
};

export const calcularAvanceAcademico = (perfil) => {
  const ramos = listarRamosCurriculares(perfil?.carrera);
  const evaluados = ramos.map((ramo) => ({
    ...ramo,
    ...evaluarRamo(ramo, perfil, ramos),
    esIngles: /^CIG-/i.test(ramo.codigo || "") || /ingl[eé]s/i.test(ramo.nombre || ""),
  }));
  const porId = Object.fromEntries(evaluados.map((ramo) => [ramo.id, ramo]));
  const porCodigoOferta = Object.fromEntries(evaluados.map((ramo) => [normalizarCodigoCurricular(ramo.codigoOferta), ramo]));
  const oferta = ofertasCarrera[perfil?.carrera] || {};
  const slotsElectivos = evaluados.filter((ramo) => /electivo profesional/i.test(ramo.nombre));
  const patronCoincide = (patron, codigo) => {
    const patronNormalizado = normalizarCodigoCurricular(patron);
    const expresion = patronNormalizado.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/X/g, "\\d");
    return new RegExp(`^${expresion}$`, "i").test(normalizarCodigoCurricular(codigo));
  };

  Object.entries(oferta).forEach(([codigo, secciones]) => {
    const normalizado = normalizarCodigoCurricular(codigo);
    if (!secciones.length || porCodigoOferta[normalizado]) return;

    if (/^CIG\d+$/i.test(codigo)) {
      porCodigoOferta[normalizado] = {
        id: `oferta-ingles-${normalizado}`,
        codigo,
        codigoOferta: codigo,
        nombre: secciones[0].nombre,
        creditos: secciones[0].creditos_asignatura,
        estado: "validar",
        faltantes: [],
        esIngles: true,
        motivoValidacion: "La carrera no tiene una correspondencia curricular oficial para este código de Inglés.",
      };
      return;
    }

    const coincidencias = slotsElectivos.filter((slot) => patronCoincide(slot.codigo, codigo));
    const slotElegible = coincidencias.find((slot) => ["pendiente", "habilitado", "adelantable"].includes(slot.estado));
    const slot = slotElegible || coincidencias[0];
    const esElectivoNombrado = /electiv[oa]/i.test(secciones[0].nombre);
    if (!slot && !esElectivoNombrado) return;

    porCodigoOferta[normalizado] = {
      ...(slot || {}),
      id: `oferta-electivo-${perfil?.carrera}-${normalizado}`,
      codigo,
      codigoOferta: codigo,
      nombre: secciones[0].nombre,
      creditos: secciones[0].creditos_asignatura,
      estado: slot?.estado || "validar",
      faltantes: slot?.faltantes || [],
      esElectivo: true,
      codigoSlotCurricular: slot?.codigo,
      motivoValidacion: slot ? slot.estado === "validar" ? "El bloque electivo de la malla tiene requisitos pendientes de validación." : undefined : "La oferta identifica el curso como electivo, pero la malla no define un bloque ni requisitos para esta asignatura.",
    };
  });

  const cfgHabilitado = evaluados
    .filter((ramo) => /^CFG-\d+$/i.test(ramo.codigo || "") && ["pendiente", "habilitado", "adelantable"].includes(ramo.estado))
    .sort((a, b) => a.semestre - b.semestre)[0];
  if (cfgHabilitado) Object.entries(ofertaCfg).forEach(([codigo, secciones]) => {
    const normalizado = normalizarCodigoCurricular(codigo);
    if (!porCodigoOferta[normalizado] && secciones.length) {
      porCodigoOferta[normalizado] = {
        ...cfgHabilitado,
        id: `oferta-${normalizado}`,
        codigo,
        codigoOferta: codigo,
        nombre: secciones[0].nombre,
        esCfg: true,
        requisitoCfg: cfgHabilitado.id,
      };
    }
  });
  return { ramos: evaluados, porId, porCodigoOferta };
};
