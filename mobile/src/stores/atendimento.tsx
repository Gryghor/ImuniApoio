import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { criarAtendimento, type CampoIdentificacao, type EstadoAtendimento } from "@/features/atendimentos/fluxo";

export type RascunhoAtendimento = {
  id: number;
  estado: EstadoAtendimento;
  resposta: string;
  correcao: { campo: CampoIdentificacao; valor: string } | null;
};

type ContextoAtendimento = {
  rascunho: RascunhoAtendimento | null;
  garantirAtendimento: () => void;
  iniciarNovoAtendimento: () => void;
  cancelarAtendimento: (codigo: string) => void;
  atualizarRascunho: (id: number, atualizar: (rascunho: RascunhoAtendimento) => RascunhoAtendimento) => void;
};

const AtendimentoContexto = createContext<ContextoAtendimento | null>(null);

function criarRascunho(id: number): RascunhoAtendimento {
  return { id, estado: criarAtendimento(), resposta: "", correcao: null };
}

export function ProvedorAtendimento({ children }: { children: ReactNode }) {
  const [rascunho, definirRascunho] = useState<RascunhoAtendimento | null>(null);
  const proximoId = useRef(1);
  const garantirAtendimento = useCallback(() => {
    const id = proximoId.current++;
    definirRascunho((atual) => atual ?? criarRascunho(id));
  }, []);

  function iniciarNovoAtendimento() {
    definirRascunho(criarRascunho(proximoId.current++));
  }

  function cancelarAtendimento(codigo: string) {
    definirRascunho((atual) => atual?.estado.codigo === codigo ? null : atual);
  }

  function atualizarRascunho(id: number, atualizar: (rascunho: RascunhoAtendimento) => RascunhoAtendimento) {
    definirRascunho((atual) => atual?.id === id ? atualizar(atual) : atual);
  }

  return <AtendimentoContexto.Provider value={{ rascunho, garantirAtendimento, iniciarNovoAtendimento, cancelarAtendimento, atualizarRascunho }}>
    {children}
  </AtendimentoContexto.Provider>;
}

export function useAtendimento() {
  const contexto = useContext(AtendimentoContexto);
  if (!contexto) throw new Error("O atendimento precisa do ProvedorAtendimento.");
  return contexto;
}
