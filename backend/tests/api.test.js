import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { newDb } from "pg-mem";
import { criarAplicacao } from "../app/main.js";
import { lerConfiguracoes } from "../app/core/config.js";
import { up, down } from "../migrations/0001_cria_usuarios.js";
import { opcoesBanco } from "../app/db/conexao.js";

async function preparar(contexto) {
  const memoria = newDb();
  const banco = memoria.adapters.createKnex();
  await up(banco);
  const configuracao = lerConfiguracoes({ APP_AMBIENTE: "teste", API_CORS_ORIGINS: "http://localhost:8084" });
  const erros = [];
  const servidor = criarAplicacao({ banco, configuracao, registrarErro: (...mensagens) => erros.push(mensagens) }).listen(0, "127.0.0.1");
  await once(servidor, "listening");
  contexto.after(async () => {
    await new Promise((resolver, rejeitar) => servidor.close((erro) => erro ? rejeitar(erro) : resolver()));
    await banco.destroy();
  });
  return { banco, memoria, erros, url: `http://127.0.0.1:${servidor.address().port}` };
}

test("saúde e login preservam os contratos anteriores", async (contexto) => {
  const { url } = await preparar(contexto);
  assert.deepEqual(await (await fetch(`${url}/saude`)).json(), { status: "ok", ambiente: "teste" });
  assert.deepEqual(await (await fetch(`${url}/api/auth/login`, { method: "POST" })).json(), { mensagem: "Fluxo de autenticação ainda não configurado." });
});

test("listagem consulta o banco, ordena os usuários e retorna somente o contrato público", async (contexto) => {
  const { banco, url } = await preparar(contexto);
  await banco("usuarios").insert([{ id: 2, nome: "João", email: "joao@exemplo.com" }, { id: 1, nome: "Maria", email: "maria@exemplo.com" }]);
  const resposta = await fetch(`${url}/api/usuarios`);
  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), [{ id: 1, nome: "Maria", email: "maria@exemplo.com" }, { id: 2, nome: "João", email: "joao@exemplo.com" }]);
});

test("usuários vazios e restrições de email único e campos obrigatórios", async (contexto) => {
  const { banco, url } = await preparar(contexto);
  assert.deepEqual(await (await fetch(`${url}/api/usuarios`)).json(), []);
  await banco("usuarios").insert({ nome: "Maria", email: "maria@exemplo.com" });
  await assert.rejects(banco("usuarios").insert({ nome: "Outra pessoa", email: "maria@exemplo.com" }));
  await assert.rejects(banco("usuarios").insert({ email: "sem-nome@exemplo.com" }));
});

test("CORS permite as origens configuradas e não autoriza outras origens", async (contexto) => {
  const { url } = await preparar(contexto);
  const permitida = await fetch(`${url}/api/usuarios`, { headers: { Origin: "http://localhost:8084" } });
  assert.equal(permitida.headers.get("access-control-allow-origin"), "http://localhost:8084");
  assert.equal(permitida.headers.get("access-control-allow-credentials"), "true");
  const negada = await fetch(`${url}/api/usuarios`, { headers: { Origin: "https://origem-desconhecida.example" } });
  assert.equal(negada.headers.get("access-control-allow-origin"), null);
  const preflight = await fetch(`${url}/api/auth/login`, { method: "OPTIONS", headers: { Origin: "http://localhost:8084", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" } });
  assert.equal(preflight.status, 204);
});

test("documentação, rota inexistente, JSON inválido e falha de banco", async (contexto) => {
  const { banco, url, erros } = await preparar(contexto);
  const documentacao = await (await fetch(`${url}/openapi.json`)).json();
  assert.ok(documentacao.paths["/api/usuarios"]);
  const interfaceDocs = await fetch(`${url}/docs/`);
  assert.equal(interfaceDocs.status, 200);
  assert.match(await interfaceDocs.text(), /swagger-ui/);
  assert.equal((await fetch(`${url}/nao-existe`)).status, 404);
  assert.equal((await fetch(`${url}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" })).status, 400);
  await banco.schema.dropTable("usuarios");
  const falha = await fetch(`${url}/api/usuarios`);
  assert.equal(falha.status, 500);
  assert.deepEqual(await falha.json(), { detail: "Não foi possível processar a solicitação." });
  assert.equal(erros.length, 1);
});

test("migração recusa tabela desconhecida e reversão inicial destrutiva", async (contexto) => {
  const { banco } = await preparar(contexto);
  await assert.rejects(up(banco), /sem a versão Alembic conhecida/);
  await assert.rejects(down(banco), /preservar usuários/);
  assert.equal(await banco.schema.hasTable("usuarios"), true);
});

test("configuração aceita URL PostgreSQL antiga e rejeita porta inválida", () => {
  assert.equal(lerConfiguracoes({}).porta, 8001);
  assert.equal(lerConfiguracoes({ PORT: "9000" }).porta, 9000);
  assert.equal(lerConfiguracoes({ DATABASE_URL: "postgresql+psycopg://localhost/banco" }).databaseUrl, "postgresql://localhost/banco");
  assert.throws(() => lerConfiguracoes({ PORT: "invalida" }), /PORT/);
});

test("executor Knex aplica a migração uma única vez e preserva os dados", async (contexto) => {
  const banco = newDb().adapters.createKnex();
  contexto.after(() => banco.destroy());
  const [, aplicadas] = await banco.migrate.latest(opcoesBanco.migrations);
  assert.deepEqual(aplicadas, ["0001_cria_usuarios.js", "0002_cria_calendario_vacinal.js", "0003_estrutura_faixas_vacinais.js"]);
  await banco("usuarios").insert({ nome: "Maria", email: "maria@exemplo.com" });
  const [, repetidas] = await banco.migrate.latest(opcoesBanco.migrations);
  assert.deepEqual(repetidas, []);
  assert.equal((await banco("usuarios").first()).nome, "Maria");
});
