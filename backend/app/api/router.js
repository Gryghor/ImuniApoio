import { Router } from "express";
import { roteadorAutenticacao } from "./routes/auth.js";
import { criarRotasUsuarios } from "./routes/usuarios.js";
import { criarRotasAtendimentos } from "./routes/atendimentos.js";

export function criarRoteadorApi(banco, lerCartao) {
  const roteador = Router();
  roteador.use("/auth", roteadorAutenticacao);
  roteador.use("/usuarios", criarRotasUsuarios(banco));
  roteador.use("/atendimentos", criarRotasAtendimentos(banco, lerCartao));
  return roteador;
}
