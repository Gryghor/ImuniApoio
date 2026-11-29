import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Compartilhamento from "expo-sharing";
import { gerarCsv, type EstadoAtendimento } from "./fluxo";

export async function exportarTranscricao(estado: EstadoAtendimento): Promise<void> {
  const conteudo = gerarCsv(estado);
  const nome = "imuniapoio_transcricao.csv";

  if (Platform.OS === "web") {
    const endereco = URL.createObjectURL(new Blob([conteudo], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = endereco;
    link.download = nome;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(endereco), 1000);
    return;
  }

  if (!(await Compartilhamento.isAvailableAsync())) {
    throw new Error("O compartilhamento de arquivos não está disponível neste dispositivo.");
  }
  const arquivo = new File(Paths.cache, nome);
  try {
    arquivo.create({ overwrite: true });
    arquivo.write(conteudo);
    await Compartilhamento.shareAsync(arquivo.uri, { mimeType: "text/csv", UTI: "public.comma-separated-values-text", dialogTitle: "Exportar transcrição" });
  } finally {
    if (arquivo.exists) arquivo.delete();
  }
}
