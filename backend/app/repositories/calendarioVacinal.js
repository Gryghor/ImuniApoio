export async function buscarCalendarioPublicado(banco, ano) {
  const publicados = () => banco("calendarios_vacinais").where({ publicado: true }).orderBy("ano", "desc").orderBy("versao", "desc");
  const calendario = await publicados().where({ ano }).first() ?? await publicados().first();
  if (!calendario) return null;

  const { versao } = calendario;
  const [registros, doses] = await Promise.all([
    banco("vacinas_calendario").select("codigo", "nome", "secao", "avaliavel", "apelidos").where({ versao }).orderBy("secao").orderBy("codigo"),
    banco("doses_calendario").where({ versao }).orderBy("numero")
  ]);
  const vacinas = registros.map((vacina) => ({
    ...vacina,
    apelidos: typeof vacina.apelidos === "string" ? JSON.parse(vacina.apelidos) : vacina.apelidos
  }));
  const regras = vacinas.filter((vacina) => vacina.avaliavel).map((vacina) => ({
    ...vacina,
    doses: doses.filter((dose) => dose.codigo_vacina === vacina.codigo)
  }));
  if (!regras.length || regras.some((regra) => !regra.doses.length)) return null;

  return { ...calendario, regras, apelidosConhecidos: vacinas.flatMap((vacina) => vacina.apelidos) };
}
