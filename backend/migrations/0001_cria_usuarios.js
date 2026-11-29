export async function up(banco) {
  if (await banco.schema.hasTable("usuarios")) {
    // Reconhece a migração anterior sem recriar a tabela nem apagar seus dados.
    const temAlembic = await banco.schema.hasTable("alembic_version");
    const revisao = temAlembic ? await banco("alembic_version").select("version_num") : [];
    if (revisao.length !== 1 || revisao[0].version_num !== "0001_cria_usuarios") {
      throw new Error("A tabela usuarios já existe sem a versão Alembic conhecida. Revise o esquema antes de migrar.");
    }
    const colunas = await banco("usuarios").columnInfo();
    if (colunas.id?.type !== "integer" || colunas.nome?.type !== "character varying" || Number(colunas.nome.maxLength) !== 120 || colunas.email?.type !== "character varying" || Number(colunas.email.maxLength) !== 255 || ["id", "nome", "email"].some((coluna) => colunas[coluna]?.nullable !== false)) {
      throw new Error("O esquema de usuarios não corresponde à migração anterior.");
    }
    return;
  }
  await banco.schema.createTable("usuarios", (tabela) => {
    tabela.increments("id").primary();
    tabela.string("nome", 120).notNullable();
    tabela.string("email", 255).notNullable().unique();
    tabela.index("email", "ix_usuarios_email");
  });
}

export async function down() {
  throw new Error("A migração inicial não é revertida automaticamente para preservar usuários existentes. A reversão exige uma migração explícita.");
}
