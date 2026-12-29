import detectarTopes from "../utils/detectarTopes";
import { intervaloHorario } from "../utils/detectarTopes";

const dias = [
  ["LU", "Lunes"],
  ["MA", "Martes"],
  ["MI", "Miércoles"],
  ["JU", "Jueves"],
  ["VI", "Viernes"],
];

const bloques = [
  ["A", "08:30", "09:50"],
  ["B", "10:00", "11:20"],
  ["C", "11:30", "12:50"],
  ["D", "13:00", "14:20"],
  ["E", "14:30", "15:50"],
  ["F", "16:00", "17:20"],
  ["G", "17:30", "18:50"],
];

const inicioDia = 8 * 60 + 30;
const finDia = 18 * 60 + 50;
const altoCalendario = 520;
const escalaMinutos = altoCalendario / (finDia - inicioDia);

const colorPorRamo = (codigo) => {
  let valor = 0;
  for (let indice = 0; indice < codigo.length; indice += 1) {
    valor = (valor * 31 + codigo.charCodeAt(indice)) >>> 0;
  }
  return valor % 8;
};

const construirEventos = (secciones) => {
  const eventos = [];
  secciones.filter(Boolean).forEach((seccion) => {
    (seccion.horarios || []).forEach((horario, indice) => {
      const rango = intervaloHorario(horario);
      if (!rango) return;
      eventos.push({
        key: `${seccion.paquete}-${horario[0]}-${horario[1]}-${horario[2]}-${horario[4] || indice}`,
        codigo: seccion.id_ramo,
        nombre: seccion.nombre,
        seccion: seccion.seccion,
        paquete: seccion.paquete,
        dia: horario[0],
        descripcion: horario[2],
        profesor: horario[3] || seccion.profesor || "",
        horario,
        desde: rango.inicio,
        hasta: rango.termino,
        hora: rango.texto,
        color: colorPorRamo(seccion.id_ramo),
      });
    });
  });
  return eventos;
};

const asignarPistas = (eventos) => {
  const porDia = Object.fromEntries(dias.map(([dia]) => [dia, []]));
  eventos.forEach((evento) => porDia[evento.dia]?.push(evento));
  Object.values(porDia).forEach((lista) => {
    lista.sort((a, b) => a.desde - b.desde || a.hasta - b.hasta);
    const finPistas = [];
    lista.forEach((evento) => {
      let pista = finPistas.findIndex((fin) => fin <= evento.desde);
      if (pista === -1) pista = finPistas.length;
      evento.pista = pista;
      finPistas[pista] = evento.hasta;
    });
    lista.forEach((evento) => { evento.totalPistas = Math.max(finPistas.length, 1); });
  });
  return eventos;
};

const CalendarioSemanal = ({ secciones = [], topes }) => {
  const eventos = asignarPistas(construirEventos(secciones));
  const conflictos = topes || detectarTopes(secciones);
  const horariosConflictivos = new Set(
    conflictos.flatMap((tope) => [tope.horarioA, tope.horarioB])
  );
  const eventosPrincipales = eventos.filter((evento) =>
    dias.some(([dia]) => dia === evento.dia) && evento.desde >= inicioDia && evento.hasta <= finDia
  );
  const eventosExtendidos = eventos.filter((evento) => !eventosPrincipales.includes(evento));

  return (
    <>
      <div className="week-calendar-scroll">
        <div className="week-calendar">
          <div className="week-calendar-head">
            <div className="week-time-head">Bloque</div>
            {dias.map(([dia, nombre]) => <div className="week-day-head" key={dia}>{nombre}</div>)}
          </div>
          <div className="week-calendar-body">
            <div className="week-time-axis" style={{ height: altoCalendario }}>
              {bloques.map(([letra, desde, hasta]) => {
                const inicio = Number(desde.slice(0, 2)) * 60 + Number(desde.slice(3));
                return (
                  <div className="week-block-label" key={letra} style={{ top: (inicio - inicioDia) * escalaMinutos }}>
                    <strong>{letra}</strong><span>{desde}</span><span>{hasta}</span>
                  </div>
                );
              })}
            </div>
            {dias.map(([dia]) => (
              <div className="week-day-track" key={dia} style={{ height: altoCalendario }}>
                {bloques.map(([letra, desde]) => {
                  const inicio = Number(desde.slice(0, 2)) * 60 + Number(desde.slice(3));
                  return <div key={letra} className="week-block-line" style={{ top: (inicio - inicioDia) * escalaMinutos }} />;
                })}
                {eventosPrincipales.filter((evento) => evento.dia === dia).map((evento) => {
                  const tieneTope = horariosConflictivos.has(evento.horario);
                  const alto = Math.max(28, (evento.hasta - evento.desde) * escalaMinutos - 2);
                  return (
                    <article
                      key={evento.key}
                      className={`week-event week-event-${evento.color}${tieneTope ? " week-event-conflict" : ""}`}
                      style={{
                        top: (evento.desde - inicioDia) * escalaMinutos,
                        height: alto,
                        left: `${(evento.pista / evento.totalPistas) * 100}%`,
                        width: `${100 / evento.totalPistas}%`,
                      }}
                      title={`${evento.nombre} · ${evento.descripcion} · ${evento.hora}${evento.profesor ? ` · ${evento.profesor}` : ""} · ${evento.seccion}`}
                    >
                      <strong>{evento.nombre}</strong>
                      <span>{evento.descripcion}</span>
                      <small>{evento.hora} · {evento.seccion}</small>
                      {evento.profesor && <small>{evento.profesor}</small>}
                    </article>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      {eventosExtendidos.length > 0 && (
        <section className="extended-events" aria-label="Actividades fuera de los bloques A a G">
          <h3>Actividades fuera de los bloques A–G</h3>
          <p>Se muestran con el día y horario reales publicados en los datos.</p>
          <div className="extended-event-list">
            {eventosExtendidos.map((evento) => (
              <article className={`extended-event week-event-${evento.color}`} key={evento.key}>
                <strong>{evento.nombre}</strong>
                <span>{evento.dia} · {evento.hora}</span>
                <span>{evento.descripcion} · {evento.seccion}</span>
                {evento.profesor && <small>{evento.profesor}</small>}
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
};

export default CalendarioSemanal;
