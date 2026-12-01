const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const ts = require("typescript");

const fonte = readFileSync(join(__dirname, "fluxo.ts"), "utf8");
const codigo = ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
new Function("exports", "module", "require", codigo)(modulo.exports, modulo, (nome) => require(nome === "expo-crypto" ? "node:crypto" : nome));
const { corrigirAplicacoes, corrigirDataIdentificacao, criarAtendimento, exibirHoraMensagem, formatarEntradaData, prepararAplicacoesParaConferencia, responderEtapa, receberLeitura, voltarParaFotos, interpretarData, obterGrupoEtapa, obterMensagensDaEtapa, resumirRegistros, gerarCsv } = modulo.exports;
const hoje = "2026-10-29";
const campos = { vacina: "BCG", dose: "Única", dataAplicacao: "18/05/2022", observacao: "Conferido na foto" };
const linha = { ...campos, leitura: "Legível" };
const manual = { ...campos, origem: "manual" };

function responder(estado, respostas) {
  return respostas.reduce((anterior, resposta) => responderEtapa(anterior, resposta, hoje), estado);
}
function identificarCaso(registros = []) {
  const estado = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  return receberLeitura({ ...estado, fotos: [{ uri: "file:///cartao.jpg", nome: "Foto 1" }] }, { registros });
}
function comRegistro() {
  return identificarCaso([{ ...linha, dataAplicacao: "2022-05-18" }]);
}

test("depois das fotos a etapa 3 é a tabela de revisão sem transcrição na conversa", () => {
  const estado = identificarCaso();
  assert.equal(estado.etapa, "revisao");
  assert.equal(obterGrupoEtapa(estado.etapa), 2);
  assert.deepEqual(estado.registros, []);
  assert.equal(estado.mensagens.length, 13);
  assert.match(estado.mensagens.findLast((mensagem) => mensagem.autor === "pessoa").texto, /1 foto/);
  const orientacoes = estado.mensagens.find((mensagem) => mensagem.itens?.length === 3);
  assert.match(orientacoes.itens[0], /\*\*pelo menos uma foto\*\*/);
  assert.equal(estado.mensagens.filter((mensagem) => mensagem.aviso === "envioFotos").length, 1);
  assert.match(obterMensagensDaEtapa(estado)[0].texto, /Nenhuma aplicação na tabela/);
  assert.ok(!estado.mensagens.some((mensagem) => /qual vacina|Qual é a dose|data de aplicação/i.test(mensagem.texto)));
});

test("não avança sem fotos, inclusive após remover todas as imagens", () => {
  const estado = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  for (const resposta of ["", "continuar", "Continuar sem fotos"]) {
    assert.throws(() => responder(estado, [resposta]), /pelo menos uma foto/);
  }
  assert.equal(estado.etapa, "fotos");
  assert.equal(estado.mensagens.length, 10);
  const revisao = identificarCaso();
  assert.throws(() => responder({ ...revisao, etapa: "fotos", fotos: [] }, [""]), /pelo menos uma foto/);
});

test("múltiplas fotos são mantidas juntas ao avançar para revisão", () => {
  const estado = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  const fotos = [1, 2, 3].map((indice) => ({ uri: `file:///cartao-${indice}.jpg`, nome: `Foto ${indice}` }));
  const revisao = receberLeitura({ ...estado, fotos }, { registros: [] });
  assert.equal(revisao.etapa, "revisao");
  assert.deepEqual(revisao.fotos, fotos);
  assert.match(revisao.mensagens.findLast((mensagem) => mensagem.autor === "pessoa").texto, /3 foto/);
  assert.deepEqual(estado.fotos, []);
});

test("fotos são preservadas sem gerar resultados de IA fictícios", () => {
  const estado = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  estado.fotos = [{ uri: "file:///cartao.jpg", nome: "Cartão de vacinação" }];
  const revisao = receberLeitura(estado, { registros: [] });
  assert.equal(revisao.etapa, "revisao");
  assert.deepEqual(revisao.fotos, estado.fotos);
  assert.equal(revisao.registros.length, 0);
  assert.match(revisao.mensagens.findLast((mensagem) => mensagem.autor === "pessoa").texto, /1 foto/);
});

