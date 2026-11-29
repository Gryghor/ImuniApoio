import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { lerCartao } from "@/services/api";
import type { FotoCartao } from "./fluxo";

export async function processarCartao(fotos: FotoCartao[], sinal: AbortSignal) {
  if (!fotos.length || fotos.length > 10) throw new Error("Adicione de 1 a 10 fotos para ler o cartão.");
  const imagens: { dados: string }[] = [];
  let tamanhoTotal = 0;
  for (const foto of fotos) {
    if (sinal.aborted) throw new Error("A leitura foi cancelada.");
    const contexto = ImageManipulator.manipulate(foto.uri);
    try {
      const original = await contexto.renderAsync();
      const { width, height } = original;
      original.release();
      if (Math.max(width, height) > 2400) contexto.resize(width >= height ? { width: 2400 } : { height: 2400 });
      const imagem = await contexto.renderAsync();
      try {
        const resultado = await imagem.saveAsync({ format: SaveFormat.JPEG, compress: 0.92, base64: true });
        if (!resultado.base64) throw new Error("Não foi possível preparar uma das fotos para leitura.");
        const tamanho = resultado.base64.length * 3 / 4;
        tamanhoTotal += tamanho;
        if (tamanho > 5 * 1024 * 1024 || tamanhoTotal > 15 * 1024 * 1024) throw new Error("As fotos são muito grandes. Recorte as áreas do cartão ou envie menos imagens por vez.");
        imagens.push({ dados: `data:image/jpeg;base64,${resultado.base64}` });
      } finally { imagem.release(); }
    } finally { contexto.release(); }
  }
  return lerCartao(imagens, sinal);
}
