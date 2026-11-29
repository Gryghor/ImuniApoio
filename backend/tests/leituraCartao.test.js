import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { criarAplicacao } from "../app/main.js";
import { lerConfiguracoes } from "../app/core/config.js";
import { criarLeitorCartao } from "../app/services/leituraCartao.js";
import { validarResultado } from "../app/schemas/leituraCartao.js";

const foto = { dados: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=" };
const registro = { vacina: "BCG", dose: "Única", dataAplicacao: "2022-05-18", leitura: "Legível", observacao: "Foto 1" };
const configuracao = lerConfiguracoes({ MARITACA_API_KEY: "chave-apenas-para-teste" });
const respostaModelo = (registros = [registro]) => Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ registros }) } }] });

async function iniciar(contexto, requisitarMaritaca, config = configuracao) {
  const servidor = criarAplicacao({ banco: null, configuracao: config, requisitarMaritaca }).listen(0, "127.0.0.1");
  await once(servidor, "listening");
  contexto.after(() => new Promise((resolver) => servidor.close(resolver)));
  return async (corpo) => fetch(`http://127.0.0.1:${servidor.address().port}/api/atendimentos/leitura-cartao`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
}

test("envia múltiplas fotos ao Sabiazinho-4 e retorna aplicações para correção", async (contexto) => {
  let chamadas = 0;
  const enviar = await iniciar(contexto, async (url, opcoes) => {
    chamadas++;
    assert.equal(url, "https://chat.maritaca.ai/api/chat/completions");
    assert.equal(opcoes.headers.Authorization, "Bearer chave-apenas-para-teste");
    const corpo = JSON.parse(opcoes.body);
    assert.equal(corpo.model, "sabiazinho-4");
    assert.equal(corpo.extraction_effort, "medium");
    assert.equal(corpo.response_format.type, "json_schema");
    const imagens = corpo.messages[1].content.filter((parte) => parte.type === "image_url");
    assert.equal(imagens.length, 2);
    assert.equal(imagens[0].image_url.url, foto.dados);
    assert.match(corpo.messages[0].content, /Não crie doses/);
    return respostaModelo();
  });
  const resposta = await enviar({ fotos: [foto, foto] });
  assert.equal(resposta.status, 200);
  assert.equal(resposta.headers.get("cache-control"), "no-store");
  assert.deepEqual(await resposta.json(), { registros: [registro], modelo: "sabiazinho-4" });
  assert.equal(chamadas, 1);
});

test("ausência de chave retorna 503 sem chamar a Maritaca", async (contexto) => {
  const enviar = await iniciar(contexto, () => { throw new Error("Não deveria chamar o provedor"); }, lerConfiguracoes({}));
  const resposta = await enviar({ fotos: [foto] });
  assert.equal(resposta.status, 503);
  assert.match((await resposta.json()).detail, /não foi configurada/);
});

test("valida presença, quantidade, formato e assinatura das fotos antes de enviar", async (contexto) => {
  const enviar = await iniciar(contexto, () => { throw new Error("Não deveria chamar o provedor"); });
  for (const corpo of [{}, { fotos: [] }, { fotos: Array(11).fill(foto) }, { fotos: [{ dados: "https://example.com/foto.jpg" }] }, { fotos: [{ dados: "data:image/png;base64,YWJjZA==" }] }]) {
    assert.equal((await enviar(corpo)).status, 422);
  }
  const excesso = { dados: `data:image/jpeg;base64,${Buffer.concat([Buffer.from([255, 216, 255]), Buffer.alloc(5 * 1024 * 1024)]).toString("base64")}` };
  assert.equal((await enviar({ fotos: [excesso] })).status, 413);
});

test("falhas de autorização, cota, serviço e rede não simulam resultados nem expõem chaves", async () => {
  for (const [status, esperado] of [[401, 503], [403, 503], [429, 429], [500, 502]]) {
    const ler = criarLeitorCartao(configuracao, async () => Response.json({ error: "conteúdo privado do provedor" }, { status }));
    await assert.rejects(ler([foto]), (erro) => erro.status === esperado && !erro.message.includes("privado") && !erro.message.includes("chave-apenas"));
  }
  const ler = criarLeitorCartao(configuracao, async () => { throw new TypeError("Falha de rede"); });
  await assert.rejects(ler([foto]), (erro) => erro.status === 502);
});

test("recusa, JSON inválido e resposta truncada impedem abrir uma tabela com dados incompletos", async () => {
  for (const conteudo of [
    { choices: [{ finish_reason: "length", message: { content: "{}" } }] },
    { choices: [{ finish_reason: "stop", message: { content: "não é JSON" } }] },
    { choices: [{ finish_reason: "stop", message: { refusal: "Não consigo ler" } }] },
    { choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ registros: [{}] }) } }] }
  ]) {
    const ler = criarLeitorCartao(configuracao, async () => Response.json(conteudo));
    await assert.rejects(ler([foto]), (erro) => erro.status === 502);
  }
});

test("datas ambíguas são preservadas como observação sem inventar dia ou ano", () => {
  const [parcial] = validarResultado({ registros: [{ ...registro, dataAplicacao: "18/05/22" }] });
  assert.equal(parcial.dataAplicacao, "");
  assert.equal(parcial.leitura, "Parcial");
  assert.match(parcial.observacao, /18\/05\/22/);
  assert.equal(validarResultado({ registros: [{ ...registro, dataAplicacao: "2022-02-31" }] })[0].dataAplicacao, "");
  assert.equal(validarResultado({ registros: [{ ...registro, vacina: "", dose: "" }] })[0].vacina, "Não identificada");
  assert.deepEqual(validarResultado({ registros: [] }), []);
});

test("cancelamento da leitura interrompe a chamada sem gerar aplicações", async () => {
  const controle = new AbortController();
  const ler = criarLeitorCartao(configuracao, async (_url, opcoes) => {
    controle.abort();
    opcoes.signal.throwIfAborted();
  });
  await assert.rejects(ler([foto], controle.signal), (erro) => erro.status === 504);
});
