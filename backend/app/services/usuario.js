import { buscarUsuarios } from "../repositories/usuario.js";
import { apresentarUsuario } from "../schemas/usuario.js";

export async function listarUsuarios(banco) {
  return (await buscarUsuarios(banco)).map(apresentarUsuario);
}
