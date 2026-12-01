import { readFile } from "node:fs/promises";

export async function up(banco) {
  await banco.schema.createTable("calendarios_vacinais", (tabela) => {
    tabela.string("versao", 90).primary();
    tabela.integer("ano").notNullable();
    tabela.text("fonte").notNullable();
    tabela.text("cobertura");
    tabela.string("idade_maxima_exclusiva", 24);
    tabela.boolean("publicado").notNullable().defaultTo(false);
    tabela.jsonb("metadados");
    tabela.index(["publicado", "ano"]);
  });
  await banco.schema.createTable("vacinas_calendario", (tabela) => {
    tabela.string("versao", 90).notNullable().references("versao").inTable("calendarios_vacinais");
    tabela.string("codigo", 40).notNullable();
    tabela.string("nome", 200).notNullable();
    tabela.integer("secao");
    tabela.string("paginas", 40);
    tabela.jsonb("apelidos").notNullable();
    tabela.boolean("avaliavel").notNullable().defaultTo(false);
    tabela.jsonb("dados_origem");
    tabela.primary(["versao", "codigo"]);
  });
  await banco.schema.createTable("doses_calendario", (tabela) => {
    tabela.string("versao", 90).notNullable();
    tabela.string("codigo_vacina", 40).notNullable();
    tabela.integer("numero").notNullable();
    tabela.string("idade_ideal", 24).notNullable();
    tabela.string("idade_minima", 24).notNullable();
    tabela.string("idade_maxima", 24);
    tabela.string("idade_maxima_exclusiva", 24).notNullable();
    tabela.integer("intervalo_rotina_dias");
    tabela.text("orientacao_fora_da_janela");
    tabela.primary(["versao", "codigo_vacina", "numero"]);
    tabela.foreign(["versao", "codigo_vacina"]).references(["versao", "codigo"]).inTable("vacinas_calendario");
  });

  const dados = JSON.parse(await readFile(new URL("./dados/2026-rotina-verificada.json", import.meta.url), "utf8"));
  const { versao } = dados.calendario;
  await banco("calendarios_vacinais").insert(dados.calendario);
  await banco("vacinas_calendario").insert(dados.vacinas.map(({ doses, apelidos, ...vacina }) => ({
    avaliavel: false, secao: null, ...vacina, versao, apelidos: banco.raw("?::jsonb", [JSON.stringify(apelidos)])
  })));
  await banco("doses_calendario").insert(dados.vacinas.flatMap(({ codigo, doses = [] }) => doses.map((dose, indice) => ({
    ...dose, versao, codigo_vacina: codigo, numero: indice + 1
  }))));
}

export async function down(banco) {
  await banco.schema.dropTable("doses_calendario");
  await banco.schema.dropTable("vacinas_calendario");
  await banco.schema.dropTable("calendarios_vacinais");
}
