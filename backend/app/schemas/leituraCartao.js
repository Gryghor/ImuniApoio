export const limitesFotos = { quantidade: 10, porFoto: 5 * 1024 * 1024, total: 15 * 1024 * 1024 };
export const situacoesLeitura = ["Legível", "Parcial", "Ilegível"];
export const esquemaLeitura = {
  type: "object", additionalProperties: false,
  required: ["registros"],
  properties: {
    registros: { type: "array", items: {
      type: "object", additionalProperties: false,
      required: ["vacina", "dose", "dataAplicacao", "leitura", "observacao"],
      properties: {
        vacina: { type: "string" }, dose: { type: "string" }, dataAplicacao: { type: "string" },
        leitura: { type: "string", enum: situacoesLeitura }, observacao: { type: "string" }
      }
    } }
  }
};

export class ErroLeitura extends Error {
  constructor(mensagem, status = 422) { super(mensagem); this.status = status; }
}

export function validarFotos(corpo) {
  if (!corpo || !Array.isArray(corpo.fotos) || !corpo.fotos.length) throw new ErroLeitura("Adicione pelo menos uma foto do cartão.");
  if (corpo.fotos.length > limitesFotos.quantidade) throw new ErroLeitura("Envie no máximo 10 fotos por leitura.");
  let total = 0;
  return corpo.fotos.map((foto, indice) => {
    const partes = typeof foto?.dados === "string" && /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/]+={0,2})$/.exec(foto.dados);
    if (!partes || partes[2].length % 4 !== 0) throw new ErroLeitura(`Foto ${indice + 1}: envie uma imagem PNG ou JPEG válida.`);
    const tamanho = partes[2].length / 4 * 3 - (partes[2].endsWith("==") ? 2 : partes[2].endsWith("=") ? 1 : 0);
    total += tamanho;
    if (tamanho > limitesFotos.porFoto || total > limitesFotos.total) throw new ErroLeitura("As fotos excedem o limite de 5 MB por imagem ou 15 MB no total.", 413);
    const arquivo = Buffer.from(partes[2], "base64");
    const assinaturaValida = partes[1] === "image/png" ? arquivo.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) : arquivo[0] === 255 && arquivo[1] === 216 && arquivo[2] === 255;
    if (!assinaturaValida || arquivo.toString("base64") !== partes[2]) throw new ErroLeitura(`Foto ${indice + 1}: conteúdo de imagem inválido.`);
    return { dados: foto.dados };
  });
}

function dataValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T12:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor && valor >= "1900-01-01";
}

export function validarResultado(resultado) {
  if (!resultado || !Array.isArray(resultado.registros) || resultado.registros.length > 300) throw new ErroLeitura("O serviço de leitura retornou dados inválidos. Tente novamente.", 502);
  return resultado.registros.map((registro) => {
    if (!registro || ["vacina", "dose", "dataAplicacao", "leitura", "observacao"].some((campo) => typeof registro[campo] !== "string") || !situacoesLeitura.includes(registro.leitura) || registro.vacina.length > 120 || registro.dose.length > 120 || registro.observacao.length > 1500 || registro.dataAplicacao.length > 50) {
      throw new ErroLeitura("O serviço de leitura retornou uma aplicação inválida. Tente novamente.", 502);
    }
    let { vacina, dose, dataAplicacao, leitura, observacao } = registro;
    vacina = vacina.trim(); dose = dose.trim(); dataAplicacao = dataAplicacao.trim(); observacao = observacao.trim();
    if (dataAplicacao && !dataValida(dataAplicacao)) {
      observacao = [observacao, `Data lida sem confirmação: ${dataAplicacao}.`].filter(Boolean).join(" ");
      dataAplicacao = "";
      if (leitura === "Legível") leitura = "Parcial";
    }
    if (!vacina || !dose || !dataAplicacao) {
      if (leitura === "Legível") leitura = "Parcial";
    }
    return { vacina: vacina || "Não identificada", dose, dataAplicacao, leitura, observacao };
  });
}
