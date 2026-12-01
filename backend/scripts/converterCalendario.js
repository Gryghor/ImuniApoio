import { readFile, writeFile } from "node:fs/promises";
import { converterCalendario } from "../app/db/seedCalendario.js";

const [ano, origem, destino] = process.argv.slice(2);
if (!ano || !origem || !destino) throw new Error("Uso: npm run calendario:converter -- ANO origem.json destino.json");

const documento = JSON.parse((await readFile(origem, "utf8")).replace(/^\uFEFF/, ""));
const seed = converterCalendario(documento, Number(ano));
await writeFile(destino, `${JSON.stringify(seed, null, 2)}\n`, { flag: "wx" });