test("concluir exige aplicações e preserva o código na conferência e no CSV", () => {
  const vazio = identificarCaso();
  assert.throws(() => responder(vazio, ["concluir"]), /Ainda não há aplicações/);
  const revisao = corrigirAplicacoes(vazio, [manual]);
  const resultado = responder(revisao, ["concluir"]);
  assert.equal(resultado.etapa, "resultado");
  assert.equal(resultado.codigo, vazio.codigo);
  assert.equal(obterGrupoEtapa(resultado.etapa), 3);
  assert.deepEqual(resumirRegistros(resultado.registros), { total: 1, comData: 1, paraRevisar: 0 });
  assert.ok(gerarCsv(resultado).includes(`"${vazio.codigo}"`));
});

test("datas validam formato, calendário e anos bissextos", () => {
  assert.equal(interpretarData("29/02/2024"), "2024-02-29");
  for (const data of ["29/02/2023", "31/04/2026", "00/10/2026", "12/13/2026", "2026-10-23", ""]) assert.throws(() => interpretarData(data));
});

test("entrada de data aplica as barras ao digitar e ao colar", () => {
  assert.equal(formatarEntradaData("18"), "18");
  assert.equal(formatarEntradaData("180"), "18/0");
  assert.equal(formatarEntradaData("18/05/202215"), "18/05/2022");
  assert.equal(formatarEntradaData("18052022"), "18/05/2022");
});

test("rejeita nascimento futuro e avaliação fora do intervalo sem alterar o estado", () => {
  const nascimento = responder(criarAtendimento(), [""]);
  assert.throws(() => responder(nascimento, ["30/10/2026"]));
  assert.equal(nascimento.nascimento, "");
  const avaliacao = responder(nascimento, ["18/05/2022"]);
  assert.throws(() => responder(avaliacao, ["17/05/2022"]));
  assert.throws(() => responder(avaliacao, ["30/10/2026"]));
});

test("corrigir datas acrescenta mensagens e mantém a etapa e as fotos", () => {
  const avaliacao = responder(criarAtendimento(), ["", "18/05/2022"]);
  const nascimentoCorrigido = corrigirDataIdentificacao(avaliacao, "nascimento", "17/05/2022", hoje);
  assert.equal(nascimentoCorrigido.etapa, "avaliacao");
  assert.equal(nascimentoCorrigido.nascimento, "2022-05-17");
  assert.deepEqual(nascimentoCorrigido.mensagens.slice(0, avaliacao.mensagens.length), avaliacao.mensagens);
  assert.match(nascimentoCorrigido.mensagens.at(-2).texto, /17\/05\/2022/);
  assert.equal(nascimentoCorrigido.mensagens.at(-1).aviso, "correcao");
  assert.match(nascimentoCorrigido.mensagens.at(-1).texto, /De 18\/05\/2022 para \*\*17\/05\/2022/);
  assert.equal(nascimentoCorrigido.mensagens.filter((mensagem) => mensagem.texto.includes("Qual é a **data da avaliação**")).length, 1);

  const fotos = { ...responder(nascimentoCorrigido, ["23/10/2026"]), fotos: [{ uri: "file:///cartao.jpg", nome: "Foto 1" }] };
  const atualizado = corrigirDataIdentificacao(fotos, "avaliacao", "24/10/2026", hoje);
  assert.equal(atualizado.etapa, "fotos");
  assert.equal(atualizado.avaliacao, "2026-10-24");
  assert.deepEqual(atualizado.fotos, fotos.fotos);
  assert.deepEqual(atualizado.mensagens.slice(0, fotos.mensagens.length), fotos.mensagens);
  assert.match(atualizado.mensagens.at(-2).texto, /24\/10\/2026/);
  assert.equal(corrigirDataIdentificacao(atualizado, "avaliacao", "24/10/2026", hoje), atualizado);
  assert.throws(() => corrigirDataIdentificacao(atualizado, "nascimento", "25/10/2026", hoje), /anterior ou na mesma data/);
  assert.throws(() => corrigirDataIdentificacao(atualizado, "avaliacao", "16/05/2022", hoje), /entre a data de nascimento e hoje/);
});

test("retornar às fotos após uma leitura vazia preserva a conversa e os anexos", () => {
  const revisao = identificarCaso();
  const fotos = voltarParaFotos(revisao);
  assert.equal(fotos.etapa, "fotos");
  assert.deepEqual(fotos.fotos, revisao.fotos);
  assert.deepEqual(fotos.mensagens.slice(0, revisao.mensagens.length), revisao.mensagens);
  assert.equal(fotos.mensagens.at(-2).texto, "Voltar às fotos");
  const comAplicacoes = comRegistro();
  assert.equal(voltarParaFotos(comAplicacoes), comAplicacoes);
});

