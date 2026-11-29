import { esquemaUsuario } from "../schemas/usuario.js";
import { esquemaLeitura } from "../schemas/leituraCartao.js";

const retorno = (schema) => ({ description: "Resposta obtida com sucesso", content: { "application/json": { schema } } });

export function criarDocumentacao(configuracoes) {
  return {
    openapi: "3.0.3",
    info: { title: configuracoes.appNome, version: "1.0.0" },
    paths: {
      "/api/atendimentos/leitura-cartao": { post: {
        tags: ["Atendimentos"], summary: "Lê fotos do cartão e retorna aplicações para revisão",
        description: "Envia de 1 a 10 fotos PNG/JPEG à Maritaca AI. Máximo de 5 MB por imagem e 15 MB no total. A chave fica somente no backend. Não persiste fotos nem resultados.",
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["fotos"], properties: { fotos: { type: "array", minItems: 1, maxItems: 10, items: { type: "object", required: ["dados"], properties: { dados: { type: "string", description: "data:image/jpeg;base64,... ou data:image/png;base64,..." } } } } } } } } },
        responses: { 200: retorno(esquemaLeitura), 413: { description: "Imagens excedem o limite" }, 422: { description: "Fotos inválidas ou ausentes" }, 429: { description: "Limite do serviço atingido" }, 502: { description: "Falha na leitura ou resposta inválida" }, 503: { description: "Serviço não configurado ou sem autorização" }, 504: { description: "Tempo de leitura excedido" } }
      } },
      "/saude": { get: { tags: ["Sistema"], responses: { 200: retorno({ type: "object", properties: { status: { type: "string" }, ambiente: { type: "string" } } }) } } },
      "/api/usuarios": { get: { tags: ["Usuários"], responses: { 200: retorno({ type: "array", items: { $ref: "#/components/schemas/UsuarioResposta" } }), 500: { description: "Não foi possível consultar o banco" } } } },
      "/api/auth/login": { post: { tags: ["Autenticação"], description: "Rota provisória. Ainda não autentica usuários nem emite tokens.", responses: { 200: retorno({ type: "object", properties: { mensagem: { type: "string" } } }) } } }
    },
    components: { schemas: { UsuarioResposta: esquemaUsuario } }
  };
}
