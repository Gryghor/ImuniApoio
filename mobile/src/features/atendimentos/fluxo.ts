import { randomUUID } from "expo-crypto";

export const vacinas = [
  "BCG", "Hepatite B", "Pentavalente", "VIP (pólio)", "Rotavírus",
  "Pneumocócica 10", "Meningocócica C", "Febre amarela", "Tríplice viral",
  "DTP", "Hepatite A", "Varicela", "Influenza", "COVID-19", "Outra"
] as const;
export const situacoesLeitura = ["Não conferido", "Legível", "Parcial", "Ilegível"] as const;
export type Etapa = "inicio" | "nascimento" | "avaliacao" | "fotos" | "revisao" | "resultado";
export type CampoIdentificacao = "nascimento" | "avaliacao";
type CamposAplicacao = {
  vacina: string;
  dose: string;
  dataAplicacao: string;
  observacao: string;
};
type SituacaoLeitura = typeof situacoesLeitura[number];
export type RegistroVacinal = CamposAplicacao & ({ origem: "manual"; leitura?: never } | { origem?: never; leitura: SituacaoLeitura });
export type FotoCartao = { uri: string; nome: string };
export type AplicacaoParaConferencia = CamposAplicacao & (
  { origem: "manual" } | { origem: "leitura"; leitura: SituacaoLeitura; indiceOriginal: number }
);
type MensagemAssistente = { autor: "assistente"; texto: string; itens?: string[]; aviso?: "envioFotos" | "correcao" };
type ConteudoMensagem = MensagemAssistente | { autor: "pessoa"; texto: string };
export type MensagemConversa = ConteudoMensagem & { enviadoEm: number };
export type EstadoAtendimento = {
  etapa: Etapa;
  codigo: string | null;
  nascimento: string;
  avaliacao: string;
  fotos: FotoCartao[];
  registros: RegistroVacinal[];
  mensagens: MensagemConversa[];
};

export function criarAtendimento(): EstadoAtendimento {
  const estado: EstadoAtendimento = { etapa: "inicio", codigo: null, nascimento: "", avaliacao: "", fotos: [], registros: [], mensagens: [] };
  return { ...estado, mensagens: registrarMensagens(obterMensagensDaEtapa(estado)) };
}

function registrarMensagens(mensagens: ConteudoMensagem[], enviadoEm = Date.now()): MensagemConversa[] {
  return mensagens.map((mensagem) => ({ ...mensagem, enviadoEm }));
}

export function exibirHoraMensagem(enviadoEm: number): string {
  const data = new Date(enviadoEm);
  return [data.getHours(), data.getMinutes(), data.getSeconds()].map((valor) => String(valor).padStart(2, "0")).join(":");
}

export function dataLocalHoje(): string {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

export function exibirData(data: string): string {
  return data ? data.split("-").reverse().join("/") : "Não identificada";
}

export function formatarEntradaData(valor: string): string {
  const numeros = valor.replace(/\D/g, "").slice(0, 8);
  return numeros.replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2");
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
    paraRevisar: registros.filter((registro) => registro.origem !== "manual" && registro.leitura !== "Legível").length
  };
}

export function obterMensagensDaEtapa(estado: EstadoAtendimento): MensagemAssistente[] {
  switch (estado.etapa) {
    case "inicio": return [{ autor: "assistente", texto: "Olá! Vou ajudar você a conferir as aplicações nas fotos do **cartão de vacinação**." }];
    case "nascimento": return [{ autor: "assistente", texto: "Qual é a **data de nascimento** da criança? Digite no formato **DD/MM/AAAA**." }];
    case "avaliacao": return [{ autor: "assistente", texto: "Qual é a **data da avaliação**? Digite no formato **DD/MM/AAAA**." }];
    case "fotos": return [
      { autor: "assistente", texto: "Agora, tire fotos das páginas do cartão ou selecione as imagens na galeria." },
      { autor: "assistente", texto: "Antes de enviar, confira:", itens: [
        "Anexe **pelo menos uma foto**. Você pode incluir várias páginas.",
        "Use imagens nítidas em que **vacina, dose e data da aplicação** estejam visíveis.",
        "Oculte **nome, CPF e outros dados pessoais**."
      ] },
      { autor: "assistente", aviso: "envioFotos", texto: "Ao solicitar a leitura, as fotos serão enviadas à **Maritaca AI**. Confira as aplicações antes de concluir." }
    ];
    case "revisao": return estado.registros.length ? [
      { autor: "assistente", texto: "Confira as **aplicações na tabela** usando as fotos do cartão." },
      { autor: "assistente", texto: "Antes de concluir:", itens: ["**Corrija** os campos que precisam de ajuste.", "**Acrescente** aplicações que conseguir confirmar nas fotos."] }
    ] : [
      { autor: "assistente", texto: "Nenhuma aplicação na tabela." },
      { autor: "assistente", texto: "Você pode **voltar às fotos** ou **adicionar aplicações** que conseguir confirmar." }
    ];
    case "resultado": return [
      { autor: "assistente", texto: "**Conferência concluída.**" },
      { autor: "assistente", texto: "O resumo organiza as aplicações e destaca as leituras que precisam de revisão." }
    ];
  }
}