test("correções alteram todas as colunas e exigem nova conferência", () => {
  const original = responder(comRegistro(), ["concluir"]);
  const [rascunho] = prepararAplicacoesParaConferencia(original.registros);
  const corrigido = corrigirAplicacoes(original, [{ ...rascunho, vacina: "Hepatite B", dose: " 1ª dose ", leitura: "Parcial", observacao: " Revisar foto " }]);
  assert.equal(corrigido.etapa, "revisao");
  assert.equal(original.etapa, "resultado");
  assert.equal(original.registros[0].vacina, "BCG");
  assert.deepEqual(corrigido.mensagens.slice(0, original.mensagens.length), original.mensagens);
  assert.equal(corrigido.mensagens.at(-1).aviso, "correcao");
  assert.deepEqual(corrigido.registros[0], { vacina: "Hepatite B", dose: "1ª dose", dataAplicacao: "2022-05-18", leitura: "Parcial", observacao: "Revisar foto" });
});

test("campos não identificados e leituras ilegíveis permanecem como dúvidas", () => {
  const original = identificarCaso([{ ...linha, dose: "", dataAplicacao: "", leitura: "Ilegível" }]);
  const corrigido = corrigirAplicacoes(original, prepararAplicacoesParaConferencia(original.registros));
  assert.deepEqual(resumirRegistros(corrigido.registros), { total: 1, comData: 0, paraRevisar: 1 });
});

test("correção rejeita datas inválidas, fora do período e opções desconhecidas", () => {
  const original = comRegistro();
  const [rascunho] = prepararAplicacoesParaConferencia(original.registros);
  for (const dataAplicacao of ["31/02/2026", "17/05/2022", "24/10/2026"]) assert.throws(() => corrigirAplicacoes(original, [{ ...rascunho, dataAplicacao }]), /Registro 1/);
  assert.throws(() => corrigirAplicacoes(original, [{ ...rascunho, vacina: "Inválida" }]));
  assert.throws(() => corrigirAplicacoes(original, [{ ...rascunho, leitura: "Ausente" }]));
  assert.throws(() => corrigirAplicacoes(criarAtendimento(), [manual]));
});

test("código de tamanho fixo é a primeira resposta após começar e permanece durante o atendimento", () => {
  const primeiro = criarAtendimento();
  assert.equal(primeiro.codigo, null);
  assert.doesNotMatch(obterMensagensDaEtapa(primeiro)[0].texto, /CASO-/);
  const iniciado = responder(primeiro, [""]);
  assert.match(iniciado.codigo, /^CASO-[A-F0-9]{16}$/);
  assert.notEqual(iniciado.codigo, responder(criarAtendimento(), [""]).codigo);
  assert.deepEqual(iniciado.mensagens.slice(1, 3).map(({ autor, texto }) => ({ autor, texto })), [
    { autor: "pessoa", texto: "Vamos começar" },
    { autor: "assistente", texto: `O código deste caso é **${iniciado.codigo}**.` }
  ]);
  const fotos = responder(iniciado, ["18/05/2022", "23/10/2026"]);
  assert.equal(receberLeitura({ ...fotos, fotos: [{ uri: "file:///cartao.jpg", nome: "Foto 1" }] }, { registros: [] }).codigo, iniciado.codigo);
});

test("a conversa conserva as horas de envio e respeita o formato HH:mm:ss", () => {
  const solicitadoEm = new Date(2026, 9, 29, 8, 4, 7).getTime();
  const fotos = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  const estado = { ...fotos, fotos: [{ uri: "file:///cartao.jpg", nome: "Foto 1" }] };
  const revisao = receberLeitura(estado, { registros: [] }, solicitadoEm);
  assert.deepEqual(revisao.mensagens.slice(0, estado.mensagens.length), estado.mensagens);
  assert.equal(revisao.mensagens.findLast((mensagem) => mensagem.autor === "pessoa").enviadoEm, solicitadoEm);
  assert.equal(exibirHoraMensagem(solicitadoEm), "08:04:07");
  assert.ok(revisao.mensagens.every((mensagem) => Number.isFinite(mensagem.enviadoEm)));
});

