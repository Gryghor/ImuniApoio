import Constants from "expo-constants";
import { Platform } from "react-native";
import { mensagemFalhaConexao, resolverEnderecoApi } from "./enderecoApi";

const situacoesTriagem = ["registrada", "pendente", "aguardar", "foraDaJanela", "revisar"] as const;
export type SituacaoVacinal = { id: string; vacina: string; secao: number; situacao: typeof situacoesTriagem[number]; detalhe: string; data?: string };
export type RespostaTriagem = { resultado: SituacaoVacinal[] | null; fonte: string; cobertura: string; ano: number };
type PedidoTriagem = {
  nascimento: string;
  avaliacao: string;
  cadernetaCompleta: boolean;
  registros: { vacina: string; dose: string; dataAplicacao: string; origem?: "manual"; leitura?: string }[];
};

function obterEnderecoApi() {
  return resolverEnderecoApi({
    enderecoConfigurado: process.env.EXPO_PUBLIC_API_URL,
    hostExpo: Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.hostUri,
    desenvolvimento: __DEV__,
    plataforma: Platform.OS
  });
}

export async function listarUsuarios() {
  const enderecoApi = obterEnderecoApi();
  let resposta;
  try { resposta = await fetch(`${enderecoApi}/api/usuarios`); }
  catch (erro) { throw mensagemFalhaConexao(erro, enderecoApi); }

  if (!resposta.ok) {
    throw new Error("Não foi possível buscar os usuários.");
  }

  return resposta.json();
}

async function enviarAtendimento(caminho: string, corpo: unknown, sinal: AbortSignal, prazo: number, falha: string, tempoExcedido: string): Promise<unknown> {
  const enderecoApi = obterEnderecoApi();
  const cancelamento = new AbortController();
  const cancelar = () => cancelamento.abort();
  sinal.addEventListener("abort", cancelar, { once: true });
  if (sinal.aborted) cancelar();
  const limite = setTimeout(cancelar, prazo);
  try {
    const resposta = await fetch(`${enderecoApi}/api/atendimentos/${caminho}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo), signal: cancelamento.signal
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(typeof resultado?.detail === "string" ? resultado.detail : falha);
    return resultado;
  } catch (erro) {
    if (cancelamento.signal.aborted) throw new Error(tempoExcedido);
    throw mensagemFalhaConexao(erro, enderecoApi);
  } finally {
    clearTimeout(limite);
    sinal.removeEventListener("abort", cancelar);
  }
}

export function lerCartao(fotos: { dados: string }[], sinal: AbortSignal): Promise<unknown> {
  return enviarAtendimento("leitura-cartao", { fotos }, sinal, 150000,
    "Não foi possível ler as fotos do cartão.", "A leitura foi cancelada ou demorou mais que o esperado. Tente novamente.");
}

function ehSituacaoVacinal(valor: unknown): valor is SituacaoVacinal {
  if (!valor || typeof valor !== "object") return false;
  const item = valor as Partial<SituacaoVacinal>;
  return typeof item.id === "string" && typeof item.vacina === "string" && Number.isInteger(item.secao) &&
    situacoesTriagem.some((situacao) => situacao === item.situacao) && typeof item.detalhe === "string" &&
    (item.data === undefined || (typeof item.data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.data)));
}

export async function solicitarTriagemVacinal(pedido: PedidoTriagem, sinal: AbortSignal): Promise<RespostaTriagem> {
  const resposta = await enviarAtendimento("triagem-vacinal", pedido, sinal, 15000,
    "Não foi possível calcular a triagem vacinal.", "A triagem demorou mais que o esperado. Tente novamente.");
  const { resultado, fonte, cobertura, ano } = (resposta ?? {}) as Partial<RespostaTriagem>;
  if (typeof fonte !== "string" || !fonte.startsWith("https://www.gov.br/") || typeof cobertura !== "string" || typeof ano !== "number" || !Number.isInteger(ano) ||
    (resultado !== null && (!Array.isArray(resultado) || !resultado.every(ehSituacaoVacinal)))) {
    throw new Error("A API retornou uma triagem inválida. Tente novamente.");
  }
  return { resultado, fonte, cobertura, ano };
}
