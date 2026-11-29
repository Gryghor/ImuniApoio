import { Router } from "express";
import { validarFotos } from "../../schemas/leituraCartao.js";

export function criarRotasAtendimentos(lerCartao) {
  const roteador = Router();
  roteador.post("/leitura-cartao", async (requisicao, resposta) => {
    resposta.set("Cache-Control", "no-store");
    const fotos = validarFotos(requisicao.body);
    const cancelamento = new AbortController();
    const cancelar = () => { if (!resposta.writableEnded) cancelamento.abort(); };
    resposta.on("close", cancelar);
    try {
      const resultado = await lerCartao(fotos, cancelamento.signal);
      if (!cancelamento.signal.aborted) resposta.json(resultado);
    } finally { resposta.off("close", cancelar); }
  });
  return roteador;
}
