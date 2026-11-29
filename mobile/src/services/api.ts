import Constants from "expo-constants";
import { Platform } from "react-native";
import { mensagemFalhaConexao, resolverEnderecoApi } from "./enderecoApi";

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

export async function lerCartao(fotos: { dados: string }[], sinal: AbortSignal): Promise<unknown> {
  const enderecoApi = obterEnderecoApi();
  const cancelamento = new AbortController();
  const cancelar = () => cancelamento.abort();
  sinal.addEventListener("abort", cancelar, { once: true });
  if (sinal.aborted) cancelar();
  const limite = setTimeout(cancelar, 150000);
  try {
    const resposta = await fetch(`${enderecoApi}/api/atendimentos/leitura-cartao`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fotos }), signal: cancelamento.signal
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(typeof resultado.detail === "string" ? resultado.detail : "Não foi possível ler as fotos do cartão.");
    return resultado;
  } catch (erro) {
    if (cancelamento.signal.aborted) throw new Error("A leitura foi cancelada ou demorou mais que o esperado. Tente novamente.");
    throw mensagemFalhaConexao(erro, enderecoApi);
  } finally {
    clearTimeout(limite);
    sinal.removeEventListener("abort", cancelar);
  }
}
