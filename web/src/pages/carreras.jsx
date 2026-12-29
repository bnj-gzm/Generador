import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Icon from "../components/Icon";
import { usePerfilAcademico } from "../context/PerfilAcademicoContext";

const carreras = [
  { id: "informatica", nombre: "Ingeniería Civil en Informática y Telecomunicaciones" },
  { id: "obras_civiles", nombre: "Ingeniería Civil en Obras Civiles" },
];

const Carreras = () => {
  const router = useRouter();
  const [carrera, setCarrera] = useState("");
  const { actualizarPerfil } = usePerfilAcademico();

  const handleSubmit = (event) => {
    event.preventDefault();
    if (carrera) {
      actualizarPerfil({ carrera, semestreIngreso: 1, semestreActual: 1 });
      router.push(`/malla?carrera=${carrera}`);
    }
  };

  return (
    <main className="career-page app-page">
      <section className="career-card panel-card">
        <Link href="/"><a className="brand-lockup career-brand"><span className="brand-mark"><Icon name="calendar" size={20} /></span><span><strong>Horario UDP</strong><small>Planificador académico</small></span></a></Link>
        <p className="eyebrow" style={{ marginTop: 28 }}>UNIVERSIDAD DIEGO PORTALES</p>
        <h1>Elige tu carrera</h1>
        <p>Al continuar se cargarán su malla curricular y la oferta disponible para armar tu horario.</p>
        <form className="career-form" onSubmit={handleSubmit}>
          <label htmlFor="carrera">Carrera</label>
          <select className="career-select" id="carrera" value={carrera} onChange={(event) => setCarrera(event.target.value)} required>
            <option value="" disabled>Selecciona una carrera</option>
            {carreras.map((opcion) => <option value={opcion.id} key={opcion.id}>{opcion.nombre}</option>)}
          </select>
          <div className="career-form-actions">
            <button className="button button-primary" type="submit">Continuar <span aria-hidden="true">→</span></button>
            <Link href="/"><a className="button button-subtle">Volver al inicio</a></Link>
          </div>
        </form>
      </section>
    </main>
  );
};

export default Carreras;