test("novas linhas são salvas com as anteriores e incluídas no resumo e CSV", () => {
  const original = comRegistro();
  const corrigido = corrigirAplicacoes(original, [...prepararAplicacoesParaConferencia(original.registros), { ...manual, vacina: "Hepatite B", dose: "1ª dose", observacao: "Página 2" }]);
  assert.equal(original.registros.length, 1);
  assert.equal(corrigido.registros[1].origem, "manual");
  assert.equal(corrigido.registros[1].leitura, undefined);
  assert.deepEqual(resumirRegistros(corrigido.registros), { total: 2, comData: 2, paraRevisar: 0 });
  assert.equal(gerarCsv(corrigido).split("\r\n").length, 3);
  assert.ok(gerarCsv(corrigido).includes('"2022-05-18";"";"Página 2"'));
});

test("cada campo da linha manual é obrigatório, inclusive após reabrir a edição", () => {
  const original = comRegistro();
  const linhas = prepararAplicacoesParaConferencia(original.registros);
  for (const campo of ["vacina", "dose", "dataAplicacao", "observacao"]) {
    assert.throws(() => corrigirAplicacoes(original, [...linhas, { ...manual, [campo]: " " }]), /Registro 2/);
  }
  assert.throws(() => corrigirAplicacoes(original, [...linhas, { ...manual, dataAplicacao: "31/02/2026" }]), /data válida/);
  assert.equal(original.registros.length, 1);
  const corrigido = corrigirAplicacoes(original, [...linhas, manual]);
  const reabertas = prepararAplicacoesParaConferencia(corrigido.registros);
  assert.throws(() => corrigirAplicacoes(corrigido, [reabertas[0], { ...reabertas[1], observacao: "" }]), /observação/);
});

test("CSV preserva acentos, escapa aspas e impede fórmulas de planilha", () => {
  const estado = corrigirAplicacoes(identificarCaso(), [{ ...manual, observacao: '=SOMA(1;2)\n"Revisão"' }]);
  const csv = gerarCsv(estado);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"\'=SOMA(1;2)\n""Revisão"""'));
});

test("fotos só avançam após leitura e o resultado preenche a tabela sem mudar o código", () => {
  const anterior = identificarCaso();
  const fotos = { ...anterior, etapa: "fotos", registros: [] };
  assert.throws(() => responder(fotos, [""]), /Processe as fotos/);
  const registros = [{ ...linha, dataAplicacao: "2022-05-18" }];
  const revisao = receberLeitura(fotos, { registros });
  assert.deepEqual(revisao.registros, registros);
  assert.equal(revisao.codigo, fotos.codigo);
  assert.deepEqual(fotos.registros, []);
  assert.match(obterMensagensDaEtapa(revisao)[0].texto, /Confira as \*\*aplicações na tabela\*\*/);
  const [rascunho] = prepararAplicacoesParaConferencia(revisao.registros);
  const corrigido = corrigirAplicacoes(revisao, [{ ...rascunho, dose: "1ª dose" }]);
  assert.equal(corrigido.registros[0].dose, "1ª dose");
});

test("resposta inválida não avança nem modifica as fotos", () => {
  const fotos = { ...identificarCaso(), etapa: "fotos" };
  for (const resultado of [null, {}, { registros: [{}] }, { registros: [{ ...linha, dataAplicacao: "2022-02-31" }] }, { registros: [{ ...linha, dataAplicacao: "" , leitura: "Inventada" }] }]) {
    assert.throws(() => receberLeitura(fotos, resultado));
    assert.equal(fotos.etapa, "fotos");
    assert.equal(fotos.fotos.length, 1);
  }
  assert.throws(() => receberLeitura({ ...fotos, fotos: [] }, { registros: [] }));
});

test("ao remover uma linha anterior, a vacina lida fora da lista continua editável", () => {
  const registro = { ...linha, vacina: "Pneumocócica 13", dataAplicacao: "2022-05-18" };
  const revisao = identificarCaso([{ ...linha, dataAplicacao: "2022-05-18" }, registro]);
  const [, mantido] = prepararAplicacoesParaConferencia(revisao.registros);
  const corrigido = corrigirAplicacoes(revisao, [mantido]);
  assert.equal(corrigido.registros.length, 1);
  assert.equal(corrigido.registros[0].vacina, "Pneumocócica 13");
  const vazio = corrigirAplicacoes(corrigido, []);
  assert.deepEqual(vazio.registros, []);
  assert.throws(() => responder(vazio, ["concluir"]), /Ainda não há aplicações/);
});
