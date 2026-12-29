const bloquesOficiales = {
  A: ["08:30", "09:50"],
  B: ["10:00", "11:20"],
  C: ["11:30", "12:50"],
  D: ["13:00", "14:20"],
  E: ["14:30", "15:50"],
  F: ["16:00", "17:20"],
  G: ["17:30", "18:50"],
};

const aMinutos = (hora) => {
  const coincidencia = /^(\d{1,2}):(\d{2})$/.exec(hora || "");
  return coincidencia ? Number(coincidencia[1]) * 60 + Number(coincidencia[2]) : null;
};

const intervaloHorario = (horario) => {
  const rango = horario[4] || bloquesOficiales[horario[1]]?.join(" - ");
  if (!rango) return null;
  const partes = rango.split(/\s*-\s*/);
  if (partes.length !== 2) return null;
  const inicio = aMinutos(partes[0]);
  const termino = aMinutos(partes[1]);
  return inicio !== null && termino !== null && inicio < termino
    ? { inicio, termino, texto: `${partes[0]} - ${partes[1]}` }
    : null;
};

const obtenerActividades = (seccion) =>
  (seccion?.horarios || [])
    .map((horario) => ({ horario, intervalo: intervaloHorario(horario) }))
    .filter((actividad) => actividad.intervalo);

const detectarTopesEntre = (seccion, otrasSecciones = []) => {
  const topes = [];
  const actividades = obtenerActividades(seccion);
  otrasSecciones.filter(Boolean).forEach((otraSeccion) => {
    obtenerActividades(otraSeccion).forEach(({ horario: horarioB, intervalo: intervaloB }) => {
      actividades.forEach(({ horario: horarioA, intervalo: intervaloA }) => {
        if (
          horarioA[0] === horarioB[0] &&
          intervaloA.inicio < intervaloB.termino &&
          intervaloB.inicio < intervaloA.termino
        ) {
          topes.push({
            dia: horarioA[0],
            bloque: horarioA[1],
            seccionA: seccion,
            seccionB: otraSeccion,
            horarioA,
            horarioB,
            inicioTope: Math.max(intervaloA.inicio, intervaloB.inicio),
            terminoTope: Math.min(intervaloA.termino, intervaloB.termino),
          });
        }
      });
    });
  });
  return topes;
};

const detectarTopes = (secciones = []) => {
  const topes = [];
  secciones.filter(Boolean).forEach((seccion, indice) => {
    topes.push(...detectarTopesEntre(seccion, secciones.slice(indice + 1)));
  });
  return topes;
};

export { detectarTopesEntre, intervaloHorario };
export default detectarTopes;
