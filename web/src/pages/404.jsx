import Link from "next/link";
import Icon from "../components/Icon";

const NotFound = () => (
  <main className="app-page empty-results-page">
    <section className="panel-card empty-results-card">
      <span className="empty-hint-icon"><Icon name="calendar" size={22} /></span>
      <p className="eyebrow">HORARIO UDP</p>
      <h1>No encontramos esa página</h1>
      <p>Vuelve al inicio para elegir una carrera y abrir tu planificador.</p>
      <Link href="/"><a className="button button-primary">Volver al inicio</a></Link>
    </section>
  </main>
);

export default NotFound;
