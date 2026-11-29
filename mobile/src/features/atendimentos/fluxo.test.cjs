const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const ts = require("typescript");

const fonte = readFileSync(join(__dirname, "fluxo.ts"), "utf8");
const codigo = ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
new Function("exports", "module", "require", codigo)(modulo.exports, modulo, (nome) => require(nome === "expo-crypto" ? "node:crypto" : nome));
const { corrigirAplicacoes, criarAtendimento, responderEtapa, receberLeitura, interpretarData, obterGrupoEtapa, obterPergunta, resumirRegistros, gerarCsv } = modulo.exports;
const hoje = "2026-10-29";
const linha = { vacina: "BCG", dose: "Única", dataAplicacao: "18/05/2022", leitura: "Legível", observacao: "Conferido na foto" };

function responder(estado, respostas) {
  return respostas.reduce((anterior, resposta) => responderEtapa(anterior, resposta, hoje), estado);
}
function identificarCaso() {
  const estado = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  return receberLeitura({ ...estado, fotos: [{ uri: "file:///cartao.jpg", nome: "Foto 1" }] }, { registros: [] });
}
function comRegistro() {
  return corrigirAplicacoes(identificarCaso(), [linha]);
}

test("depois das fotos a etapa 3 é a tabela de revisão sem transcrição na conversa", () => {
  const estado = identificarCaso();
  assert.equal(estado.etapa, "revisao");
  assert.equal(obterGrupoEtapa(estado.etapa), 2);
  assert.deepEqual(estado.registros, []);
  assert.equal(estado.mensagens.length, 8);
  assert.match(estado.mensagens.at(-1).texto, /1 foto/);
  assert.match(obterPergunta(estado), /não identificou aplicações/);
  assert.ok(!estado.mensagens.some((mensagem) => /qual vacina|Qual é a dose|data de aplicação/i.test(mensagem.texto)));
});

test("não avança sem fotos, inclusive após remover todas as imagens", () => {
  const estado = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  for (const resposta of ["", "continuar", "Continuar sem fotos"]) {
    assert.throws(() => responder(estado, [resposta]), /pelo menos uma foto/);
  }
  assert.equal(estado.etapa, "fotos");
  assert.equal(estado.mensagens.length, 6);
  const revisao = identificarCaso();
  assert.throws(() => responder({ ...revisao, etapa: "fotos", fotos: [] }, [""]), /pelo menos uma foto/);
});

test("múltiplas fotos são mantidas juntas ao avançar para revisão", () => {
  const estado = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  const fotos = [1, 2, 3].map((indice) => ({ uri: `file:///cartao-${indice}.jpg`, nome: `Foto ${indice}` }));
  const revisao = receberLeitura({ ...estado, fotos }, { registros: [] });
  assert.equal(revisao.etapa, "revisao");
  assert.deepEqual(revisao.fotos, fotos);
  assert.match(revisao.mensagens.at(-1).texto, /3 foto/);
  assert.deepEqual(estado.fotos, []);
});

test("fotos são preservadas sem gerar resultados de IA fictícios", () => {
  const estado = responder(criarAtendimento(), ["", "18/05/2022", "23/10/2026"]);
  estado.fotos = [{ uri: "file:///cartao.jpg", nome: "Cartão de vacinação" }];
  const revisao = receberLeitura(estado, { registros: [] });
  assert.equal(revisao.etapa, "revisao");
  assert.deepEqual(revisao.fotos, estado.fotos);
  assert.equal(revisao.registros.length, 0);
  assert.match(revisao.mensagens.at(-1).texto, /1 foto/);
});

