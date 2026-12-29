import getOtrasSecciones from "../utils/getOtrasSecciones";

const InfoSeccion = ({
  seccion,
  combinaciones,
  secciones,
  handleCombinationChange,
  combinacionActual,
}) => {
  const opciones = getOtrasSecciones(combinaciones, seccion, secciones);
  const indiceRamo = secciones.indexOf(seccion);
  const actividades = [...new Set(seccion.horarios.map((horario) => horario[2]))];

  return (
    <article className="result-course-card">
      <div className="result-course-heading">
        <div><h3>{seccion.nombre}</h3><span>{seccion.id_ramo}</span></div>
      </div>
      <label className="section-label" htmlFor={`result-${seccion.id_ramo}`}>Sección compatible</label>
      <select
        id={`result-${seccion.id_ramo}`}
        className="section-select"
        value={combinacionActual}
        onChange={(event) => handleCombinationChange(event.target.value)}
      >
        {opciones.map(({ combinacion, indiceCombinacion }) => {
          const opcion = combinacion.secciones[indiceRamo];
          return (
            <option value={indiceCombinacion} key={opcion.paquete}>
              {opcion.seccion} · {opcion.profesor || opcion.horarios.find((horario) => horario[3])?.[3] || "Docente por confirmar"}
            </option>
          );
        })}
      </select>
      <p className="course-meta">{seccion.profesor || seccion.horarios.find((horario) => horario[3])?.[3] || "Docente por confirmar"}</p>
      <div className="activity-tags">
        {actividades.slice(0, 3).map((actividad) => <span key={actividad}>{actividad}</span>)}
        {actividades.length > 3 && <span>+{actividades.length - 3}</span>}
      </div>
    </article>
  );
};

export default InfoSeccion;
