import { Router } from "express";

export const roteadorAutenticacao = Router();
roteadorAutenticacao.post("/login", (_requisicao, resposta) => {
  resposta.json({ mensagem: "Fluxo de autenticação ainda não configurado." });
});
