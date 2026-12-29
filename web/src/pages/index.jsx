import Link from "next/link";
import Icon from "../components/Icon";

const dias = ["LU", "MA", "MI", "JU", "VI"];
const filas = [
  { bloque: "A", celdas: ["coral", "", "navy", "", "green"] },
  { bloque: "B", celdas: ["", "green", "", "coral", ""] },
  { bloque: "C", celdas: ["navy", "", "coral", "", "green"] },
  { bloque: "D", celdas: ["", "coral", "", "green", ""] },
];

const Home = () => (
  <main className="landing-page app-page">
    <header className="landing-header">
      <Link href="/">
        <a className="brand-lockup">
          <span className="brand-mark"><Icon name="calendar" size={20} /></span>
          <span><strong>Horario UDP</strong><small>Planificador académico</small></span>
        </a>
      </Link>
      <span className="landing-header-note">Universidad Diego Portales · Segundo semestre 2026</span>
    </header>

    <section className="landing-content">
      <div className="landing-copy">
        <p className="eyebrow">PLANIFICA TU SEMESTRE</p>
        <h1>Que tu semana <em>encaje.</em></h1>
        <p>Explora secciones, ordena tus ramos y mira cómo toma forma tu semana. Los topes se revisan al momento de elegir.</p>
        <div className="landing-actions">
          <Link href="/carreras"><a className="button button-primary">Comenzar planificación <span aria-hidden="true">→</span></a></Link>
        </div>
        <div className="landing-note"><Icon name="check" size={17} /> Oferta académica cargada para cada carrera.</div>
      </div>

      <div className="landing-preview-wrap">
        <div className="landing-preview" aria-label="Vista ilustrativa del calendario semanal">
          <div className="preview-top">
            <div className="preview-title"><span className="preview-title-mark"><Icon name="calendar" size={16} /></span> Semana</div>
            <span className="preview-state">Sin topes</span>
          </div>
          <p className="preview-subtitle">Vista semanal · bloques de clases</p>
          <div className="preview-grid" aria-hidden="true">
            <span className="preview-grid-head">BLOQ.</span>
            {dias.map((dia) => <span className="preview-grid-head" key={dia}>{dia}</span>)}
            {filas.map((fila) => (
              <div className="preview-row" key={fila.bloque}>
                <span className="preview-row-label">{fila.bloque}</span>
                {fila.celdas.map((tono, indice) => <span className={`preview-cell ${tono}`} key={`${fila.bloque}-${indice}`} />)}
              </div>
            ))}
          </div>
          <div className="preview-caption"><span>Ramos y actividades en una misma vista</span><strong>Horario listo para ti</strong></div>
        </div>
      </div>
    </section>

    <footer className="landing-footer"><span>Generador de horarios UDP</span><span>Informática · Obras Civiles · Formación General</span></footer>
  </main>
);

export default Home;
