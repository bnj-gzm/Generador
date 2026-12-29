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
      limpiarTexto(`${curso.codigo} ${curso.nombre}`).includes(criterio)
    );
  }, [busqueda, cursos]);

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
            {cursosFiltrados.map((curso) => {
              const disponibilidad = obtenerDisponibilidad(curso, codigoExcluir);
              const yaSeleccionado = codigoExcluir !== curso.codigo && disponibilidad.duplicado;
              const sinSecciones = disponibilidad.cantidad === 0;
              const deshabilitado = yaSeleccionado || sinSecciones;
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={curso.codigo === codigoSeleccionado}
                  className="ramo-combobox-option"
                  key={curso.codigo}
                  disabled={deshabilitado}
                  onClick={() => seleccionar(curso)}
                >
                  <span className="ramo-option-copy"><strong>{curso.nombre}</strong><small>{curso.codigo}</small></span>
                  <span className={`ramo-option-status${deshabilitado ? " unavailable" : ""}`}>
                    {yaSeleccionado ? "Ya agregado" : sinSecciones ? "Sin secciones compatibles" : `${disponibilidad.cantidad} secciones`}
                  </span>
                </button>
              );
            })}
            {cursosFiltrados.length === 0 && <p className="ramo-no-results">No encontramos ramos con ese nombre o código.</p>}
          </div>
          <div className="ramo-combobox-foot">{cursosFiltrados.length} ramos en esta oferta</div>
        </div>
      )}
    </div>
  );
};

export default SelectorRamo;
