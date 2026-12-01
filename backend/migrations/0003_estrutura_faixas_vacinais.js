async function converterAnos(banco, tabela, chaves, campos, de, para) {
  const registros = await banco(tabela).select(...chaves, ...campos);
  for (const registro of registros) {
    const filtro = Object.fromEntries(chaves.map((chave) => [chave, registro[chave]]));
    const alteracoes = Object.fromEntries(campos
      .filter((campo) => registro[campo]?.includes(de))
      .map((campo) => [campo, registro[campo].replace(de, para)]));
    if (Object.keys(alteracoes).length) await banco(tabela).where(filtro).update(alteracoes);
  }
}

async function converterFormato(banco, de, para) {
  await converterAnos(banco, "calendarios_vacinais", ["versao"], ["idade_maxima_exclusiva"], de, para);
  await converterAnos(banco, "doses_calendario", ["versao", "codigo_vacina", "numero"],
    ["idade_ideal", "idade_minima", "idade_maxima", "idade_maxima_exclusiva"], de, para);
}

export async function up(banco) {
  await converterFormato(banco, "Y", "A");

  await banco.schema.createTable("faixas_alternativas_vacinais", (tabela) => {
    tabela.string("versao", 90).notNullable();
    tabela.string("codigo_vacina", 40).notNullable();
    tabela.string("codigo", 40).notNullable();
    tabela.integer("numero_dose");
    tabela.string("rotulo", 200).notNullable();
    tabela.string("idade_inicio_faixa", 24).notNullable();
    tabela.string("idade_fim_faixa", 24);
    tabela.boolean("fim_inclusivo").notNullable();
    tabela.integer("intervalo_minimo_dias");
    tabela.text("criterios").notNullable();
    tabela.boolean("contabiliza_no_esquema").notNullable();
    tabela.boolean("requer_avaliacao_profissional").notNullable();
    tabela.text("fonte").notNullable();
    tabela.primary(["versao", "codigo_vacina", "codigo"]);
    tabela.foreign(["versao", "codigo_vacina"], "faixas_alternativas_vacina_fk")
      .references(["versao", "codigo"]).inTable("vacinas_calendario");
    tabela.foreign(["versao", "codigo_vacina", "numero_dose"], "faixas_alternativas_dose_fk")
      .references(["versao", "codigo_vacina", "numero"]).inTable("doses_calendario");
    tabela.check("not contabiliza_no_esquema or numero_dose is not null", [], "faixas_alternativas_dose_contabilizada");
    tabela.check("idade_fim_faixa is not null or not fim_inclusivo", [], "faixas_alternativas_fim_inclusivo");
    tabela.check("intervalo_minimo_dias is null or intervalo_minimo_dias > 0", [], "faixas_alternativas_intervalo_minimo");
  });
}

export async function down(banco) {
  const faixa = await banco("faixas_alternativas_vacinais").first("codigo");
  if (faixa) throw new Error("A reversão apagaria faixas alternativas cadastradas.");
  await banco.schema.dropTable("faixas_alternativas_vacinais");
  await converterFormato(banco, "A", "Y");
}
