import { useEffect } from "react";
import { useRouter } from "next/router";
import MallaCurricular from "../components/MallaCurricular";
import { usePerfilAcademico } from "../context/PerfilAcademicoContext";

const Malla = () => {
  const router = useRouter();
  const { perfil, actualizarPerfil, cargado } = usePerfilAcademico();
  const carreraSolicitada = typeof router.query.carrera === "string" ? router.query.carrera : null;
  useEffect(() => {
    if (cargado && carreraSolicitada && carreraSolicitada !== perfil.carrera) actualizarPerfil({ carrera: carreraSolicitada, semestreIngreso: 1, semestreActual: 1 });
  }, [cargado, carreraSolicitada, perfil.carrera]);
  if (!cargado || !router.isReady || (carreraSolicitada && carreraSolicitada !== perfil.carrera)) return <main className="app-page loading-page"><span className="loading-spinner" /> Cargando tu malla…</main>;
  return <MallaCurricular />;
};

export default Malla;
