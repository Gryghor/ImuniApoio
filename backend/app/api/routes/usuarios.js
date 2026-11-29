import { Router } from "express";
import { listarUsuarios } from "../../services/usuario.js";

export function criarRotasUsuarios(banco) {
  const roteador = Router();
  roteador.get("/", async (_requisicao, resposta) => {
    resposta.json(await listarUsuarios(banco));
  });
  return roteador;
}
