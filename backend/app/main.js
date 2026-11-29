import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { configuracoes } from "./core/config.js";
import { criarRoteadorApi } from "./api/router.js";
import { criarDocumentacao } from "./api/documentacao.js";
import { criarLeitorCartao } from "./services/leituraCartao.js";
import { ErroLeitura } from "./schemas/leituraCartao.js";

export function criarAplicacao({ banco, configuracao = configuracoes, registrarErro = console.error, requisitarMaritaca = fetch }) {
  const aplicacao = express();
  aplicacao.disable("x-powered-by");
  aplicacao.use(cors({ origin: configuracao.origensCors, credentials: true }));
  aplicacao.use("/api/atendimentos/leitura-cartao", express.json({ limit: "21mb" }));
  aplicacao.use(express.json({ limit: "1mb" }));
  aplicacao.get("/saude", (_requisicao, resposta) => {
    resposta.json({ status: "ok", ambiente: configuracao.appAmbiente });
  });
  aplicacao.use("/api", criarRoteadorApi(banco, criarLeitorCartao(configuracao, requisitarMaritaca)));
  const documentacao = criarDocumentacao(configuracao);
  aplicacao.get("/openapi.json", (_requisicao, resposta) => resposta.json(documentacao));
  aplicacao.use("/docs", swaggerUi.serve, swaggerUi.setup(documentacao));
  aplicacao.use((_requisicao, resposta) => resposta.status(404).json({ detail: "Rota não encontrada." }));
  aplicacao.use((erro, _requisicao, resposta, _proximo) => {
    if (erro instanceof ErroLeitura) return resposta.status(erro.status).json({ detail: erro.message });
    if (erro.type === "entity.parse.failed") return resposta.status(400).json({ detail: "O corpo da requisição deve conter JSON válido." });
    if (erro.type === "entity.too.large") return resposta.status(413).json({ detail: "O corpo da requisição excede o limite permitido." });
    registrarErro("Falha ao processar a requisição:", erro);
    resposta.status(500).json({ detail: "Não foi possível processar a solicitação." });
  });
  return aplicacao;
}
