import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";
import { File, Paths } from "expo-file-system";
import { temas, type ModoTema, type Tema } from "@/constants/tema";

const chaveTema = "imuniapoio-tema";

type ContextoTema = {
  modo: ModoTema;
  tema: Tema;
  carregado: boolean;
  definirModo: (modo: ModoTema) => void;
};

const TemaContexto = createContext<ContextoTema | null>(null);

function lerPreferencia(): ModoTema | null {
  let valor: string | null = null;
  if (Platform.OS === "web") valor = window.localStorage.getItem(chaveTema);
  else {
    const arquivo = new File(Paths.document, `${chaveTema}.txt`);
    if (arquivo.exists) valor = arquivo.textSync();
  }
  return valor === "claro" || valor === "escuro" ? valor : null;
}

export function ProvedorTema({ children }: { children: ReactNode }) {
  const esquemaSistema = useColorScheme();
  const [preferencia, definirPreferencia] = useState<ModoTema | null>(null);
  const [carregado, definirCarregado] = useState(false);
  const modo = preferencia ?? (esquemaSistema === "dark" ? "escuro" : "claro");
  const tema = temas[modo];

  useEffect(() => {
    try { definirPreferencia(lerPreferencia()); }
    catch { /* O tema do sistema continua disponível. */ }
    finally { definirCarregado(true); }
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") {
      document.documentElement.style.colorScheme = modo === "escuro" ? "dark" : "light";
      document.documentElement.style.backgroundColor = tema.cores.identidade.superficie;
    } else if (preferencia) {
      Appearance.setColorScheme(preferencia === "escuro" ? "dark" : "light");
    }
  }, [modo, preferencia, tema]);

  function definirModo(novoModo: ModoTema) {
    definirPreferencia(novoModo);
    try {
      if (Platform.OS === "web") window.localStorage.setItem(chaveTema, novoModo);
      else {
        const arquivo = new File(Paths.document, `${chaveTema}.txt`);
        if (!arquivo.exists) arquivo.create();
        arquivo.writeSync(novoModo);
      }
    } catch { /* A seleção permanece ativa durante a sessão. */ }
  }

  return <TemaContexto.Provider value={{ modo, tema, carregado, definirModo }}>{children}</TemaContexto.Provider>;
}

export function useTema() {
  const contexto = useContext(TemaContexto);
  if (!contexto) throw new Error("O tema precisa do ProvedorTema.");
  return contexto;
}

export function useEstilosTema<Estilos>(criarEstilos: (tema: Tema) => Estilos) {
  const { tema } = useTema();
  const estilos = useMemo(() => criarEstilos(tema), [criarEstilos, tema]);
  return { tema, estilos };
}
