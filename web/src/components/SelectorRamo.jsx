import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "./Icon";

const limpiarTexto = (valor) =>
  valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");

const SelectorRamo = ({
  cursos,
  codigoSeleccionado,
  codigoExcluir,
  obtenerDisponibilidad,
  onSelect,
}) => {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const raizRef = useRef(null);
  const busquedaRef = useRef(null);
  const cursoSeleccionado = cursos.find((curso) => curso.codigo === codigoSeleccionado);

  const cursosFiltrados = useMemo(() => {
    const criterio = limpiarTexto(busqueda.trim());
    if (!criterio) return cursos;
    return cursos.filter((curso) =>
      limpiarTexto(`${curso.codigo} ${curso.codigoCurricular || ""} ${curso.nombre}`).includes(criterio)
    );
  }, [busqueda, cursos]);
  const cursosAgrupados = useMemo(() => {
    const categorias = new Map();
    cursosFiltrados.forEach((curso) => {
      const categoria = curso.esCfg ? "CFG" : curso.esIngles ? "INGLÉS" : curso.esElectivo ? "ELECTIVOS" : "ASIGNATURAS OBLIGATORIAS";
      const semestre = Number(curso.semestre);
      const etiqueta = categoria === "ASIGNATURAS OBLIGATORIAS" && Number.isFinite(semestre) && semestre > 0 ? `Semestre ${semestre}` : "";
      if (!categorias.has(categoria)) categorias.set(categoria, new Map());
      const grupos = categorias.get(categoria);
      if (!grupos.has(etiqueta)) grupos.set(etiqueta, []);
      grupos.get(etiqueta).push(curso);
    });
    const orden = ["ASIGNATURAS OBLIGATORIAS", "INGLÉS", "ELECTIVOS", "CFG"];
    return orden.filter((categoria) => categorias.has(categoria)).map((categoria) => ({
      categoria,
      grupos: [...categorias.get(categoria).entries()].sort(([a], [b]) => Number(a.replace("Semestre ", "")) - Number(b.replace("Semestre ", ""))).map(([etiqueta, ramos]) => ({ etiqueta, ramos })),
    }));
  }, [cursosFiltrados]);

  useEffect(() => {
    if (abierto) busquedaRef.current?.focus();
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrarFuera = (evento) => {
      if (!raizRef.current?.contains(evento.target)) {
        setAbierto(false);
        setBusqueda("");
      }
    };
    document.addEventListener("mousedown", cerrarFuera);
    return () => document.removeEventListener("mousedown", cerrarFuera);
  }, [abierto]);

  const seleccionar = (curso) => {
    onSelect(curso.codigo);
    setAbierto(false);
    setBusqueda("");
  };

  return (
    <div className={`ramo-combobox${abierto ? " is-open" : ""}`} ref={raizRef}>
      <button
        className={`ramo-combobox-trigger${cursoSeleccionado ? " has-value" : ""}`}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        onClick={() => setAbierto((actual) => !actual)}
      >
        <span className="ramo-trigger-copy">
          {cursoSeleccionado ? <><strong>{cursoSeleccionado.nombre}</strong><small>{cursoSeleccionado.codigo}</small></> : <span>Seleccionar ramo</span>}
        </span>
        <Icon name="chevron" size={16} className="ramo-chevron" />
      </button>

      {abierto && (
        <div className="ramo-combobox-popover" role="dialog" aria-label="Seleccionar ramo">
          <label className="ramo-combobox-search">
            <Icon name="search" size={16} />
            <input
              ref={busquedaRef}
              type="search"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Escape") {
                  setAbierto(false);
                  setBusqueda("");
                }
              }}
              placeholder="Buscar por nombre o código"
              aria-label="Buscar ramo por nombre o código"
            />
          </label>
          <div className="ramo-combobox-list" role="listbox" aria-label="Ramos disponibles">
            {cursosAgrupados.map(({ categoria, grupos }) => <section className={`ramo-combobox-category is-${categoria.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, "-")}`} key={categoria}><span className="ramo-combobox-category-label">{categoria}</span>{grupos.map(({ etiqueta, ramos }) => <div className="ramo-combobox-group" key={etiqueta || categoria}>{etiqueta && <span className="ramo-combobox-group-label">{etiqueta}</span>}{ramos.map((curso) => {
              const disponibilidad = obtenerDisponibilidad(curso, codigoExcluir);
              const yaSeleccionado = codigoExcluir !== curso.codigo && disponibilidad.duplicado;
              const sinSecciones = disponibilidad.cantidad === 0;
              const deshabilitado = yaSeleccionado || sinSecciones || curso.estadoAcademico === "bloqueado" || curso.estadoAcademico === "validar";
              const estadoAcademico = curso.estadoAcademico === "adelantable" ? "Adelantable" : curso.estadoAcademico === "pendiente" ? "Pendiente" : curso.estadoAcademico === "habilitado" ? "Habilitado" : curso.estadoAcademico === "bloqueado" ? curso.motivoBloqueo || `Bloqueado · falta ${(curso.faltantesNombres || curso.faltantes).join(", ")}` : curso.estadoAcademico === "validar" ? "Requiere validación" : "";
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={curso.codigo === codigoSeleccionado}
                  className="ramo-combobox-option"
                  key={curso.codigo}
                  title={curso.motivoValidacion || ""}
                  disabled={deshabilitado}
                  onClick={() => seleccionar(curso)}
                >
                  <span className="ramo-option-copy"><strong>{curso.nombre}</strong><small>{curso.codigo}{curso.esIngles && curso.codigoCurricular ? ` · malla ${curso.codigoCurricular}` : ""}{curso.creditos ? ` · ${curso.creditos} créditos` : ""}</small></span>
                  <span className={`ramo-option-status${deshabilitado ? " unavailable" : ""}`}>
                    {yaSeleccionado ? "Ya agregado" : curso.estadoAcademico === "bloqueado" ? estadoAcademico : curso.estadoAcademico === "validar" ? estadoAcademico : sinSecciones ? "Sin secciones compatibles" : `${estadoAcademico ? `${estadoAcademico} · ` : ""}${disponibilidad.cantidad} secciones`}
                  </span>
                </button>
              );
            })}</div>)}</section>)}
            {cursosFiltrados.length === 0 && <p className="ramo-no-results">No encontramos ramos con ese nombre o código.</p>}
          </div>
          <div className="ramo-combobox-foot">{cursosFiltrados.length} ramos en esta oferta</div>
        </div>
      )}
    </div>
  );
};

export default SelectorRamo;