test("concluir exige aplicações e preserva o código na conferência e no CSV", () => {
  const vazio = identificarCaso();
  assert.throws(() => responder(vazio, ["concluir"]), /Ainda não há aplicações/);
  const revisao = corrigirAplicacoes(vazio, [linha]);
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

test("rejeita nascimento futuro e avaliação fora do intervalo sem alterar o estado", () => {
  const nascimento = responder(criarAtendimento(), [""]);
  assert.throws(() => responder(nascimento, ["30/10/2026"]));
  assert.equal(nascimento.nascimento, "");
  const avaliacao = responder(nascimento, ["18/05/2022"]);
  assert.throws(() => responder(avaliacao, ["17/05/2022"]));
  assert.throws(() => responder(avaliacao, ["30/10/2026"]));
});

test("correções alteram todas as colunas e exigem nova conferência", () => {
  const original = responder(comRegistro(), ["concluir"]);
  const corrigido = corrigirAplicacoes(original, [{ vacina: "Hepatite B", dose: " 1ª dose ", dataAplicacao: "18/05/2022", leitura: "Parcial", observacao: " Revisar foto " }]);
  assert.equal(corrigido.etapa, "revisao");
  assert.equal(original.etapa, "resultado");
  assert.equal(original.registros[0].vacina, "BCG");
  assert.deepEqual(corrigido.registros[0], { vacina: "Hepatite B", dose: "1ª dose", dataAplicacao: "2022-05-18", leitura: "Parcial", observacao: "Revisar foto" });
});

test("campos não identificados e leituras ilegíveis permanecem como dúvidas", () => {
  const corrigido = corrigirAplicacoes(identificarCaso(), [{ ...linha, dose: "", dataAplicacao: "", leitura: "Ilegível" }]);
  assert.deepEqual(resumirRegistros(corrigido.registros), { total: 1, comData: 0, paraRevisar: 1 });
});

test("correção rejeita datas inválidas, fora do período e opções desconhecidas", () => {
  const original = comRegistro();
  for (const dataAplicacao of ["31/02/2026", "17/05/2022", "24/10/2026"]) assert.throws(() => corrigirAplicacoes(original, [{ ...linha, dataAplicacao }]), /Registro 1/);
  assert.throws(() => corrigirAplicacoes(original, [{ ...linha, vacina: "Inválida" }]));
  assert.throws(() => corrigirAplicacoes(original, [{ ...linha, leitura: "Ausente" }]));
  assert.throws(() => corrigirAplicacoes(original, []));
  assert.throws(() => corrigirAplicacoes(criarAtendimento(), [linha]));
});

test("código é automático com prefixo CASO- e permanece durante o atendimento", () => {
  const primeiro = criarAtendimento();
  assert.match(primeiro.codigo, /^CASO-[A-F0-9]{32}$/);
  assert.notEqual(primeiro.codigo, criarAtendimento().codigo);
  const fotos = responder(primeiro, ["", "18/05/2022", "23/10/2026"]);
  assert.equal(receberLeitura({ ...fotos, fotos: [{ uri: "file:///cartao.jpg", nome: "Foto 1" }] }, { registros: [] }).codigo, primeiro.codigo);
});

test("novas linhas são salvas com as anteriores e incluídas no resumo e CSV", () => {
  const original = comRegistro();
  const corrigido = corrigirAplicacoes(original, [linha, { vacina: "Hepatite B", dose: "1ª dose", dataAplicacao: "", leitura: "Não conferido", observacao: "Página 2" }]);
  assert.equal(original.registros.length, 1);
  assert.deepEqual(resumirRegistros(corrigido.registros), { total: 2, comData: 1, paraRevisar: 1 });
  assert.equal(gerarCsv(corrigido).split("\r\n").length, 3);
});

test("linha sem vacina impede salvar sem alterar os registros anteriores", () => {
  const original = comRegistro();
  assert.throws(() => corrigirAplicacoes(original, [linha, { ...linha, vacina: "" }]), /Registro 2/);
  assert.equal(original.registros.length, 1);
});

test("CSV preserva acentos, escapa aspas e impede fórmulas de planilha", () => {
  const estado = corrigirAplicacoes(identificarCaso(), [{ ...linha, observacao: '=SOMA(1;2)\n"Revisão"' }]);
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
  assert.match(obterPergunta(revisao), /leitura automática preencheu/);
  const corrigido = corrigirAplicacoes(revisao, [{ ...linha, dose: "1ª dose" }]);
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

test("nome de vacina identificado fora da lista é preservado durante a correção", () => {
  const fotos = { ...identificarCaso(), etapa: "fotos" };
  const registro = { ...linha, vacina: "Pneumocócica 13", dataAplicacao: "2022-05-18" };
  const revisao = receberLeitura(fotos, { registros: [registro] });
  const corrigido = corrigirAplicacoes(revisao, [{ ...registro, dataAplicacao: "18/05/2022" }]);
  assert.equal(corrigido.registros[0].vacina, "Pneumocócica 13");
});
