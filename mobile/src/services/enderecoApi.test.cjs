const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const ts = require("typescript");
const fonte = readFileSync(join(__dirname, "enderecoApi.ts"), "utf8");
const codigo = ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const modulo = { exports: {} };
new Function("exports", "module", codigo)(modulo.exports, modulo);
const { resolverEnderecoApi, mensagemFalhaConexao } = modulo.exports;
const configuracao = { desenvolvimento: true, plataforma: "android", hostExpo: "10.87.20.70:8084" };

test("celular usa o computador do Expo, preservando a porta da API", () => {
  for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
    assert.equal(resolverEnderecoApi({ ...configuracao, enderecoConfigurado: `http://${host}:8001` }), "http://10.87.20.70:8001");
  }
  assert.equal(resolverEnderecoApi(configuracao), "http://10.87.20.70:8001");
  assert.equal(resolverEnderecoApi({ ...configuracao, enderecoConfigurado: "http://localhost:9000" }), "http://10.87.20.70:9000");
});

test("URL explícita de rede ou produção prevalece sobre o endereço do Expo", () => {
  assert.equal(resolverEnderecoApi({ ...configuracao, enderecoConfigurado: "https://api.example.com/" }), "https://api.example.com");
  assert.equal(resolverEnderecoApi({ ...configuracao, enderecoConfigurado: "http://192.168.1.10:8001" }), "http://192.168.1.10:8001");
  assert.equal(resolverEnderecoApi({ ...configuracao, plataforma: "web", enderecoConfigurado: "http://localhost:8001" }), "http://localhost:8001");
});

test("sem computador acessível, mostra instrução em vez de usar localhost no celular", () => {
  assert.throws(() => resolverEnderecoApi({ ...configuracao, hostExpo: undefined }), /IP do computador/);
  assert.throws(() => resolverEnderecoApi({ ...configuracao, hostExpo: "localhost:8084" }), /IP do computador/);
  assert.throws(() => resolverEnderecoApi({ ...configuracao, desenvolvimento: false }), /servidor no celular|não foi configurado/);
  assert.throws(() => resolverEnderecoApi({ ...configuracao, enderecoConfigurado: "file:///teste" }), /HTTP ou HTTPS/);
});

test("erro Android de conexão é traduzido sem esconder mensagens de serviço", () => {
  const erro = new Error("fetch failed: java.net.ConnectException: Failed to connect to localhost/127.0.0.1:8000");
  assert.match(mensagemFalhaConexao(erro, "http://10.87.20.70:8001").message, /mesma rede/);
  const configuracao = new Error("A leitura automática ainda não foi configurada no servidor.");
  assert.equal(mensagemFalhaConexao(configuracao, "http://10.87.20.70:8001"), configuracao);
});
