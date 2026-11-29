export function buscarUsuarios(banco) {
  return banco("usuarios").select("id", "nome", "email").orderBy("id");
}
