import { randomUUID } from "expo-crypto";

export const vacinas = [
  "BCG", "Hepatite B", "Pentavalente", "VIP (pólio)", "Rotavírus",
  "Pneumocócica 10", "Meningocócica C", "Febre amarela", "Tríplice viral",
  "DTP", "Hepatite A", "Varicela", "Influenza", "COVID-19", "Outra"
] as const;
export const situacoesLeitura = ["Não conferido", "Legível", "Parcial", "Ilegível"] as const;
export type Etapa = "inicio" | "nascimento" | "avaliacao" | "fotos" | "revisao" | "resultado";
export type RegistroVacinal = {
  vacina: string;
  dose: string;
  dataAplicacao: string;
  leitura: typeof situacoesLeitura[number];
  observacao: string;
};
export type FotoCartao = { uri: string; nome: string };
export type AplicacaoParaConferencia = RegistroVacinal;
export type EstadoAtendimento = {
  etapa: Etapa;
  codigo: string;
  nascimento: string;
  avaliacao: string;
  fotos: FotoCartao[];
  registros: RegistroVacinal[];
  mensagens: { autor: "assistente" | "pessoa"; texto: string }[];
};

export function criarAtendimento(): EstadoAtendimento {
  const codigo = `CASO-${randomUUID().replaceAll("-", "").toUpperCase()}`;
  return { etapa: "inicio", codigo, nascimento: "", avaliacao: "", fotos: [], registros: [], mensagens: [] };
}

export function dataLocalHoje(): string {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

export function exibirData(data: string): string {
  return data ? data.split("-").reverse().join("/") : "Não identificada";
}

export function interpretarData(valor: string): string {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
  if (!partes) throw new Error("Informe uma data no formato DD/MM/AAAA.");
  const [, dia, mes, ano] = partes;
  const data = new Date(`${ano}-${mes}-${dia}T12:00:00`);
  if (Number(ano) < 1900 || Number.isNaN(data.getTime()) || data.getDate() !== Number(dia) || data.getMonth() + 1 !== Number(mes) || data.getFullYear() !== Number(ano)) {
    throw new Error("Informe uma data válida.");
  }
  return `${ano}-${mes}-${dia}`;
}

export function resumirRegistros(registros: RegistroVacinal[]) {
  return {
    total: registros.length,
    comData: registros.filter((registro) => registro.dataAplicacao).length,
    paraRevisar: registros.filter((registro) => registro.leitura !== "Legível").length
  };
}

export function obterPergunta(estado: EstadoAtendimento): string {
  const perguntas: Record<Etapa, string> = {
    inicio: `Olá! Vou ajudar você a conferir as aplicações nas fotos do cartão de vacinação. O código deste atendimento foi gerado automaticamente: ${estado.codigo}.`,
    nascimento: "Qual é a data de nascimento da criança? Digite no formato DD/MM/AAAA.",
    avaliacao: "Qual é a data da avaliação? Digite no formato DD/MM/AAAA.",
    fotos: "Tire fotos ou selecione imagens das páginas do cartão de vacinação que mostram as vacinas, doses e datas de aplicação. Você pode tirar várias fotos em sequência ou selecionar várias na galeria. É necessário anexar pelo menos uma foto para continuar. Use imagens nítidas e oculte nome, CPF e outros dados pessoais.",
    revisao: estado.registros.length ? "A leitura automática preencheu a tabela. Confira todas as aplicações nas fotos, corrija os campos e acrescente linhas se precisar antes de concluir." : "A leitura não identificou aplicações nas fotos. Volte às fotos para melhorar o enquadramento e a nitidez ou acrescente os registros que conseguir confirmar na tabela.",
    resultado: "Conferência dos campos concluída. Este resumo organiza o que foi transcrito e destaca leituras que precisam de revisão."
  };
  return perguntas[estado.etapa];
}

export function obterGrupoEtapa(etapa: Etapa): number {
  if (["inicio", "nascimento", "avaliacao"].includes(etapa)) return 0;
  if (etapa === "fotos") return 1;
  if (etapa === "resultado") return 3;
  return 2;
}

export function responderEtapa(estado: EstadoAtendimento, resposta: string, hoje = dataLocalHoje()): EstadoAtendimento {
  const valor = resposta.trim();
  const proximo = { ...estado };
  let respostaExibida = valor;

  switch (estado.etapa) {
    case "inicio": proximo.etapa = "nascimento"; respostaExibida = "Vamos começar"; break;
    case "nascimento":
      proximo.nascimento = interpretarData(valor);
      if (proximo.nascimento > hoje) throw new Error("A data de nascimento não pode estar no futuro.");
      proximo.etapa = "avaliacao";
      break;
    case "avaliacao":
      proximo.avaliacao = interpretarData(valor);
      if (proximo.avaliacao < estado.nascimento || proximo.avaliacao > hoje) throw new Error("A avaliação deve estar entre a data de nascimento e hoje.");
      proximo.etapa = "fotos";
      break;
    case "fotos":
      if (!estado.fotos.length) throw new Error("Adicione pelo menos uma foto do cartão de vacinação para continuar.");
      throw new Error("Processe as fotos do cartão antes de abrir a tabela de revisão.");
    case "revisao":
      if (valor !== "concluir") throw new Error("Revise as aplicações na tabela antes de concluir.");
      if (!estado.registros.length) throw new Error("Ainda não há aplicações para conferir. Revise as fotos ou adicione registros confirmados na tabela.");
      proximo.etapa = "resultado";
      respostaExibida = "Conferir campos";
      break;
    case "resultado": return estado;
  }
  proximo.mensagens = [...estado.mensagens, { autor: "assistente", texto: obterPergunta(estado) }, { autor: "pessoa", texto: respostaExibida }];
  return proximo;
}

export function receberLeitura(estado: EstadoAtendimento, resultado: unknown): EstadoAtendimento {
  if (estado.etapa !== "fotos" || !estado.fotos.length) throw new Error("Adicione fotos do cartão antes de solicitar a leitura.");
  const registros = (resultado as { registros?: unknown } | null)?.registros;
  if (!Array.isArray(registros) || registros.length > 300) throw new Error("O servidor retornou uma leitura inválida. Tente novamente.");
  const validados: RegistroVacinal[] = registros.map((registro) => {
    if (!registro || ["vacina", "dose", "dataAplicacao", "leitura", "observacao"].some((campo) => typeof registro[campo] !== "string") || !(situacoesLeitura as readonly string[]).includes(registro.leitura) || !registro.vacina.trim()) throw new Error("Uma aplicação retornada pelo servidor é inválida. Tente novamente.");
    if (registro.dataAplicacao) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(registro.dataAplicacao) || interpretarData(exibirData(registro.dataAplicacao)) !== registro.dataAplicacao) throw new Error("Uma data retornada pelo servidor é inválida. Tente novamente.");
    }
    return { vacina: registro.vacina, dose: registro.dose, dataAplicacao: registro.dataAplicacao, leitura: registro.leitura, observacao: registro.observacao };
  });
  return {
    ...estado, etapa: "revisao", registros: validados,
    mensagens: [...estado.mensagens, { autor: "assistente", texto: obterPergunta(estado) }, { autor: "pessoa", texto: `${estado.fotos.length} foto(s) enviada(s) para leitura do cartão.` }]
  };
}

