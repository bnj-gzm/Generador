import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import useRamos from "../hooks/useRamos";
import detectarTopes from "../utils/detectarTopes";
import { detectarTopesEntre } from "../utils/detectarTopes";
import CalendarioSemanal from "./CalendarioSemanal";
import Icon from "./Icon";

const limpiarTexto = (valor) =>
  valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");

const obtenerTipoActividad = (descripcion) => {
  if (/cátedra/i.test(descripcion)) return "Cátedra";
  if (/laboratorio|^lab\./i.test(descripcion)) return "Laboratorio";
  if (/ayudantía/i.test(descripcion)) return "Ayudantía";
  return descripcion;
};

const obtenerDocente = (seccion) =>
  seccion.profesor ||
  seccion.horarios.find((horario) => horario[3])?.[3] ||
  seccion.actividades_sin_horario?.find((actividad) => actividad.profesor)?.profesor ||
  "Docente por confirmar";

const colorPorRamo = (codigo) => {
  let valor = 0;
  for (let indice = 0; indice < codigo.length; indice += 1) {
    valor = (valor * 31 + codigo.charCodeAt(indice)) >>> 0;
  }
  return valor % 8;
};

const agruparTopes = (topes) => {
  const grupos = new Map();
  topes.forEach((tope) => {
    const paquetes = [tope.seccionA.paquete, tope.seccionB.paquete].sort();
    const clave = `${tope.dia}|${paquetes.join("|")}`;
    if (!grupos.has(clave)) {
      grupos.set(clave, {
        dia: tope.dia,
        ramoA: tope.seccionA,
        ramoB: tope.seccionB,
        bloques: new Set(),
        horas: new Set(),
      });
    }
    const grupo = grupos.get(clave);
    grupo.bloques.add(tope.bloque);
    if (tope.inicioTope !== undefined) {
      grupo.horas.add(`${aHora(tope.inicioTope)}-${aHora(tope.terminoTope)}`);
    }
  });
  return [...grupos.values()];
};

const nombresDias = {
  LU: "Lunes",
  MA: "Martes",
  MI: "Miércoles",
  JU: "Jueves",
  VI: "Viernes",
  SA: "Sábado",
};

