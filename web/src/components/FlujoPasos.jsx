const pasos = [
  { numero: 1, nombre: "Malla curricular", href: "/malla" },
  { numero: 2, nombre: "Generar horario", href: "/selector" },
];

const FlujoPasos = ({ activo, completados = [] }) => <nav className="flow-steps" aria-label="Pasos de planificación"><ol>{pasos.map((paso) => {
  const estado = paso.numero === activo ? "active" : completados.includes(paso.numero) ? "complete" : "pending";
  return <li key={paso.numero} className={`flow-step is-${estado}`} aria-current={estado === "active" ? "step" : undefined}><span className="flow-step-number">{estado === "complete" ? "✓" : paso.numero}</span><span><small>PASO {paso.numero}</small><strong>{paso.nombre}</strong></span></li>;
})}</ol></nav>;

export default FlujoPasos;
