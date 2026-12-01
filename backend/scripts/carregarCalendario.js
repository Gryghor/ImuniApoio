import { readFile } from "node:fs/promises";
import { criarBanco } from "../app/db/conexao.js";
import { carregarCalendarioParaRevisao } from "../app/db/seedCalendario.js";

const [arquivo] = process.argv.slice(2);
if (!arquivo) throw new Error("Uso: npm run calendario:carregar -- seed.json");

const seed = JSON.parse((await readFile(arquivo, "utf8")).replace(/^\uFEFF/, ""));
const banco = criarBanco();
try {
  console.log(await carregarCalendarioParaRevisao(banco, seed));
} finally {
  await banco.destroy();
}
