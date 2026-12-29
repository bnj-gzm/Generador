import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { calcularAvanceAcademico } from "../utils/estadoAcademico";

const CLAVE = "udp-perfil-academico-v1";
const PerfilAcademicoContext = createContext(null);
const inicial = { carrera: "informatica", semestreIngreso: 1, semestreActual: 1, aprobadas: {}, mallaRevisada: {} };

const normalizar = (perfil) => ({
  carrera: perfil?.carrera || inicial.carrera,
  semestreIngreso: Number(perfil?.semestreIngreso) || 1,
  semestreActual: Number(perfil?.semestreActual) || 1,
  aprobadas: perfil?.aprobadas && typeof perfil.aprobadas === "object" ? perfil.aprobadas : {},
  mallaRevisada: perfil?.mallaRevisada && typeof perfil.mallaRevisada === "object" ? perfil.mallaRevisada : {},
});

export const PerfilAcademicoProvider = ({ children }) => {
  const [perfil, setPerfil] = useState(inicial);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    try {
      setPerfil(normalizar(JSON.parse(window.localStorage.getItem(CLAVE))));
    } catch {
      setPerfil(inicial);
    }
    setCargado(true);
  }, []);

  useEffect(() => {
    if (cargado) window.localStorage.setItem(CLAVE, JSON.stringify(perfil));
  }, [perfil, cargado]);

  const avanceAcademico = useMemo(() => calcularAvanceAcademico(perfil), [perfil]);
  const value = useMemo(() => ({
    perfil,
    cargado,
    avanceAcademico,
    actualizarPerfil: (cambios) => setPerfil((actual) => normalizar({ ...actual, ...cambios })),
  }), [perfil, cargado, avanceAcademico]);

  return <PerfilAcademicoContext.Provider value={value}>{children}</PerfilAcademicoContext.Provider>;
};

export const usePerfilAcademico = () => {
  const contexto = useContext(PerfilAcademicoContext);
  if (!contexto) throw new Error("usePerfilAcademico requiere PerfilAcademicoProvider");
  return contexto;
};
