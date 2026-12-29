import { useState } from "react";
import { useRouter } from "next/router";
import mallaInformatica from "../assets/malla/data_INF.json";
import mallaObras from "../assets/malla/data_OBR.json";
import coloresInformatica from "../assets/malla/colors_INF.json";
import coloresObras from "../assets/malla/colors_OBR.json";
import { usePerfilAcademico } from "../context/PerfilAcademicoContext";
import { evaluarRamo } from "../utils/estadoAcademico";
import FlujoPasos from "./FlujoPasos";

const carreras = {
  informatica: "Ingeniería Civil en Informática y Telecomunicaciones",
  obras_civiles: "Ingeniería Civil en Obras Civiles",
};
const datos = { informatica: mallaInformatica, obras_civiles: mallaObras };
const colores = { informatica: coloresInformatica, obras_civiles: coloresObras };
const nombresEstado = { aprobado: "Aprobada", pendiente: "Pendiente", habilitado: "Habilitada", adelantable: "Adelantable", bloqueado: "Bloqueada", validar: "Requiere validación" };

const MallaCurricular = () => {
  const { perfil, avanceAcademico, actualizarPerfil } = usePerfilAcademico();
  const router = useRouter();
  const [aviso, setAviso] = useState("");
  const carrera = perfil.carrera;
  const malla = datos[carrera] || mallaInformatica;
  const ramos = avanceAcademico.ramos;
  const semestres = Object.keys(malla).map((key) => ({ numero: Number(key.slice(1)), ramos: ramos.filter((ramo) => ramo.semestre === Number(key.slice(1))) }));
  const aprobadas = perfil.aprobadas?.[carrera] || [];
  const estado = (ramo) => avanceAcademico.porId[ramo.id]?.estado || "validar";
  const creditosAprobados = ramos.filter((ramo) => aprobadas.includes(ramo.id)).reduce((suma, ramo) => suma + (Number(ramo.creditos) || 0), 0);
  const totalCreditos = ramos.reduce((suma, ramo) => suma + (Number(ramo.creditos) || 0), 0);
  const totalAprobadas = ramos.filter((ramo) => aprobadas.includes(ramo.id)).length;
  const porcentaje = ramos.length ? Math.round(totalAprobadas / ramos.length * 100) : 0;
  const cambiarCarrera = (nueva) => {
    actualizarPerfil({ carrera: nueva, semestreIngreso: 1, semestreActual: 1 });
    router.replace(`/malla?carrera=${nueva}`, undefined, { shallow: true });
  };
  const alternarAprobacion = (ramo) => {
    setAviso("");
    if (!aprobadas.includes(ramo.id)) {
      const evaluacion = evaluarRamo(ramo, perfil, ramos);
      if (evaluacion.estado === "validar") {
        setAviso(`No puedes marcar “${ramo.nombre}” como aprobada porque sus prerrequisitos requieren validación.`);
        return;
      }
      if (evaluacion.estado === "bloqueado") {
        if (evaluacion.motivoBloqueo) {
          setAviso(`No puedes marcar “${ramo.nombre}” como aprobada. ${evaluacion.motivoBloqueo}`);
          return;
        }
        const faltantes = evaluacion.faltantes.map((codigo) => ramos.find((item) => item.codigo === codigo)?.nombre || codigo);
        setAviso(`No puedes marcar “${ramo.nombre}” como aprobada porque todavía tiene prerrequisitos pendientes: ${faltantes.join(", ")}.`);
        return;
      }
      actualizarPerfil({ aprobadas: { ...perfil.aprobadas, [carrera]: [...aprobadas, ramo.id] } });
      return;
    }

    const dependientes = [];
    const quitar = new Set([ramo.id]);
    const codigosQuitar = new Set([ramo.codigo].filter(Boolean));
    let cambio = true;
    while (cambio) {
      cambio = false;
      ramos.forEach((candidato) => {
        if (!aprobadas.includes(candidato.id) || quitar.has(candidato.id) || !candidato.prerequisitos) return;
        if (candidato.prerequisitos.some((codigo) => codigosQuitar.has(codigo))) {
          quitar.add(candidato.id);
          if (candidato.codigo) codigosQuitar.add(candidato.codigo);
          dependientes.push(candidato);
          cambio = true;
        }
      });
    }
    if (dependientes.length) {
      const nombres = dependientes.map((item) => item.nombre).join(", ");
      const confirma = window.confirm(`Al quitar la aprobación de “${ramo.nombre}”, también quedarían sin prerrequisito aprobado estas asignaturas: ${nombres}. ¿Quieres quitar esas aprobaciones también?`);
      if (!confirma) return;
    }
    actualizarPerfil({ aprobadas: { ...perfil.aprobadas, [carrera]: aprobadas.filter((id) => !quitar.has(id)) } });
  };
  const reiniciar = () => {
    if (window.confirm("¿Reiniciar las asignaturas aprobadas de esta carrera?")) actualizarPerfil({ aprobadas: { ...perfil.aprobadas, [carrera]: [] } });
  };
  const continuar = () => {
    actualizarPerfil({ mallaRevisada: { ...perfil.mallaRevisada, [carrera]: true } });
    router.push(`/selector?carrera=${carrera}`);
  };

  return <main className="app-page malla-page">
    <FlujoPasos activo={1} completados={[]} />
    <section className="malla-heading"><div><p className="eyebrow">PASO 1 · PERFIL ACADÉMICO UDP</p><h1>Malla curricular</h1><p>Revisa tu carrera y toca directamente cada ramo que ya aprobaste.</p></div><button className="button button-subtle" type="button" onClick={reiniciar}>Reiniciar avance</button></section>
    <section className="panel-card malla-profile">
      <label>Carrera<select className="career-select" value={carrera} onChange={(event) => cambiarCarrera(event.target.value)}>{Object.entries(carreras).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}</select></label>
      <label>Semestre de ingreso / ubicación curricular<select className="career-select" value={perfil.semestreIngreso} onChange={(event) => actualizarPerfil({ semestreIngreso: Number(event.target.value) })}>{semestres.map(({ numero }) => <option key={numero} value={numero}>{numero}° semestre</option>)}</select></label>
      <label>Semestre que cursas actualmente<select className="career-select" value={perfil.semestreActual} onChange={(event) => actualizarPerfil({ semestreActual: Number(event.target.value) })}>{semestres.map(({ numero }) => <option key={numero} value={numero}>{numero}° semestre</option>)}</select></label>
    </section>
    <section className="malla-progress-grid">
      <article className="panel-card malla-progress-card"><span>Asignaturas aprobadas</span><strong>{totalAprobadas}<small> / {ramos.length}</small></strong><div className="malla-progress-track"><i style={{ width: `${porcentaje}%` }} /></div><small>{porcentaje}% de avance curricular</small></article>
      <article className="panel-card malla-progress-card"><span>Créditos acumulados</span><strong>{creditosAprobados} / {totalCreditos}</strong><small>Según los créditos registrados en la malla</small></article>
      <article className="panel-card malla-progress-card"><span>Semestres representados</span><strong>{semestres.length}</strong><small>La ubicación y avance real se muestran por separado</small></article>
    </section>
    {carrera === "obras_civiles" && <p className="academic-warning">Malla Obras Civiles basada en la referencia visual UDP 2020. Los campos incompletos o con código genérico siguen pendientes de validación y no se habilitan para inscribir automáticamente.</p>}
    <div className="malla-legend"><span><i className="legend-approved" /> Aprobado</span><span><i className="legend-enabled" /> Habilitado</span><span><i className="legend-early" /> Adelantable</span><span><i className="legend-blocked" /> Bloqueado</span><span><i className="legend-unavailable" /> Requiere validación</span></div>
    {aviso && <p className="malla-approval-alert" role="alert">{aviso}</p>}
    <div className="malla-board" aria-label="Malla curricular por semestre">{semestres.map((semestre) => <section className="malla-semester" key={semestre.numero}><header><span>SEMESTRE</span><strong>{String(semestre.numero).padStart(2, "0")}</strong><small>{semestre.ramos.length} asignaturas</small></header><div className="malla-course-list">{semestre.ramos.map((ramo) => { const estadoActual = estado(ramo); const color = colores[carrera]?.[ramo.categoria]?.[0] || "#788692"; const pendientes = ramo.prerequisitos?.filter((codigo) => !aprobadas.includes(codigo)) || []; const texto = `${ramo.nombre}. ${ramo.codigoOferta || ramo.codigo || "Código pendiente"}. ${ramo.creditos ?? "Créditos no informados"} créditos. ${nombresEstado[estadoActual] || estadoActual}${ramo.prerequisitos === null ? ". Prerrequisitos pendientes de validación" : pendientes.length ? `. Faltan: ${pendientes.join(", ")}` : ""}. Toca para alternar aprobación.`; return <button type="button" key={ramo.id} aria-pressed={aprobadas.includes(ramo.id)} title={texto} className={`malla-course is-${estadoActual}`} style={{ "--course-color": color }} onClick={() => alternarAprobacion(ramo)}><span className="malla-course-category">{colores[carrera]?.[ramo.categoria]?.[1] || ramo.categoria}</span><strong>{ramo.nombre}</strong><small>{ramo.codigoOferta || ramo.codigo || "Código pendiente"} · {ramo.creditos === null ? "créditos no informados" : `${ramo.creditos} créditos`}</small><span className="malla-course-state">{nombresEstado[estadoActual] || estadoActual}</span>{ramo.prerequisitos === null ? <span className="malla-prereq is-unknown">Prerrequisitos por validar</span> : ramo.prerequisitos.length > 0 && <span className="malla-prereq" aria-label={`Prerrequisitos: ${ramo.prerequisitos.join(", ")}`}>Requiere {ramo.prerequisitos.map((codigo) => { const requisito = ramos.find((item) => item.codigo === codigo); return <i key={codigo} className={aprobadas.includes(requisito?.id || codigo) ? "is-met" : ""} title={`${requisito?.nombre || codigo} · ${requisito?.codigoOferta || codigo}`}>{requisito?.codigoOferta || codigo}</i>; })}</span>}<span className="malla-course-hint">Toca para {aprobadas.includes(ramo.id) ? "desmarcar" : "marcar aprobada"}</span></button>; })}</div><div className="malla-semester-progress">{semestre.ramos.filter((ramo) => aprobadas.includes(ramo.id)).length} de {semestre.ramos.length} aprobadas</div></section>)}</div>
    <div className="malla-stage-actions"><span>Tu avance se guarda automáticamente en este navegador.</span><button className="button button-primary" type="button" onClick={continuar}>Continuar a generar horario <span aria-hidden="true">→</span></button></div>
    <footer className="malla-attribution">Formato y lógica curricular inspirados en <a href="https://github.com/open-source-udp/malla-interactiva" target="_blank" rel="noreferrer">malla-interactiva de open-source-udp</a>, licencia MIT. Obras Civiles conserva sus identificadores visibles en la referencia 2020; la información ausente requiere validación.</footer>
  </main>;
};

export default MallaCurricular;
