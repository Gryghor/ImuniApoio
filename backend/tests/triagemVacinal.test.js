import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { newDb } from "pg-mem";
import { criarAplicacao } from "../app/main.js";
import { carregarCalendarioParaRevisao } from "../app/db/seedCalendario.js";
import { up as criarCalendario } from "../migrations/0002_cria_calendario_vacinal.js";
import { up as estruturarFaixas } from "../migrations/0003_estrutura_faixas_vacinais.js";

const pedido = { nascimento: "2025-01-01", avaliacao: "2026-08-01", cadernetaCompleta: true, registros: [] };

async function iniciar(contexto) {
  const banco = newDb().adapters.createKnex();
  contexto.after(() => banco.destroy());
  await criarCalendario(banco);
  await estruturarFaixas(banco);
  const servidor = criarAplicacao({ banco, requisitarMaritaca: () => assert.fail("A triagem não chama o provedor") }).listen(0, "127.0.0.1");
  await once(servidor, "listening");
  contexto.after(() => new Promise((resolver) => servidor.close(resolver)));
  const endereco = `http://127.0.0.1:${servidor.address().port}`;
  const enviar = (corpo) => fetch(`${endereco}/api/atendimentos/triagem-vacinal`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  return { banco, endereco, enviar };
}

test("a API distingue ausência incerta, pendência e fim da janela de rotina", async (contexto) => {
  const { endereco, enviar } = await iniciar(contexto);
  const resposta = await enviar(pedido);
  assert.equal(resposta.status, 200);
  assert.equal(resposta.headers.get("cache-control"), "no-store");
  const { resultado, ano, fonte } = await resposta.json();
  assert.equal(ano, 2026);
  assert.match(fonte, /^https:\/\/www\.gov\.br\//);
  const porId = (itens, id) => itens.find((item) => item.id === id);
  assert.equal(porId(resultado, "HEPATITE_A").situacao, "pendente");
  assert.equal(porId(resultado, "ROTAVIRUS").situacao, "foraDaJanela");
  assert.match(porId(resultado, "ROTAVIRUS").detalhe, /2ª/);
  const parcial = await (await enviar({ ...pedido, cadernetaCompleta: false })).json();
  assert.equal(porId(parcial.resultado, "ROTAVIRUS").situacao, "revisar");
  const lactente = await (await enviar({ ...pedido, nascimento: "2026-07-01" })).json();
  assert.equal(porId(lactente.resultado, "ROTAVIRUS").situacao, "aguardar");
  const foraDaCobertura = await (await enviar({ ...pedido, avaliacao: "2025-10-01" })).json();
  assert.equal(foraDaCobertura.resultado, null);
  const documentacao = await (await fetch(`${endereco}/openapi.json`)).json();
  assert.ok(documentacao.paths["/api/atendimentos/triagem-vacinal"].post);
});

test("a triagem lê as doses do banco e ignora o seed de revisão", async (contexto) => {
  const { banco, enviar } = await iniciar(contexto);
  const seed = JSON.parse(await readFile(new URL("../seeds/2026-importacao-revisao.json", import.meta.url), "utf8"));
  const importacao = await carregarCalendarioParaRevisao(banco, seed);
  assert.equal(importacao.inserido, true);
  assert.equal(importacao.vacinas, 21);
  assert.equal((await carregarCalendarioParaRevisao(banco, seed)).inserido, false);
  const importadas = await banco("vacinas_calendario").where({ versao: importacao.versao });
  assert.equal(importadas.length, 21);
  assert.ok(importadas.every((vacina) => !vacina.avaliavel));
  const dadosBcg = importadas.find((vacina) => vacina.codigo === "BCG").dados_origem;
  const bcg = typeof dadosBcg === "string" ? JSON.parse(dadosBcg) : dadosBcg;
  assert.ok(bcg.contraindicacoes.length);

  const publicado = await banco("calendarios_vacinais").where({ publicado: true }).first();
  await banco("doses_calendario").where({ versao: publicado.versao, codigo_vacina: "HEPATITE_A" }).update({ idade_ideal: "P24M" });
  const { resultado } = await (await enviar(pedido)).json();
  assert.equal(resultado.length, 3);
  assert.equal(resultado.find((item) => item.id === "HEPATITE_A").situacao, "aguardar");
  await banco("calendarios_vacinais").where({ versao: publicado.versao }).update({ publicado: false });
  assert.equal((await enviar(pedido)).status, 503);
});

test("o banco usa A para anos e vincula faixas alternativas à dose quando indicada", async (contexto) => {
  const { banco, enviar } = await iniciar(contexto);
  const calendario = await banco("calendarios_vacinais").where({ publicado: true }).first();
  const vacina = { versao: calendario.versao, codigo_vacina: "HEPATITE_A" };
  const dose = await banco("doses_calendario").where(vacina).first();
  assert.equal(calendario.idade_maxima_exclusiva, "P10A");
  assert.equal(dose.idade_maxima, "P4A11M29D");

  const faixa = {
    ...vacina, codigo: "TESTE", rotulo: "Faixa fictícia", numero_dose: dose.numero,
    idade_inicio_faixa: "P18M", idade_fim_faixa: "P2A", fim_inclusivo: false,
    criterios: "Cadastro fictício para teste", contabiliza_no_esquema: true,
    requer_avaliacao_profissional: true, fonte: "Fixture de teste"
  };
  const faixas = () => banco("faixas_alternativas_vacinais");
  await faixas().insert(faixa);
  await faixas().insert({ ...faixa, codigo: "DOSE_ZERO", numero_dose: null, contabiliza_no_esquema: false });
  await assert.rejects(faixas().insert({ ...faixa, codigo: "INEXISTENTE", numero_dose: 9 }));
  await assert.rejects(faixas().insert({ ...faixa, codigo: "SEM_DOSE", numero_dose: null }));
  assert.equal((await faixas().where(vacina)).length, 2);
  const { resultado } = await (await enviar(pedido)).json();
  assert.equal(resultado.find((item) => item.id === vacina.codigo_vacina).situacao, "pendente");
});

test("a API verifica as datas, o intervalo do rotavírus e a qualidade dos registros", async (contexto) => {
  const { enviar } = await iniciar(contexto);
  const d1 = { vacina: "Rotavírus", dose: "D1", dataAplicacao: "2026-04-01", leitura: "Legível" };
  const d2 = { ...d1, dose: "2ª dose", dataAplicacao: "2026-06-01" };
  const estado = { ...pedido, nascimento: "2026-02-01", registros: [d1] };
  async function avaliar(alteracoes = {}) {
    const resposta = await enviar({ ...estado, ...alteracoes });
    assert.equal(resposta.status, 200);
    return (await resposta.json()).resultado.find((item) => item.id === "ROTAVIRUS").situacao;
  }
  assert.equal(await avaliar({ avaliacao: "2026-05-20" }), "aguardar");
  assert.equal(await avaliar(), "pendente");
  assert.equal(await avaliar({ registros: [d1, d2, d2] }), "registrada");
  assert.equal(await avaliar({ registros: [d2] }), "revisar");
  assert.equal(await avaliar({ registros: [d1, { ...d2, dataAplicacao: "2026-05-20" }] }), "revisar");
  assert.equal(await avaliar({ registros: [{ ...d1, leitura: "Parcial" }] }), "revisar");
  assert.equal(await avaliar({ registros: [{ ...d1, vacina: "Não identificada" }] }), "revisar");
  assert.equal(await avaliar({ registros: [{ ...d1, origem: "manual", leitura: undefined }, d2] }), "registrada");
  for (const alteracoes of [{ avaliacao: "2026-02-31" }, { avaliacao: "2024-01-01" }, { cadernetaCompleta: "sim" }, { registros: [{ ...d1, leitura: undefined }] }, { registros: [{ ...d1, dataAplicacao: "2026-13-01" }] }]) {
    const resposta = await enviar({ ...estado, ...alteracoes });
    assert.equal(resposta.status, 422);
    assert.equal(typeof (await resposta.json()).detail, "string");
  }
});
