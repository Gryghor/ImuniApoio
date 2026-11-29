import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const arquivoAmbiente = fileURLToPath(new URL("../../.env", import.meta.url));
if (existsSync(arquivoAmbiente)) process.loadEnvFile(arquivoAmbiente);

export function lerConfiguracoes(ambiente = process.env) {
  const porta = Number(ambiente.PORT ?? 8001);
  if (!Number.isInteger(porta) || porta < 0 || porta > 65535) throw new Error("PORT deve ser uma porta válida.");
  return {
    appNome: ambiente.APP_NOME ?? "ImuniApoio API",
    appAmbiente: ambiente.APP_AMBIENTE ?? "desenvolvimento",
    porta,
    host: ambiente.HOST ?? "0.0.0.0",
    maritacaChave: ambiente.MARITACA_API_KEY ?? "",
    maritacaModelo: ambiente.MARITACA_MODEL ?? "sabiazinho-4",
    databaseUrl: (ambiente.DATABASE_URL ?? "postgresql://imunize:imunize_local@localhost:5432/imunize_apoio").replace(/^postgresql\+psycopg:/, "postgresql:"),
    origensCors: (ambiente.API_CORS_ORIGINS ?? "http://localhost:8081,http://localhost:8083,http://localhost:8084,http://localhost:19006").split(",").map((origem) => origem.trim()).filter(Boolean)
  };
}

export const configuracoes = lerConfiguracoes();
