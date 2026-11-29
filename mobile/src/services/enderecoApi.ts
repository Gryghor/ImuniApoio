type ConfiguracaoEndereco = {
  enderecoConfigurado?: string;
  hostExpo?: string | null;
  desenvolvimento: boolean;
  plataforma: string;
};

function ehLocal(host: string) {
  return host === "localhost" || host === "::1" || host === "[::1]" || /^127\./.test(host) || host === "0.0.0.0";
}

export function resolverEnderecoApi({ enderecoConfigurado, hostExpo, desenvolvimento, plataforma }: ConfiguracaoEndereco): string {
  const endereco = enderecoConfigurado?.trim();
  const url = new URL(endereco || "http://localhost:8001");
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Configure EXPO_PUBLIC_API_URL com um endereço HTTP ou HTTPS válido.");
  if (plataforma !== "web" && ehLocal(url.hostname)) {
    if (desenvolvimento && hostExpo) {
      const computador = new URL(hostExpo.includes("://") ? hostExpo : `http://${hostExpo}`).hostname;
      if (!ehLocal(computador)) url.hostname = computador;
    }
    if (ehLocal(url.hostname)) throw new Error("Não foi possível localizar o servidor no celular. Configure EXPO_PUBLIC_API_URL com o IP do computador na mesma rede.");
  }
  if (!endereco && !desenvolvimento && plataforma !== "web") throw new Error("O endereço da API não foi configurado neste aplicativo.");
  return url.toString().replace(/\/+$/, "");
}

export function mensagemFalhaConexao(erro: unknown, endereco: string): Error {
  const mensagem = erro instanceof Error ? erro.message : "";
  if (/fetch failed|failed to fetch|network request failed|networkerror|connectexception|econnrefused|unable to resolve host|failed to connect/i.test(mensagem) || erro instanceof TypeError) {
    return new Error(`Não foi possível conectar à API em ${endereco}. Verifique se o servidor está ligado e se o celular e o computador estão na mesma rede.`);
  }
  return erro instanceof Error ? erro : new Error("Não foi possível comunicar com o servidor.");
}
