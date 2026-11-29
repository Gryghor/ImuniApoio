import { criarAplicacao } from "./main.js";
import { criarBanco } from "./db/conexao.js";
import { configuracoes } from "./core/config.js";
import { createServer } from "node:http";

const banco = criarBanco();
const servidor = createServer(criarAplicacao({ banco }));
servidor.once("listening", () => {
  const endereco = servidor.address();
  if (endereco && typeof endereco === "object") console.log(`${configuracoes.appNome} disponível na porta ${endereco.port}.`);
});

servidor.on("error", async (erro) => {
  const mensagem = erro.code === "EADDRINUSE"
    ? `A porta ${configuracoes.porta} já está em uso. Verifique se a API já está aberta em outro terminal ou configure outra porta no backend e no mobile.`
    : erro.message;
  console.error("Não foi possível iniciar a API:", mensagem);
  process.exitCode = 1;
  await banco.destroy();
});

servidor.listen(configuracoes.porta, configuracoes.host);

let encerrando = false;
function encerrar() {
  if (encerrando) return;
  encerrando = true;
  const limite = setTimeout(() => process.exit(1), 10000);
  limite.unref();
  servidor.close(async () => {
    try { await banco.destroy(); }
    finally { clearTimeout(limite); }
  });
}
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
