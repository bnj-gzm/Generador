import { useState, useEffect } from "react";

import informatica from "../assets/informatica.json";
import obrasCiviles from "../assets/obras_civiles.json";
import cfg from "../assets/cfg.json";

const useRamos = (carrera = "informatica") => {
  const ramosCarrera = carrera === "obras_civiles" ? obrasCiviles : informatica;
  const ramosTotales = { ...ramosCarrera, ...cfg };
  const [ramos, setRamos] = useState({});

  useEffect(() => {
    const opcionesRamos = Object.keys(ramosTotales).map((codigo) => [
      codigo,
      ramosTotales[codigo][0].nombre,
    ]);
    const ramosSegunTematica = {
      "Formación general": [],
      "Ciencias básicas": [],
      Ingeniería: [],
      Informática: [],
      Inglés: [],
      "Obras Civiles": [],
      Otros: [],
    };

    opcionesRamos.forEach((ramo) => {
      const codigo = ramo[0];
      if (cfg[codigo]) {
        ramosSegunTematica["Formación general"].push(ramo);
      } else if (carrera === "obras_civiles") {
        ramosSegunTematica["Obras Civiles"].push(ramo);
      } else if (codigo.startsWith("CB")) {
        ramosSegunTematica["Ciencias básicas"].push(ramo);
      } else if (codigo.startsWith("CIT")) {
        ramosSegunTematica.Informática.push(ramo);
      } else if (codigo.startsWith("CII")) {
        ramosSegunTematica.Ingeniería.push(ramo);
      } else if (codigo.startsWith("CIG")) {
        ramosSegunTematica.Inglés.push(ramo);
      } else {
        ramosSegunTematica.Otros.push(ramo);
      }
    });

    setRamos(ramosSegunTematica);
  }, [carrera]);

  return [ramos, setRamos, ramosTotales];
};

export default useRamos;
