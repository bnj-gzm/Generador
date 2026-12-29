import detectarTopes from "./detectarTopes";

const probarHorario = (secciones) => {
  if (detectarTopes(secciones).length) return false;

  const horario = {
    LU: {},
    MA: {},
    MI: {},
    JU: {},
    VI: {},
    SA: {},
  };
  for (let seccion of secciones) {
    for (let h of seccion.horarios) {
      horario[h[0]][h[1]] = seccion;
    }
  }
  return horario;
};
export default probarHorario;