export function gerarCsv(estado: EstadoAtendimento): string {
  const linhas = [
    ["caso", "nascimento", "data_avaliacao", "vacina", "dose", "data_aplicacao", "leitura", "observacao"],
    ...estado.registros.map((registro) => [estado.codigo, estado.nascimento, estado.avaliacao, registro.vacina, registro.dose, registro.dataAplicacao, registro.leitura, registro.observacao])
  ];
  return "\uFEFF" + linhas.map((linha) => linha.map((campo) => {
    // Planilhas podem executar valores iniciados por operadores como fórmulas.
    const texto = /^[\s]*[=+@-]/.test(campo) ? `'${campo}` : campo;
    return `"${texto.replaceAll('"', '""')}"`;
  }).join(";")).join("\r\n");
}

export function corrigirAplicacoes(estado: EstadoAtendimento, aplicacoes: AplicacaoParaConferencia[]): EstadoAtendimento {
  if (estado.etapa !== "revisao" && estado.etapa !== "resultado") throw new Error("Conclua o registro atual antes de corrigir a tabela.");
  if (!aplicacoes.length || aplicacoes.length < estado.registros.length) throw new Error("A tabela deve manter as aplicações registradas.");
  const registros = aplicacoes.map((aplicacao, indice) => {
    const prefixo = `Registro ${indice + 1}: `;
    if (!(vacinas as readonly string[]).includes(aplicacao.vacina) && (!aplicacao.vacina.trim() || aplicacao.vacina !== estado.registros[indice]?.vacina)) throw new Error(prefixo + "escolha uma vacina da lista ou mantenha o nome identificado na foto.");
    if (!(situacoesLeitura as readonly string[]).includes(aplicacao.leitura)) throw new Error(prefixo + "escolha uma situação de leitura.");
    let dataAplicacao = "";
    if (aplicacao.dataAplicacao.trim()) {
      try { dataAplicacao = interpretarData(aplicacao.dataAplicacao.trim()); }
      catch { throw new Error(prefixo + "informe uma data válida no formato DD/MM/AAAA ou deixe em branco se não foi identificada."); }
      if (dataAplicacao < estado.nascimento || dataAplicacao > estado.avaliacao) throw new Error(prefixo + "a aplicação deve estar entre o nascimento e a avaliação.");
    }
    return { ...aplicacao, dose: aplicacao.dose.trim(), observacao: aplicacao.observacao.trim(), dataAplicacao };
  });
  return {
    ...estado,
    etapa: "revisao",
    registros,
    mensagens: [...estado.mensagens, { autor: "assistente", texto: "As correções da tabela foram salvas. Confira as aplicações antes de concluir." }]
  };
}