export function obterGrupoEtapa(etapa: Etapa): number {
  if (["inicio", "nascimento", "avaliacao"].includes(etapa)) return 0;
  if (etapa === "fotos") return 1;
  if (etapa === "resultado") return 3;
  return 2;
}

function validarDataIdentificacao(estado: EstadoAtendimento, campo: CampoIdentificacao, valor: string, hoje: string): string {
  const data = interpretarData(valor.trim());
  if (campo === "nascimento") {
    if (data > hoje) throw new Error("A data de nascimento não pode estar no futuro.");
    if (estado.avaliacao && data > estado.avaliacao) throw new Error("O nascimento deve ser anterior ou na mesma data da avaliação.");
  } else if (data < estado.nascimento || data > hoje) {
    throw new Error("A avaliação deve estar entre a data de nascimento e hoje.");
  }
  return data;
}

export function corrigirDataIdentificacao(estado: EstadoAtendimento, campo: CampoIdentificacao, valor: string, hoje = dataLocalHoje()): EstadoAtendimento {
  if (!estado[campo] || (estado.etapa !== "avaliacao" && estado.etapa !== "fotos")) throw new Error("Esta data não está disponível para correção nesta etapa.");
  const data = validarDataIdentificacao(estado, campo, valor, hoje);
  if (data === estado[campo]) return estado;

  const nome = campo === "nascimento" ? "Data de nascimento" : "Data da avaliação";
  return {
    ...estado,
    [campo]: data,
    mensagens: [
      ...estado.mensagens,
      ...registrarMensagens([
        { autor: "pessoa", texto: `A ${nome.toLowerCase()} correta é ${exibirData(data)}.` },
        { autor: "assistente", aviso: "correcao", texto: `**${nome} corrigida.** De ${exibirData(estado[campo])} para **${exibirData(data)}**.` }
      ])
    ]
  };
}

export function voltarParaFotos(estado: EstadoAtendimento): EstadoAtendimento {
  if (estado.etapa !== "revisao" || estado.registros.length > 0) return estado;
  const proximo = { ...estado, etapa: "fotos" as const };
  return {
    ...proximo,
    mensagens: [...estado.mensagens, ...registrarMensagens([
      { autor: "pessoa", texto: "Voltar às fotos" },
      { autor: "assistente", texto: "Você pode revisar as fotos anexadas ou adicionar outras antes de tentar novamente." }
    ])]
  };
}

