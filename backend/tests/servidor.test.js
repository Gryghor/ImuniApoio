import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

function iniciar(contexto, porta) {
  const processo = spawn(process.execPath, ["app/servidor.js"], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    env: { ...process.env, PORT: String(porta), HOST: "127.0.0.1" },
    stdio: ["ignore", "pipe", "pipe"]
  });
  contexto.after(() => { if (processo.exitCode === null) processo.kill(); });
  return processo;
}

test("porta ocupada retorna mensagem clara sem consultar endereço nulo", { timeout: 10000 }, async (contexto) => {
  const ocupante = createServer();
  ocupante.listen(0, "127.0.0.1");
  await once(ocupante, "listening");
  contexto.after(() => new Promise((resolver) => ocupante.close(resolver)));
  const porta = ocupante.address().port;
  const processo = iniciar(contexto, porta);
  let erros = "";
  let saida = "";
  processo.stderr.on("data", (texto) => { erros += texto; });
  processo.stdout.on("data", (texto) => { saida += texto; });
  const [codigo] = await once(processo, "close");
  assert.equal(codigo, 1);
  assert.match(erros, new RegExp(`porta ${porta} já está em uso`));
  assert.doesNotMatch(erros, /TypeError|Cannot read properties/);
  assert.doesNotMatch(saida, /disponível na porta/);
});

test("servidor confirma inicialização somente após escutar e responde à saúde", { timeout: 10000 }, async (contexto) => {
  const processo = iniciar(contexto, 0);
  const porta = await new Promise((resolver, rejeitar) => {
    processo.once("error", rejeitar);
    processo.once("exit", (codigo) => rejeitar(new Error(`Servidor encerrou antes de iniciar: ${codigo}`)));
    let saida = "";
    processo.stdout.on("data", (texto) => {
      saida += texto;
      const resultado = /disponível na porta (\d+)/.exec(saida);
      if (resultado) resolver(Number(resultado[1]));
    });
  });
  const resposta = await fetch(`http://127.0.0.1:${porta}/saude`);
  assert.equal(resposta.status, 200);
  assert.equal((await resposta.json()).status, "ok");
});
