import { Router } from "express";
import { validarFotos } from "../../schemas/leituraCartao.js";
import { validarPedidoTriagem } from "../../schemas/triagemVacinal.js";
import { buscarCalendarioPublicado } from "../../repositories/calendarioVacinal.js";
import { avaliarCalendarioVacinal } from "../../services/calendarioVacinal.js";

export function criarRotasAtendimentos(banco, lerCartao) {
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
  roteador.post("/triagem-vacinal", async (requisicao, resposta) => {
    resposta.set("Cache-Control", "no-store");
    const pedido = validarPedidoTriagem(requisicao.body);
    if (typeof pedido === "string") return resposta.status(422).json({ detail: pedido });

    const calendario = await buscarCalendarioPublicado(banco, Number(pedido.avaliacao.slice(0, 4)));
    if (!calendario) return resposta.status(503).json({ detail: "Nenhum calendário vacinal revisado está disponível para triagem." });

    const { fonte, cobertura, ano } = calendario;
    resposta.json({ resultado: avaliarCalendarioVacinal(calendario, pedido), fonte, cobertura, ano });
  });
  return roteador;
}
