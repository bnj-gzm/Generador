import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Horario from "../components/Horario";
import InfoSeccion from "../components/InfoSeccion";
import Icon from "../components/Icon";
import generarHorarios from "../utils/generarHorarios";
import ordenarHorariosSegunVentana from "../utils/ordenarHorariosSegunVentana";
import FlujoPasos from "../components/FlujoPasos";
import { usePerfilAcademico } from "../context/PerfilAcademicoContext";

const Horarios = () => {
  const router = useRouter();
  const { perfil, cargado } = usePerfilAcademico();
  const [ramos, setRamos] = useState(null);
  const [carrera, setCarrera] = useState("informatica");
  const [combinacionActual, setCombinacionActual] = useState(0);
  const [cargaTerminada, setCargaTerminada] = useState(false);

  useEffect(() => {
    try {
      const guardados = JSON.parse(window.localStorage.getItem("ramos"));
      const carreraGuardada = window.localStorage.getItem("carrera") || "informatica";
      const seleccionGuardada = JSON.parse(window.localStorage.getItem(`udp-planificador-${carreraGuardada}`) || "[]");
      const tieneSeleccion = Array.isArray(seleccionGuardada) && seleccionGuardada.length > 0;
      setRamos(tieneSeleccion && Array.isArray(guardados) ? guardados.filter(Boolean) : []);
      setCarrera(carreraGuardada);
    } catch {
      setRamos([]);
    }
    setCargaTerminada(true);
  }, []);

  useEffect(() => {
    if (!cargado || !router.isReady || !cargaTerminada) return;
    if (!perfil.mallaRevisada?.[perfil.carrera]) router.replace(`/malla?carrera=${perfil.carrera}`);
    else if (carrera !== perfil.carrera) router.replace(`/selector?carrera=${perfil.carrera}`);
    else if (!ramos?.length) router.replace(`/selector?carrera=${perfil.carrera}`);
  }, [cargado, router.isReady, cargaTerminada, ramos, carrera, perfil.carrera, perfil.mallaRevisada]);

  const combinaciones = useMemo(() => {
    if (!ramos?.length || carrera !== perfil.carrera) return [];
    return ordenarHorariosSegunVentana(generarHorarios(ramos));
  }, [ramos, carrera, perfil.carrera]);

  if (ramos === null || !cargado || !router.isReady || !cargaTerminada || !ramos.length || carrera !== perfil.carrera) {
    return <main className="app-page loading-page"><span className="loading-spinner" /> Preparando combinaciones...</main>;
  }

  if (!ramos.length || !combinaciones.length) {
    return (
    <main className="app-page empty-results-page">
        <FlujoPasos activo={2} completados={[1]} />
        <div className="panel-card empty-results-card">
          <span className="empty-hint-icon"><Icon name="calendar" size={22} /></span>
          <p className="eyebrow">HORARIOS UDP</p>
          <h1>No encontramos una combinación sin topes</h1>
          <p>Vuelve a la pantalla de generación para cambiar una sección o revisar las asignaturas elegidas.</p>
          <Link href={`/selector?carrera=${carrera}`}><a className="button button-primary">Volver a generar horario</a></Link>
        </div>
      </main>
    );
  }

  const combinacion = combinaciones[combinacionActual];
  const cambiarCombinacion = (valor) => setCombinacionActual(Number.parseInt(valor, 10));

  return (
    <main className="app-page results-page">
      <FlujoPasos activo={2} completados={[1]} />
      <header className="app-topbar">
        <Link href={`/selector?carrera=${carrera}`}>
          <a className="brand-lockup"><span className="brand-mark"><Icon name="calendar" size={20} /></span><span><strong>Horario UDP</strong><small>Combinaciones compatibles</small></span></a>
        </Link>
        <div className="topbar-actions">
          <button className="button button-subtle no-print" type="button" onClick={() => window.print()}><Icon name="printer" /> Imprimir</button>
          <Link href={`/selector?carrera=${carrera}`}><a className="button button-primary no-print"><Icon name="arrow" /> Editar selección</a></Link>
        </div>
      </header>

      <section className="planner-heading results-heading">
        <div><p className="eyebrow">GENERACIÓN ORIGINAL UDP</p><h1>Combinaciones sin topes</h1><p className="page-lede">La lógica original ordena los horarios por ventanas libres.</p></div>
        <div className="combination-pager no-print">
          <button className="button button-subtle" type="button" disabled={combinacionActual === 0} onClick={() => setCombinacionActual((actual) => actual - 1)}>Anterior</button>
          <strong>{combinacionActual + 1} <span>/ {combinaciones.length}</span></strong>
          <button className="button button-subtle" type="button" disabled={combinacionActual + 1 === combinaciones.length} onClick={() => setCombinacionActual((actual) => actual + 1)}>Siguiente</button>
        </div>
      </section>

      <div className="results-layout">
        <section className="calendar-panel panel-card">
          <div className="panel-heading"><div><h2><Icon name="calendar" size={19} /> Horario semanal</h2><p>Combinación {combinacionActual + 1} · sin topes detectados</p></div><span className="schedule-status"><Icon name="check" size={15} /> Compatible</span></div>
          <Horario secciones={combinacion.secciones} />
        </section>
        <aside className="panel-card result-sidebar">
          <div className="panel-heading"><div><h2><Icon name="book" size={18} /> Asignaturas</h2><p>Secciones de esta combinación</p></div><span className="count-pill">{combinacion.secciones.length}</span></div>
          <div className="result-course-list">
            {combinacion.secciones.map((seccion) => (
              <InfoSeccion
                key={seccion.paquete}
                seccion={seccion}
                combinaciones={combinaciones}
                secciones={combinacion.secciones}
                handleCombinationChange={cambiarCombinacion}
                combinacionActual={combinacionActual}
              />
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
};

export default Horarios;
