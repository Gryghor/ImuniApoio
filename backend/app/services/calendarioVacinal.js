function normalizar(texto) {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// Soma anos e meses de calendário sem transbordar em datas como 31 de janeiro.
function somarIdade(data, idade) {
  const [, anos = "0", meses = "0", dias = "0"] = /^P(?:(\d+)A)?(?:(\d+)M)?(?:(\d+)D)?$/.exec(idade);
  const [ano, mes, dia] = data.split("-").map(Number);
  const destino = new Date(Date.UTC(ano + Number(anos), mes - 1 + Number(meses), 1));
  const ultimoDia = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0)).getUTCDate();
  destino.setUTCDate(Math.min(dia, ultimoDia) + Number(dias));
  return destino.toISOString().slice(0, 10);
}

function numeroDose(texto, total) {
  const valor = normalizar(texto);
  if (total === 1 && ["unica", "dose unica"].includes(valor)) return 1;
  const correspondencia = /^(?:d\s*|dose\s+)?([1-9]\d*)(?:\s*a)?(?:\s+dose)?$/.exec(valor);
  if (!correspondencia) return undefined;
  const numero = Number(correspondencia[1]);
  return numero <= total ? numero : undefined;
}

function limitesDaJanela(nascimento, dose) {
  const aniversario = new Date(`${somarIdade(nascimento, dose.idade_maxima_exclusiva)}T00:00:00Z`);
  aniversario.setUTCDate(aniversario.getUTCDate() - 1);
  const vespera = aniversario.toISOString().slice(0, 10);
  const limiteLiteral = dose.idade_maxima ? somarIdade(nascimento, dose.idade_maxima) : vespera;
  return { max: vespera < limiteLiteral ? vespera : limiteLiteral, margem: vespera > limiteLiteral ? vespera : limiteLiteral };
}

const leituraConfiavel = (registro) => registro.origem === "manual" || registro.leitura === "Legível";

function avaliarRegra(regra, estado, historicoConferido) {
  const { nascimento, avaliacao, registros } = estado;
  const base = { id: regra.codigo, vacina: regra.nome, secao: regra.secao };
  const revisar = (detalhe) => ({ ...base, situacao: "revisar", detalhe });
  const datas = new Map();

  for (const registro of registros.filter((item) => regra.apelidos.includes(normalizar(item.vacina)))) {
    const numero = numeroDose(registro.dose, regra.doses.length);
    if (!leituraConfiavel(registro) || !numero || !/^\d{4}-\d{2}-\d{2}$/.test(registro.dataAplicacao) || registro.dataAplicacao > avaliacao) {
      return revisar("Confirme a vacina, a dose e a data com a caderneta na unidade de saúde.");
    }
    if (datas.has(numero) && datas.get(numero) !== registro.dataAplicacao) return revisar("Há datas diferentes para a mesma dose.");
    datas.set(numero, registro.dataAplicacao);
  }

  for (const [indice, dose] of regra.doses.entries()) {
    const numero = indice + 1;
    const rotulo = regra.doses.length === 1 ? "Dose única" : `${numero}ª dose`;
    const data = datas.get(numero);
    const anterior = datas.get(indice);
    const ideal = somarIdade(nascimento, dose.idade_ideal);
    const min = somarIdade(nascimento, dose.idade_minima);
    const { max, margem } = limitesDaJanela(nascimento, dose);
    const dataIntervalo = dose.intervalo_rotina_dias && anterior ? somarIdade(anterior, `P${dose.intervalo_rotina_dias}D`) : min;
    const inicioRotina = dataIntervalo > min ? dataIntervalo : min;

    if (data) {
      if (data < inicioRotina || data > max || (dose.intervalo_rotina_dias && !anterior)) {
        return revisar(`${rotulo} com data ou intervalo diferente da rotina. A equipe deve confirmar como considerar esse registro.`);
      }
      continue;
    }

    if (datas.size > indice) return revisar(`${rotulo} sem registro correspondente, mas há uma dose posterior anotada.`);
    const prevista = inicioRotina > ideal ? inicioRotina : ideal;
    if (avaliacao < min) return { ...base, situacao: "aguardar", detalhe: `${rotulo} ainda não prevista pela idade de rotina.`, data: prevista };
    if (!historicoConferido) return revisar(`${rotulo} sem registro suficiente para determinar se está pendente.`);
    if (avaliacao > max) {
      if (avaliacao <= margem) return revisar(`${rotulo} próxima do limite de idade. Confirme a janela com a equipe da UBS.`);
      const detalhe = dose.orientacao_fora_da_janela ?? `${rotulo} sem registro dentro da janela de idade da rotina. A UBS pode avaliar situações especiais.`;
      return { ...base, situacao: "foraDaJanela", detalhe, data: max === margem ? max : undefined };
    }
    if (inicioRotina > max) return revisar(`${rotulo}: o intervalo de rotina ultrapassa o limite de idade. Leve a caderneta à UBS para avaliação.`);
    if (avaliacao < prevista) return { ...base, situacao: "aguardar", detalhe: `${rotulo} ainda não prevista pelo calendário de rotina.`, data: prevista };
    return { ...base, situacao: "pendente", detalhe: `${rotulo} sem registro e dentro da janela de rotina. Confirme a pendência na UBS.`, data: max === margem ? max : undefined };
  }

  return { ...base, situacao: "registrada", detalhe: "As doses da rotina aparecem no histórico revisado." };
}

export function avaliarCalendarioVacinal(calendario, pedido) {
  const { nascimento, avaliacao, cadernetaCompleta, registros } = pedido;
  if (!avaliacao.startsWith(`${calendario.ano}-`) || avaliacao >= somarIdade(nascimento, calendario.idade_maxima_exclusiva)) return null;
  const nomesConhecidos = new Set(calendario.apelidosConhecidos);
  const historicoConferido = cadernetaCompleta && registros.every((registro) => leituraConfiavel(registro) && nomesConhecidos.has(normalizar(registro.vacina)));
  return calendario.regras.map((regra) => avaliarRegra(regra, pedido, historicoConferido));
}