const aHora = (minutos) => `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

const Planificador = ({ modo = "planificador" }) => {
  const router = useRouter();
  const carrera =
    typeof router.query.carrera === "string" ? router.query.carrera : "informatica";
  const [ramos, , ramosTotales] = useRamos(carrera);
  const [busqueda, setBusqueda] = useState("");
  const [seleccion, setSeleccion] = useState([]);
  const [carreraCargada, setCarreraCargada] = useState(null);
  const [mostrarConfirmacionLimpieza, setMostrarConfirmacionLimpieza] = useState(false);
  const cursos = useMemo(
    () => Object.keys(ramosTotales).map((codigo) => ({
      codigo,
      nombre: ramosTotales[codigo][0].nombre,
      secciones: ramosTotales[codigo],
    })),
    [carrera]
  );

  useEffect(() => {
    const guardado = window.localStorage.getItem(`udp-planificador-${carrera}`);
    let datosGuardados = [];
    try {
      datosGuardados = guardado ? JSON.parse(guardado) : [];
    } catch {
      datosGuardados = [];
    }
    const validos = Array.isArray(datosGuardados)
      ? datosGuardados.filter((item) =>
          ramosTotales[item.codigo]?.some((seccion) => seccion.paquete === item.paquete)
        )
      : [];
    setSeleccion(validos);
    setCarreraCargada(carrera);
  }, [carrera]);

  useEffect(() => {
    if (carreraCargada === carrera) {
      window.localStorage.setItem(`udp-planificador-${carrera}`, JSON.stringify(seleccion));
    }
  }, [seleccion, carrera, carreraCargada]);

  const cursosSeleccionados = seleccion
    .map((item) => ({
      codigo: item.codigo,
      seccion: ramosTotales[item.codigo]?.find((opcion) => opcion.paquete === item.paquete),
    }))
    .filter((item) => item.seccion);
  const secciones = cursosSeleccionados.map((item) => item.seccion);
  const topes = detectarTopes(secciones);
  const resumenTopes = agruparTopes(topes);
  const codigosSeleccionados = new Set(seleccion.map((item) => item.codigo));
  const cursosFiltrados = busqueda.trim()
    ? cursos
        .filter((curso) => {
          const criterio = limpiarTexto(busqueda.trim());
          return limpiarTexto(curso.codigo).includes(criterio) ||
            limpiarTexto(curso.nombre).includes(criterio);
        })
        .slice(0, 8)
    : [];

  const agregarRamo = (curso) => {
    if (codigosSeleccionados.has(curso.codigo)) return;
    const seccionCompatible = curso.secciones.find(
      (seccion) => detectarTopesEntre(seccion, secciones).length === 0
    );
    if (!seccionCompatible) return;
    setSeleccion((actual) => [
      ...actual,
      { codigo: curso.codigo, paquete: seccionCompatible.paquete },
    ]);
    setBusqueda("");
  };

  const cambiarSeccion = (codigo, paquete) => {
    setSeleccion((actual) => {
      const opcion = ramosTotales[codigo]?.find((seccion) => seccion.paquete === paquete);
      const otrosRamos = actual
        .filter((item) => item.codigo !== codigo)
        .map((item) => ramosTotales[item.codigo]?.find((seccion) => seccion.paquete === item.paquete))
        .filter(Boolean);
      if (!opcion || detectarTopesEntre(opcion, otrosRamos).length > 0) return actual;
      return actual.map((item) => (item.codigo === codigo ? { ...item, paquete } : item));
    });
  };

  const quitarRamo = (codigo) =>
    setSeleccion((actual) => actual.filter((item) => item.codigo !== codigo));

  const limpiarHorario = () => {
    if (seleccion.length) setMostrarConfirmacionLimpieza(true);
  };

  const confirmarLimpieza = () => {
    setSeleccion([]);
    setMostrarConfirmacionLimpieza(false);
  };

  const explorarCombinaciones = () => {
    window.localStorage.setItem(
      "ramos",
      JSON.stringify(cursosSeleccionados.map((item) => ramosTotales[item.codigo]))
    );
    window.localStorage.setItem("carrera", carrera);
    router.push("/horarios");
  };

  const nombreCarrera =
    carrera === "obras_civiles" ? "Ingeniería Civil en Obras Civiles" : "Ingeniería Civil en Informática y Telecomunicaciones";

  return (
    <main className="app-page planner-page">
      <header className="app-topbar">
        <Link href="/carreras">
          <a className="brand-lockup" aria-label="Cambiar carrera">
            <span className="brand-mark"><Icon name="calendar" size={20} /></span>
            <span><strong>Horario UDP</strong><small>{nombreCarrera}</small></span>
          </a>
        </Link>
        <div className="topbar-actions">
          <span className="save-indicator"><span className="save-dot" /> Guardado en este navegador</span>
          <button className="button button-subtle" type="button" onClick={() => window.print()}>
            <Icon name="printer" /> <span>Imprimir</span>
          </button>
        </div>
      </header>

      <section className="planner-heading">
        <div>
          <p className="eyebrow">{modo === "simulador" ? "SIMULADOR SEMESTRAL · UDP" : "PLANIFICADOR SEMESTRAL · UDP"}</p>
          <h1>{modo === "simulador" ? "Prueba tu horario" : "Arma tu semana"}</h1>
          <p className="page-lede">Agrega asignaturas y cambia de sección. El calendario se actualiza al instante.</p>
        </div>
        <div className="planner-heading-actions">
          <button className="button button-quiet" type="button" onClick={limpiarHorario} disabled={!seleccion.length}>
            <Icon name="trash" /> Limpiar horario
          </button>
          <span className="selection-count"><strong>{seleccion.length}</strong> asignatura{seleccion.length === 1 ? "" : "s"}</span>
        </div>
      </section>

      <div className={`planner-layout${topes.length ? " has-conflicts" : ""}`}>
        <section className="calendar-panel panel-card" aria-label="Calendario semanal">
          <div className="panel-heading calendar-panel-heading">
            <div>
              <h2><Icon name="calendar" size={19} /> Semana</h2>
              <p>Lunes a sábado · 08:30 a 21:35</p>
            </div>
            <span className={`schedule-status${topes.length ? " status-conflict" : ""}`}>
              <Icon name={topes.length ? "alert" : "check"} size={15} />
              {topes.length ? `${topes.length} tope${topes.length === 1 ? "" : "s"}` : "Sin topes"}
            </span>
          </div>

          {topes.length > 0 && (
            <div className="conflict-list" role="alert">
              <div className="conflict-list-title"><Icon name="alert" size={17} /> Revisa estas coincidencias</div>
              {resumenTopes.map((tope) => (
                <p key={`${tope.dia}-${tope.ramoA.paquete}-${tope.ramoB.paquete}`}>
                  <strong>{nombresDias[tope.dia]}</strong>: {tope.ramoA.nombre} ({tope.ramoA.seccion}) y {tope.ramoB.nombre} ({tope.ramoB.seccion})
                  <span>{[...tope.horas].join(" · ") || [...tope.bloques].join(", ")}</span>
                </p>
              ))}
            </div>
          )}

          {secciones.length === 0 && (
            <div className="calendar-empty-hint">
              <span className="empty-hint-icon"><Icon name="plus" size={22} /></span>
              <div><strong>Tu semana está libre</strong><span>Busca una asignatura en el panel para empezar.</span></div>
            </div>
          )}
          <CalendarioSemanal secciones={secciones} topes={topes} />
          <div className="calendar-legend">
            <span><i className="legend-dot" /> Una asignatura puede tener varios tipos de actividad</span>
            {topes.length > 0 && <span><i className="legend-dot legend-dot-conflict" /> Bloque con tope</span>}
          </div>
        </section>

        <aside className="planner-sidebar">
          <section className="panel-card search-panel">
            <div className="panel-heading">
              <div><h2><Icon name="search" size={18} /> Buscar ramo</h2><p>Por nombre o código</p></div>
            </div>
            <label className="search-input-wrap">
              <Icon name="search" size={18} />
              <input
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Ej. CBF1002 o Mecánica"
                aria-label="Buscar asignatura por nombre o código"
              />
              {busqueda && <button type="button" aria-label="Limpiar búsqueda" onClick={() => setBusqueda("")}><Icon name="close" size={16} /></button>}
            </label>
            {busqueda.trim() && (
              <div className="search-results">
                {cursosFiltrados.length ? cursosFiltrados.map((curso) => {
                  const agregado = codigosSeleccionados.has(curso.codigo);
                  const disponibles = curso.secciones.filter((opcion) =>
                    detectarTopesEntre(opcion, secciones).length === 0
                  ).length;
                  return (
                    <div className="search-result" key={curso.codigo}>
                      <span className="search-result-copy"><strong>{curso.nombre}</strong><small>{curso.codigo} · {disponibles} de {curso.secciones.length} disponibles</small></span>
                      <button
                        className={`icon-button${agregado ? " is-added" : ""}`}
                        type="button"
                        aria-label={agregado ? `${curso.codigo} ya está agregado` : `Agregar ${curso.nombre}`}
                        disabled={agregado || disponibles === 0}
                        onClick={() => agregarRamo(curso)}
                      >
                        <Icon name={agregado ? "check" : "plus"} size={17} />
                      </button>
                    </div>
                  );
                }) : <p className="search-empty">No encontramos asignaturas con ese nombre o código.</p>}
                {cursosFiltrados.length === 8 && <p className="search-more">Escribe más para acotar la búsqueda.</p>}
              </div>
            )}
          </section>

          <section className="panel-card selected-panel">
            <div className="panel-heading selected-heading">
              <div><h2><Icon name="book" size={18} /> En tu horario</h2><p>Elige la sección de cada ramo</p></div>
              <span className="count-pill">{seleccion.length}</span>
            </div>
            <div className="selected-course-list">
              {cursosSeleccionados.length ? cursosSeleccionados.map(({ codigo, seccion }) => {
                const tipos = [...new Set([
                  ...seccion.horarios.map((horario) => obtenerTipoActividad(horario[2])),
                  ...(seccion.actividades_sin_horario || []).map((actividad) => obtenerTipoActividad(actividad.descripcion)),
                ])];
                const otrosRamos = cursosSeleccionados
                  .filter((otro) => otro.codigo !== codigo)
                  .map((otro) => otro.seccion);
                return (
                  <article className="selected-course" key={codigo}>
                    <div className="selected-course-title">
                      <span className={`course-color course-color-${colorPorRamo(codigo)}`} />
                      <div><h3>{seccion.nombre}</h3><span>{codigo}</span></div>
                      <button className="icon-button remove-button" type="button" aria-label={`Quitar ${seccion.nombre}`} onClick={() => quitarRamo(codigo)}>
                        <Icon name="close" size={17} />
                      </button>
                    </div>
                    <label className="section-label" htmlFor={`section-${codigo}`}>Sección</label>
                    <select
                      id={`section-${codigo}`}
                      className="section-select"
                      value={seccion.paquete}
                      onChange={(event) => cambiarSeccion(codigo, event.target.value)}
                    >
                      {ramosTotales[codigo].map((opcion) => {
                        const conflicto = detectarTopesEntre(opcion, otrosRamos)[0];
                        const detalle = conflicto
                          ? `No disponible: ${conflicto.seccionB.nombre}, ${nombresDias[conflicto.dia]} ${aHora(conflicto.inicioTope)}-${aHora(conflicto.terminoTope)}`
                          : `Disponible · ${obtenerDocente(opcion)}`;
                        return (
                          <option value={opcion.paquete} key={opcion.paquete} disabled={Boolean(conflicto)}>
                            {opcion.seccion} · {opcion.categoria_paquete || "Paquete"} · {detalle}
                          </option>
                        );
                      })}
                    </select>
                    {ramosTotales[codigo].some((opcion) => detectarTopesEntre(opcion, otrosRamos).length > 0) && (
                      <p className="section-help">Las secciones incompatibles aparecen deshabilitadas e indican el ramo y tramo que generan el tope.</p>
                    )}
                    <div className="course-meta"><Icon name="clock" size={14} /> {obtenerDocente(seccion)}</div>
                    <div className="activity-tags">
                      {tipos.slice(0, 4).map((tipo) => <span key={tipo}>{tipo}</span>)}
                      {tipos.length > 4 && <span>+{tipos.length - 4}</span>}
                    </div>
                    {seccion.actividades_sin_horario?.length > 0 && (
                      <p className="no-time-note">Hay actividades sin horario publicado.</p>
                    )}
                  </article>
                );
              }) : (
                <div className="selected-empty">
                  <span className="empty-hint-icon"><Icon name="book" size={20} /></span>
                  <strong>Aún no agregas ramos</strong>
                  <span>Busca una asignatura arriba y agrégala a tu semana.</span>
                </div>
              )}
            </div>
            {cursosSeleccionados.length > 0 && (
              <button className="text-action" type="button" onClick={explorarCombinaciones}>
                Explorar combinaciones automáticas <span aria-hidden="true">→</span>
              </button>
            )}
          </section>
        </aside>
      </div>
      <footer className="planner-footer"><span>Planificador de horarios UDP</span><Link href="/carreras"><a>Cambiar carrera</a></Link></footer>
      {mostrarConfirmacionLimpieza && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setMostrarConfirmacionLimpieza(false);
        }}>
          <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="clear-title" aria-describedby="clear-description">
            <span className="dialog-icon"><Icon name="trash" size={20} /></span>
            <h2 id="clear-title">¿Limpiar tu horario?</h2>
            <p id="clear-description">Se quitarán las {seleccion.length} asignatura{seleccion.length === 1 ? "" : "s"} de esta carrera en este navegador.</p>
            <div className="dialog-actions">
              <button className="button button-subtle" type="button" onClick={() => setMostrarConfirmacionLimpieza(false)}>Cancelar</button>
              <button className="button button-danger" type="button" onClick={confirmarLimpieza}>Limpiar horario</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
};

export default Planificador;
