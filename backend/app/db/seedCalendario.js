import { createHash } from "node:crypto";

export function converterCalendario(documento, ano) {
  if (!Number.isInteger(ano) || ano < 1900 || ano > 9999 || typeof documento?.meta?.fonte !== "string" ||
    !Array.isArray(documento.vacinas) || !documento.vacinas.length) throw new Error("O calendário deve informar o ano, a fonte e as vacinas.");

  const { vacinas, ...metadados } = documento;
  const hash = createHash("sha256").update(JSON.stringify({ ...metadados, vacinas })).digest("hex");
  const codigos = new Set();
  const registros = vacinas.map((vacina) => {
    if (!vacina || typeof vacina.id !== "string" || !/^[A-Za-z0-9_]{1,40}$/.test(vacina.id) || codigos.has(vacina.id) ||
      typeof vacina.nome !== "string" || !vacina.nome.trim() || vacina.nome.length > 200) {
      throw new Error("Cada vacina precisa de um código único e de um nome.");
    }
    codigos.add(vacina.id);
    return {
      codigo: vacina.id,
      nome: vacina.nome.trim(),
      secao: Number.isInteger(vacina.topico) ? vacina.topico : null,
      paginas: vacina.pag == null ? null : String(vacina.pag),
      apelidos: [],
      avaliavel: false,
      dados_origem: vacina
    };
  });

  return {
    calendario: { versao: `${ano}-importado-${hash}`, ano, fonte: metadados.meta.fonte, publicado: false, metadados },
    vacinas: registros
  };
}

export async function carregarCalendarioParaRevisao(banco, seed) {
  if (seed?.calendario?.publicado !== false || !Array.isArray(seed.vacinas)) throw new Error("Use um seed de calendário para revisão.");
  const { calendario, vacinas } = converterCalendario({ ...seed.calendario.metadados, vacinas: seed.vacinas.map((vacina) => vacina.dados_origem) }, seed.calendario.ano);
  if (calendario.versao !== seed.calendario.versao) throw new Error("O conteúdo do seed mudou. Gere o arquivo novamente a partir do JSON de origem.");

  return banco.transaction(async (transacao) => {
    const existente = await transacao("calendarios_vacinais").where({ versao: calendario.versao }).first("versao");
    if (existente) return { versao: calendario.versao, inserido: false, vacinas: vacinas.length };

    const jsonb = (valor) => transacao.raw("?::jsonb", [JSON.stringify(valor)]);
    const inseridas = await transacao("calendarios_vacinais").insert({ ...calendario, metadados: jsonb(calendario.metadados) })
      .onConflict("versao").ignore().returning("versao");
    if (!inseridas.length) return { versao: calendario.versao, inserido: false, vacinas: vacinas.length };

    await transacao("vacinas_calendario").insert(vacinas.map((vacina) => ({ ...vacina, versao: calendario.versao, apelidos: jsonb(vacina.apelidos), dados_origem: jsonb(vacina.dados_origem) })));
    return { versao: calendario.versao, inserido: true, vacinas: vacinas.length };
  });
}
