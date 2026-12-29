import Link from "next/link";
import Icon from "../components/Icon";

const Home = () => (
  <main className="landing-page app-page">
    <header className="landing-header">
      <Link href="/">
        <a className="brand-lockup"><span className="brand-mark"><Icon name="calendar" size={20} /></span><span><strong>Horario UDP</strong><small>Planificador académico</small></span></a>
      </Link>
      <span className="landing-header-note">Universidad Diego Portales · Segundo semestre 2026</span>
    </header>
    <section className="landing-content">
      <p className="eyebrow">PLANIFICA TU SEMESTRE</p>
      <h1>Tu semana, clara desde el primer ramo.</h1>
      <p>Organiza tus asignaturas en un calendario semanal. Prueba secciones, revisa topes al instante y guarda tu avance en este navegador.</p>
      <div className="landing-actions">
        <Link href="/carreras"><a className="button button-primary">Abrir planificador <span aria-hidden="true">→</span></a></Link>
        <Link href="/carreras?modo=simulador"><a className="button button-subtle">Probar el simulador</a></Link>
      </div>
      <div className="landing-note"><Icon name="check" size={17} /> Secciones y actividades basadas en la oferta académica cargada.</div>
    </section>
    <footer className="landing-footer"><span>Generador de horarios UDP</span><span>Informática · Obras Civiles · Formación General</span></footer>
  </main>
);

export default Home;
