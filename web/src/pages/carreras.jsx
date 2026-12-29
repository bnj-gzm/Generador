import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Icon from "../components/Icon";

const carreras = [
  { id: "informatica", nombre: "Ingeniería Civil en Informática y Telecomunicaciones" },
  { id: "obras_civiles", nombre: "Ingeniería Civil en Obras Civiles" },
];

const Carreras = () => {
  const router = useRouter();
  const [carrera, setCarrera] = useState("");
  const modo = router.query.modo === "simulador" ? "simulador" : "selector";

  const handleSubmit = (event) => {
    event.preventDefault();
    if (carrera) router.push(`/${modo}?carrera=${carrera}`);
  };

  return (
    <main className="career-page app-page">
      <section className="career-card panel-card">
        <Link href="/"><a className="brand-lockup career-brand"><span className="brand-mark"><Icon name="calendar" size={20} /></span><span><strong>Horario UDP</strong><small>Planificador académico</small></span></a></Link>
        <p className="eyebrow" style={{ marginTop: 28 }}>UNIVERSIDAD DIEGO PORTALES</p>
        <h1>¿Qué carrera vas a planificar?</h1>
        <p>Elige una oferta para abrir sus asignaturas y ramos de Formación General.</p>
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
