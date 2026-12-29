import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import useRamos from "../hooks/useRamos";
import detectarTopes from "../utils/detectarTopes";
import { detectarTopesEntre } from "../utils/detectarTopes";
import CalendarioSemanal from "./CalendarioSemanal";
import Icon from "./Icon";
import SelectorRamo from "./SelectorRamo";
import FlujoPasos from "./FlujoPasos";
import { usePerfilAcademico } from "../context/PerfilAcademicoContext";
import { normalizarCodigoCurricular } from "../utils/estadoAcademico";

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
  const carreraSolicitada = typeof router.query.carrera === "string" ? router.query.carrera : null;
  const codigoConsulta = typeof router.query.ramo === "string" ? router.query.ramo : null;
  const { perfil, avanceAcademico, actualizarPerfil, cargado } = usePerfilAcademico();
  const [mostrarTodaOferta, setMostrarTodaOferta] = useState(false);
  const carrera = perfil.carrera;
  const [, , ramosTotales] = useRamos(carrera);
  const [seleccion, setSeleccion] = useState([]);
  const [filasVacias, setFilasVacias] = useState([]);
  const [carreraCargada, setCarreraCargada] = useState(null);
  const [mostrarConfirmacionLimpieza, setMostrarConfirmacionLimpieza] = useState(false);
  const consultaAplicada = useRef(null);
  const siguienteFilaVacia = useRef(1);
  const cursos = useMemo(
    () => Object.keys(ramosTotales).map((codigo) => ({
      codigo,
      nombre: ramosTotales[codigo][0].nombre,
      secciones: ramosTotales[codigo],
    })),
    [carrera]
  );

  useEffect(() => {
    if (carreraSolicitada && carreraSolicitada !== perfil.carrera) {
      actualizarPerfil({ carrera: carreraSolicitada, semestreIngreso: 1, semestreActual: 1 });
    }
  }, [carreraSolicitada]);

  useEffect(() => {
    if (!cargado || !router.isReady || (carreraSolicitada && carreraSolicitada !== perfil.carrera)) return;
    if (!perfil.mallaRevisada?.[carrera]) router.replace(`/malla?carrera=${carrera}`);
  }, [cargado, router.isReady, carrera, perfil.mallaRevisada, carreraSolicitada]);

  const mapaCurricular = avanceAcademico.ramos;
  const cursosConEstado = cursos.map((curso) => {
    const curricular = avanceAcademico.porCodigoOferta[normalizarCodigoCurricular(curso.codigo)];
    const evaluacion = curricular || { estado: "validar", faltantes: [] };
    const faltantesNombres = evaluacion.faltantes.map((codigo) => mapaCurricular.find((ramo) => normalizarCodigoCurricular(ramo.codigo) === normalizarCodigoCurricular(codigo))?.nombre || codigo);
    return { ...curso, nombre: curricular?.nombre || curso.nombre, codigoCurricular: curricular?.codigo, semestre: curricular?.semestre, esCfg: Boolean(curricular?.esCfg) || /^CFG\d/i.test(curso.codigo), esIngles: Boolean(curricular?.esIngles) || /^CIG\d/i.test(curso.codigo) || /^CIG-/i.test(curricular?.codigo || ""), esElectivo: Boolean(curricular?.esElectivo), motivoValidacion: curricular?.motivoValidacion, motivoBloqueo: evaluacion.motivoBloqueo, creditos: curso.secciones[0]?.creditos_asignatura ?? curricular?.creditos, estadoAcademico: evaluacion.estado, faltantes: evaluacion.faltantes, faltantesNombres };
  });
  const cursosFiltrados = mostrarTodaOferta
    ? cursosConEstado.filter((curso) => curso.estadoAcademico !== "aprobado")
    : cursosConEstado.filter((curso) => ["pendiente", "habilitado", "adelantable"].includes(curso.estadoAcademico) || ((curso.esElectivo || curso.esIngles) && curso.estadoAcademico === "validar"));
  const cfgPoolAvailable = cursosConEstado.some((curso) => curso.esCfg && ["pendiente", "habilitado", "adelantable"].includes(curso.estadoAcademico));
  const electivePoolAvailable = cursosConEstado.some((curso) => curso.esElectivo && ["pendiente", "habilitado", "adelantable"].includes(curso.estadoAcademico));
  const ramosElegiblesSinOferta = mapaCurricular.filter((ramo) =>
    ["pendiente", "habilitado", "adelantable"].includes(ramo.estado) &&
    !(cfgPoolAvailable && /^CFG-\d+$/i.test(ramo.codigo || "")) &&
    !(electivePoolAvailable && /electivo profesional/i.test(ramo.nombre || "")) &&
    !Object.keys(ramosTotales).some((codigo) => normalizarCodigoCurricular(codigo) === normalizarCodigoCurricular(ramo.codigoOferta))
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
    setFilasVacias(validos.length ? [] : [{ id: "fila-vacia-0" }]);
    siguienteFilaVacia.current = 1;
    setCarreraCargada(carrera);
  }, [carrera]);

  useEffect(() => {
    if (carreraCargada === carrera) {
      window.localStorage.setItem(`udp-planificador-${carrera}`, JSON.stringify(seleccion));
    }
  }, [seleccion, carrera, carreraCargada]);

  useEffect(() => {
    if (carreraCargada !== carrera || !perfil) return;
    const permitidos = new Set(cursosConEstado.filter((curso) => ["pendiente", "habilitado", "adelantable"].includes(curso.estadoAcademico)).map((curso) => curso.codigo));
    setSeleccion((actual) => actual.filter((item) => permitidos.has(item.codigo)));
  }, [perfil, carrera, carreraCargada]);

  const cursosSeleccionados = seleccion
    .map((item) => ({
      codigo: item.codigo,
      nombre: cursosConEstado.find((curso) => curso.codigo === item.codigo)?.nombre,
      seccion: ramosTotales[item.codigo]?.find((opcion) => opcion.paquete === item.paquete),
    }))
    .filter((item) => item.seccion)
    .map((item) => ({ ...item, seccion: { ...item.seccion, nombre: item.nombre || item.seccion.nombre } }));
  const secciones = cursosSeleccionados.map((item) => item.seccion);
  useEffect(() => {
    if (!codigoConsulta || carreraCargada !== carrera || consultaAplicada.current === codigoConsulta) return;
    const cursoCurricular = cursosConEstado.find((item) => normalizarCodigoCurricular(item.codigo) === normalizarCodigoCurricular(codigoConsulta) || normalizarCodigoCurricular(item.codigoCurricular) === normalizarCodigoCurricular(codigoConsulta));
    const curso = cursos.find((item) => item.codigo === cursoCurricular?.codigo);
    if (!curso || !cursoCurricular || !["pendiente", "habilitado", "adelantable"].includes(cursoCurricular.estadoAcademico)) return;
    const seccion = curso.secciones.find((opcion) => detectarTopesEntre(opcion, cursosSeleccionados.map((item) => item.seccion)).length === 0);
    if (!seccion) return;
    setSeleccion((actual) => actual.some((item) => item.codigo === curso.codigo) ? actual : [...actual, { codigo: curso.codigo, paquete: seccion.paquete }]);
    setFilasVacias((actual) => actual.length ? actual.slice(1) : actual);
    consultaAplicada.current = codigoConsulta;
  }, [codigoConsulta, carreraCargada, carrera, cursos, cursosConEstado, cursosSeleccionados]);
  const topes = detectarTopes(secciones);
  const resumenTopes = agruparTopes(topes);
  const filasPlanificador = [
    ...cursosSeleccionados.map((item) => ({ id: `ramo-${item.codigo}`, ...item, idFilaVacia: null })),
    ...filasVacias.map((fila) => ({ id: fila.id, codigo: null, seccion: null, idFilaVacia: fila.id })),
  ];
  const obtenerDisponibilidad = (curso, codigoExcluir) => {
    const otrasSecciones = cursosSeleccionados
      .filter((item) => item.codigo !== codigoExcluir)
      .map((item) => item.seccion);
    return {
      duplicado: seleccion.some((item) => item.codigo === curso.codigo && item.codigo !== codigoExcluir),
      cantidad: curso.estadoAcademico === "bloqueado" || curso.estadoAcademico === "validar"
        ? 0
        : curso.secciones.filter((opcion) => detectarTopesEntre(opcion, otrasSecciones).length === 0).length,
    };
  };

  const crearFilaVacia = () => ({ id: `fila-vacia-${siguienteFilaVacia.current++}` });

  const agregarFilaVacia = () => {
    const fila = crearFilaVacia();
    setFilasVacias((actual) => [...actual, fila]);
  };

  const seleccionarRamo = (codigoActual, codigoNuevo, idFilaVacia) => {
    const curso = cursos.find((item) => item.codigo === codigoNuevo);
    if (!curso) return;
    const otrasSecciones = cursosSeleccionados
      .filter((item) => item.codigo !== codigoActual)
      .map((item) => item.seccion);
    const seccionCompatible = curso.secciones.find(
      (seccion) => detectarTopesEntre(seccion, otrasSecciones).length === 0
    );
    if (!seccionCompatible) return;

    setSeleccion((actual) => {
      if (codigoActual) {
        return actual.map((item) => item.codigo === codigoActual
          ? { codigo: codigoNuevo, paquete: seccionCompatible.paquete }
          : item);
      }
      if (actual.some((item) => item.codigo === codigoNuevo)) return actual;
      return [...actual, { codigo: codigoNuevo, paquete: seccionCompatible.paquete }];
    });
    if (idFilaVacia) {
      setFilasVacias((actual) => actual.filter((fila) => fila.id !== idFilaVacia));
    }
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

  const quitarRamo = (codigo) => {
    setSeleccion((actual) => actual.filter((item) => item.codigo !== codigo));
    if (seleccion.length === 1 && filasVacias.length === 0) {
      setFilasVacias([crearFilaVacia()]);
    }
  };

  const limpiarHorario = () => {
    if (seleccion.length) setMostrarConfirmacionLimpieza(true);
  };

  const confirmarLimpieza = () => {
    setSeleccion([]);
    setFilasVacias([crearFilaVacia()]);
    setMostrarConfirmacionLimpieza(false);
  };

  const explorarCombinaciones = () => {
    window.localStorage.setItem(
      "ramos",
      JSON.stringify(cursosSeleccionados.map((item) => ramosTotales[item.codigo].map((seccion) => ({ ...seccion, nombre: item.nombre || seccion.nombre }))))
    );
    window.localStorage.setItem("carrera", carrera);
    router.push("/horarios");
  };

  const nombreCarrera =
    carrera === "obras_civiles" ? "Ingeniería Civil en Obras Civiles" : "Ingeniería Civil en Informática y Telecomunicaciones";

  if (!cargado || !router.isReady || (carreraSolicitada && carreraSolicitada !== perfil.carrera) || !perfil.mallaRevisada?.[carrera]) return <main className="app-page loading-page"><span className="loading-spinner" /> Abriendo el paso de planificación…</main>;

  return (
    <main className={`app-page planner-page${modo === "planificador" ? " selection-mode" : ""}`}>
      <FlujoPasos activo={2} completados={[1]} />
      <header className="app-topbar">
        <Link href="/carreras">
          <a className="brand-lockup" aria-label="Cambiar carrera">
            <span className="brand-mark"><Icon name="calendar" size={20} /></span>
            <span><strong>Horario UDP</strong><small>{nombreCarrera}</small></span>
          </a>
        </Link>
        <div className="topbar-actions">
          <Link href={`/malla?carrera=${carrera}`}><a className="button button-subtle">Volver a la malla</a></Link>
          <span className="save-indicator"><span className="save-dot" /> Guardado en este navegador</span>
          <button className="button button-subtle" type="button" onClick={() => window.print()}>
            <Icon name="download" /> <span>Guardar PDF</span>
          </button>
        </div>
      </header>

      <section className="planner-heading">
        <div>
          <p className="eyebrow">{modo === "simulador" ? "SIMULADOR SEMESTRAL · UDP" : "PASO 2 · GENERADOR DE HORARIOS · UDP"}</p>
          <h1>{modo === "simulador" ? "Prueba tu horario" : "Selecciona asignaturas y arma tu semana"}</h1>
          <p className="page-lede">Elige ramos pendientes, habilitados o adelantables que tengan secciones en la oferta.</p>
        </div>
        <div className="planner-heading-actions">
          <button className="button button-quiet" type="button" onClick={limpiarHorario} disabled={!seleccion.length}>
            <Icon name="trash" /> Limpiar horario
          </button>
          <span className="selection-count"><strong>{seleccion.length}</strong> asignatura{seleccion.length === 1 ? "" : "s"}</span>
        </div>
      </section>

      <section className="academic-availability panel-card" aria-label="Asignaturas disponibles para tu avance curricular">
        <div className="academic-availability-heading"><div><p className="eyebrow">PERFIL ACADÉMICO · {perfil.semestreActual}° SEMESTRE</p><h2>Asignaturas disponibles para tu avance curricular</h2><p>Habilitación por prerrequisitos de la malla; los ramos sin correspondencia curricular requieren validación.</p></div><Link href={`/malla?carrera=${carrera}`}><a className="text-action">Editar perfil y malla →</a></Link></div>
        <div className="academic-status-grid">
          {["pendiente", "habilitado", "adelantable", "bloqueado", "validar"].map((estado) => <div className={`academic-status-card status-${estado}`} key={estado}><span>{estado === "pendiente" ? "Ramos pendientes" : estado === "habilitado" ? "Habilitados del semestre" : estado === "adelantable" ? "Adelantables" : estado === "bloqueado" ? "Bloqueados" : "Malla por validar"}</span><strong>{cursosConEstado.filter((curso) => curso.estadoAcademico === estado).length}</strong></div>)}
        </div>
        {!mapaCurricular.length && <p className="academic-warning">No hay una malla curricular validada para esta carrera. La oferta de cursos no se habilita automáticamente.</p>}
        {!!cursosConEstado.filter((curso) => curso.estadoAcademico === "validar").length && <p className="academic-warning">{cursosConEstado.filter((curso) => curso.estadoAcademico === "validar").length} asignaturas de la oferta no tienen coincidencia exacta con la malla cargada y requieren validación antes de habilitarse.</p>}
        {!!cursosConEstado.filter((curso) => curso.estadoAcademico === "bloqueado").length && <p className="academic-warning">Bloqueados por prerrequisitos: {cursosConEstado.filter((curso) => curso.estadoAcademico === "bloqueado").slice(0, 5).map((curso) => `${curso.codigo} (falta ${curso.faltantesNombres.join(", ")})`).join(" · ")}</p>}
        {!!ramosElegiblesSinOferta.length && <div className="academic-warning"><strong>Habilitados por la malla, sin secciones en esta oferta:</strong>{[...new Set(ramosElegiblesSinOferta.map((ramo) => ramo.semestre))].sort((a, b) => a - b).map((semestre) => <p className="availability-missing-term" key={semestre}>Semestre {semestre}: {ramosElegiblesSinOferta.filter((ramo) => ramo.semestre === semestre).map((ramo) => ramo.nombre).join(", ")}</p>)}</div>}
        <label className="academic-all-toggle"><input type="checkbox" checked={mostrarTodaOferta} onChange={(event) => setMostrarTodaOferta(event.target.checked)} /> Explorar toda la oferta académica cargada</label>
      </section>

      <div className={`planner-layout${topes.length ? " has-conflicts" : ""}`}>
        <section className="calendar-panel panel-card" aria-label="Calendario semanal">
          <div className="panel-heading calendar-panel-heading">
            <div>
              <h2><Icon name="calendar" size={19} /> Semana</h2>
              <p>Lunes a viernes · Bloques A–G · 08:30 a 18:50</p>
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
          <section className="panel-card selected-panel">
            <div className="panel-heading selected-heading">
              <div><h2><Icon name="book" size={18} /> Ramos del horario</h2><p>Selecciona un ramo y una sección compatible</p></div>
              <span className="count-pill">{seleccion.length}</span>
            </div>
            <div className="course-selection-rows">
              {filasPlanificador.map((fila) => {
                const codigo = fila.codigo;
                const seccion = fila.seccion;
                const tipos = seccion ? [...new Set([
                  ...seccion.horarios.map((horario) => obtenerTipoActividad(horario[2])),
                  ...(seccion.actividades_sin_horario || []).map((actividad) => obtenerTipoActividad(actividad.descripcion)),
                ])] : [];
                const otrosRamos = cursosSeleccionados
                  .filter((otro) => otro.codigo !== codigo)
                  .map((otro) => otro.seccion);
                return (
                  <article className={`course-selection-row${seccion ? " has-course" : " is-empty"}`} key={fila.id}>
                    <div className="course-selection-fields">
                      <div className="selection-field ramo-field">
                        <span className="selection-field-label">Ramo</span>
                        <SelectorRamo
                          cursos={cursosFiltrados}
                          codigoSeleccionado={codigo}
                          codigoExcluir={codigo}
                          obtenerDisponibilidad={obtenerDisponibilidad}
                          onSelect={(nuevoCodigo) => seleccionarRamo(codigo, nuevoCodigo, fila.idFilaVacia)}
                        />
                      </div>
                      <div className="selection-field section-field">
                        <label className="selection-field-label" htmlFor={`section-${fila.id}`}>Sección</label>
                        <select
                          id={`section-${fila.id}`}
                          className="section-select"
                          value={seccion?.paquete || ""}
                          disabled={!seccion}
                          onChange={(evento) => cambiarSeccion(codigo, evento.target.value)}
                        >
                          <option value="" disabled>{seccion ? "Seleccionar sección" : "Elige un ramo"}</option>
                          {seccion && ramosTotales[codigo].map((opcion) => {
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
                      </div>
                      <button
                        className="icon-button remove-button row-remove-button"
                        type="button"
                        aria-label={seccion ? `Quitar ${seccion.nombre}` : "Eliminar fila de ramo"}
                        onClick={() => seccion
                          ? quitarRamo(codigo)
                          : setFilasVacias((actual) => actual.filter((item) => item.id !== fila.id))}
                      >
                        <Icon name="close" size={17} />
                      </button>
                    </div>
                    {seccion && (
                      <div className="selection-row-details">
                        <span className={`course-color course-color-${colorPorRamo(codigo)}`} />
                        <span className="course-meta"><Icon name="clock" size={13} /> {obtenerDocente(seccion)}</span>
                        <div className="activity-tags">
                          {tipos.slice(0, 4).map((tipo) => <span key={tipo}>{tipo}</span>)}
                          {tipos.length > 4 && <span>+{tipos.length - 4}</span>}
                        </div>
                        {seccion.actividades_sin_horario?.length > 0 && <p className="no-time-note">Hay actividades sin horario publicado.</p>}
                      </div>
                    )}
                  </article>
                );
              })}
              {filasPlanificador.length === 0 && (
                <div className="selection-rows-empty"><span className="empty-hint-icon"><Icon name="book" size={19} /></span><span>Agrega un ramo para empezar a construir tu semana.</span></div>
              )}
            </div>
            <button className="add-course-row" type="button" onClick={agregarFilaVacia}><Icon name="plus" size={16} /> AGREGAR OTRO RAMO</button>
            {modo !== "planificador" && cursosSeleccionados.length > 0 && (
              <button className="text-action" type="button" onClick={explorarCombinaciones}>
                Explorar combinaciones automáticas <span aria-hidden="true">→</span>
              </button>
            )}
          </section>
        </aside>
      </div>
      {modo === "planificador" && <div className="planner-stage-actions"><Link href={`/malla?carrera=${carrera}`}><a className="button button-subtle">← Volver a la malla</a></Link><button className="button button-primary" type="button" disabled={!seleccion.length} onClick={explorarCombinaciones}>Ver horarios compatibles <span aria-hidden="true">→</span></button></div>}
      <footer className="planner-footer"><span>Generador de horarios UDP</span><Link href="/malla"><a>Volver a la malla</a></Link></footer>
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
