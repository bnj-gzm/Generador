import Head from "next/head";
import "../assets/styles/App.css";
import "../assets/styles/index.css";
import { PerfilAcademicoProvider } from "../context/PerfilAcademicoContext";

const MyApp = ({ Component, pageProps }) => (
  <>
    <Head>
      <title>Horario UDP · Planificador académico</title>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="theme-color" content="#f7f4ee" />
      <meta
        name="description"
        content="Planifica tu horario UDP con secciones, ayudantías y laboratorios en un calendario semanal interactivo."
      />
    </Head>
    <PerfilAcademicoProvider><Component {...pageProps} /></PerfilAcademicoProvider>
  </>
);

export default MyApp;