export function responderEtapa(estado: EstadoAtendimento, resposta: string, hoje = dataLocalHoje()): EstadoAtendimento {
  const valor = resposta.trim();
  const proximo = { ...estado };
  let respostaExibida = valor;

  switch (estado.etapa) {
    case "inicio":
      proximo.etapa = "nascimento";
      proximo.codigo = `CASO-${randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
      respostaExibida = "Vamos começar";
      break;
    case "nascimento":
      proximo.nascimento = validarDataIdentificacao(estado, "nascimento", valor, hoje);
      proximo.etapa = "avaliacao";
      break;
    case "avaliacao":
      proximo.avaliacao = validarDataIdentificacao(estado, "avaliacao", valor, hoje);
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
  const novasMensagens: ConteudoMensagem[] = [{ autor: "pessoa", texto: respostaExibida }];
  if (estado.etapa === "inicio") {
    novasMensagens.push({ autor: "assistente", texto: `O código deste caso é **${proximo.codigo}**.` });
  }
  proximo.mensagens = [...estado.mensagens, ...registrarMensagens([...novasMensagens, ...obterMensagensDaEtapa(proximo)])];
  return proximo;
}

export function receberLeitura(estado: EstadoAtendimento, resultado: unknown, solicitadoEm = Date.now()): EstadoAtendimento {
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
  const proximo = { ...estado, etapa: "revisao" as const, registros: validados };
  const envio = registrarMensagens([{ autor: "pessoa", texto: `${estado.fotos.length} foto(s) enviada(s) para leitura do cartão.` }], solicitadoEm);
  return { ...proximo, mensagens: [...estado.mensagens, ...envio, ...registrarMensagens(obterMensagensDaEtapa(proximo))] };
}

export function gerarCsv(estado: EstadoAtendimento): string {
  const linhas = [
    ["caso", "nascimento", "data_avaliacao", "vacina", "dose", "data_aplicacao", "leitura", "observacao"],
    ...estado.registros.map((registro) => [estado.codigo ?? "", estado.nascimento, estado.avaliacao, registro.vacina, registro.dose, registro.dataAplicacao, registro.leitura ?? "", registro.observacao])
  ];
  return "\uFEFF" + linhas.map((linha) => linha.map((campo) => {
    // Planilhas podem executar valores iniciados por operadores como fórmulas.
    const texto = /^[\s]*[=+@-]/.test(campo) ? `'${campo}` : campo;
    return `"${texto.replaceAll('"', '""')}"`;
  }).join(";")).join("\r\n");
}

export function prepararAplicacoesParaConferencia(registros: RegistroVacinal[]): AplicacaoParaConferencia[] {
  return registros.map((registro, indiceOriginal) => {
    const dataAplicacao = registro.dataAplicacao ? exibirData(registro.dataAplicacao) : "";
    return registro.origem === "manual"
      ? { ...registro, dataAplicacao }
      : { ...registro, dataAplicacao, origem: "leitura", indiceOriginal };
  });
}

export function corrigirAplicacoes(estado: EstadoAtendimento, aplicacoes: AplicacaoParaConferencia[]): EstadoAtendimento {
  if (estado.etapa !== "revisao" && estado.etapa !== "resultado") throw new Error("Conclua o registro atual antes de corrigir a tabela.");
  const registros = aplicacoes.map<RegistroVacinal>((aplicacao, indice) => {
    const prefixo = `Registro ${indice + 1}: `;
    const { vacina, origem } = aplicacao;
    const dose = aplicacao.dose.trim();
    const observacao = aplicacao.observacao.trim();
    const dataDigitada = aplicacao.dataAplicacao.trim();
    const original = origem === "leitura" ? estado.registros[aplicacao.indiceOriginal] : undefined;
    if (!(vacinas as readonly string[]).includes(vacina) && (!vacina.trim() || original?.origem === "manual" || original?.vacina !== vacina)) {
      throw new Error(prefixo + (origem === "manual" ? "escolha uma vacina da lista." : "escolha uma vacina da lista ou mantenha o nome identificado na foto."));
    }
    if (origem === "manual" && (!dose || !dataDigitada || !observacao)) {
      const faltantes = [!dose && "dose", !dataDigitada && "data da aplicação", !observacao && "observação"].filter(Boolean);
      throw new Error(prefixo + `preencha os campos obrigatórios (${faltantes.join(", ")}).`);
    }
    let dataAplicacao = "";
    if (dataDigitada) {
      try { dataAplicacao = interpretarData(dataDigitada); }
      catch { throw new Error(prefixo + "informe uma data válida no formato DD/MM/AAAA."); }
      if (dataAplicacao < estado.nascimento || dataAplicacao > estado.avaliacao) throw new Error(prefixo + "a aplicação deve estar entre o nascimento e a avaliação.");
    }
    const campos = { vacina, dose, observacao, dataAplicacao };
    if (origem === "manual") return { ...campos, origem };
    if (!(situacoesLeitura as readonly string[]).includes(aplicacao.leitura)) throw new Error(prefixo + "escolha uma situação de leitura.");
    return { ...campos, leitura: aplicacao.leitura };
  });
  return {
    ...estado,
    etapa: "revisao",
    registros,
    mensagens: [...estado.mensagens, ...registrarMensagens([
      { autor: "assistente", aviso: "correcao", texto: "**Revisão da tabela salva.** Confira as aplicações antes de concluir." }
    ])]
  };
}
