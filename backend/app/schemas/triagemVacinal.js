import { dataValida } from "../core/datas.js";
import { situacoesLeitura } from "./leituraCartao.js";

const leiturasAceitas = ["Não conferido", ...situacoesLeitura];
const esquemaDataOpcional = { type: "string", pattern: "^(?:\\d{4}-\\d{2}-\\d{2})?$" };

export const esquemaPedidoTriagem = {
  type: "object", required: ["nascimento", "avaliacao", "registros", "cadernetaCompleta"],
  properties: {
    nascimento: { type: "string", format: "date" },
    avaliacao: { type: "string", format: "date" },
    cadernetaCompleta: { type: "boolean" },
    registros: { type: "array", items: {
      type: "object", required: ["vacina", "dose", "dataAplicacao"],
      properties: {
        vacina: { type: "string", minLength: 1, maxLength: 120 },
        dose: { type: "string", maxLength: 500 },
        dataAplicacao: esquemaDataOpcional,
        origem: { type: "string", enum: ["manual"] },
        leitura: { type: "string", enum: leiturasAceitas }
      }
    } }
  }
};

export const esquemaRespostaTriagem = {
  type: "object", required: ["fonte", "resultado", "cobertura", "ano"],
  properties: {
    fonte: { type: "string", format: "uri" },
    cobertura: { type: "string" },
    ano: { type: "integer" },
    resultado: { type: "array", nullable: true, items: {
      type: "object", required: ["id", "vacina", "secao", "situacao", "detalhe"],
      properties: {
        id: { type: "string" }, vacina: { type: "string" }, secao: { type: "integer" },
        situacao: { type: "string", enum: ["registrada", "pendente", "aguardar", "foraDaJanela", "revisar"] },
        detalhe: { type: "string" }, data: { type: "string", format: "date" }
      }
    } }
  }
};

export function validarPedidoTriagem(corpo) {
  if (!corpo || !dataValida(corpo.nascimento) || !dataValida(corpo.avaliacao) || corpo.avaliacao < corpo.nascimento) {
    return "Informe datas válidas de nascimento e avaliação, em ordem cronológica.";
  }
  const { nascimento, avaliacao, registros, cadernetaCompleta } = corpo;
  if (!Array.isArray(registros) || typeof cadernetaCompleta !== "boolean") return "Informe os registros e a confirmação da conferência da caderneta.";

  const aplicacoes = [];
  for (const [indice, registro] of registros.entries()) {
    if (!registro || typeof registro.vacina !== "string" || !registro.vacina.trim() || registro.vacina.length > 120 ||
      typeof registro.dose !== "string" || registro.dose.length > 500 ||
      (registro.dataAplicacao !== "" && !dataValida(registro.dataAplicacao))) return `A aplicação ${indice + 1} tem dados inválidos.`;

    const { vacina, dose, dataAplicacao, origem, leitura } = registro;
    const campos = { vacina: vacina.trim(), dose: dose.trim(), dataAplicacao };
    if (origem === "manual" && campos.dose && dataAplicacao && leitura === undefined) aplicacoes.push({ ...campos, origem });
    else if (origem === undefined && leiturasAceitas.includes(leitura)) aplicacoes.push({ ...campos, leitura });
    else return `Informe a origem ou a situação de leitura da aplicação ${indice + 1}.`;
  }
  return { nascimento, avaliacao, registros: aplicacoes, cadernetaCompleta };
}
