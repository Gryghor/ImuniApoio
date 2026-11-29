import knex from "knex";
import { fileURLToPath } from "node:url";
import { configuracoes } from "../core/config.js";

export const opcoesBanco = {
  client: "pg",
  connection: configuracoes.databaseUrl,
  pool: { min: 0, max: 10 },
  acquireConnectionTimeout: 10000,
  migrations: {
    directory: fileURLToPath(new URL("../../migrations", import.meta.url)),
    loadExtensions: [".js"]
  }
};

export function criarBanco() {
  return knex(opcoesBanco);
}
