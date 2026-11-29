export const esquemaUsuario = {
  type: "object",
  required: ["id", "nome", "email"],
  properties: {
    id: { type: "integer" },
    nome: { type: "string", maxLength: 120 },
    email: { type: "string", maxLength: 255 }
  },
  additionalProperties: false
};

export function apresentarUsuario(usuario) {
  if (!Number.isInteger(usuario.id) || typeof usuario.nome !== "string" || typeof usuario.email !== "string") {
    throw new Error("O registro de usuário não corresponde ao contrato da API.");
  }
  return { id: usuario.id, nome: usuario.nome, email: usuario.email };
}
