import { useRef, useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, View, type GestureResponderEvent } from "react-native";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";
import { Check, RotateCcw, RotateCw, X, type LucideIcon } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Texto } from "@/components/ui/Tipografia";
import type { Tema } from "@/constants/tema";
import { useEstilosTema } from "@/stores/tema";

type Recorte = { x: number; y: number; largura: number; altura: number };
const inteiro: Recorte = { x: 0, y: 0, largura: 1, altura: 1 };
const limitar = (valor: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, valor));

function Acao({ titulo, icone: Icone, aoPressionar, desabilitado, principal = false }: {
  titulo: string; icone: LucideIcon; aoPressionar: () => void; desabilitado: boolean; principal?: boolean;
}) {
  const { tema, estilos } = useEstilosTema(criarEstilos);
  return <Pressable accessibilityRole="button" accessibilityLabel={titulo} accessibilityState={{ disabled: desabilitado }}
    disabled={desabilitado} onPress={aoPressionar} style={({ pressed }) => [estilos.acao, principal && estilos.principal, pressed && estilos.pressionado, desabilitado && estilos.desabilitado]}>
    <Icone size={tema.icones.pequeno} color={principal ? tema.cores.sobreAcao : tema.cores.marca} />
    <Texto style={[estilos.textoAcao, principal && estilos.sobreAcao]}>{titulo}</Texto>
  </Pressable>;
}

function Canto({ direita, inferior, recorte, largura, altura, aoMudar, desabilitado }: {
  direita: boolean; inferior: boolean; recorte: Recorte; largura: number; altura: number; aoMudar: (recorte: Recorte) => void; desabilitado: boolean;
}) {
  const { estilos } = useEstilosTema(criarEstilos);
  const inicio = useRef({ x: 0, y: 0, recorte });
  function ajustar(dx: number, dy: number, base = inicio.current.recorte) {
    const x = direita ? base.x : limitar(base.x + dx, 0, base.x + base.largura - 0.1);
    const y = inferior ? base.y : limitar(base.y + dy, 0, base.y + base.altura - 0.1);
    const fimX = direita ? limitar(base.x + base.largura + dx, x + 0.1, 1) : base.x + base.largura;
    const fimY = inferior ? limitar(base.y + base.altura + dy, y + 0.1, 1) : base.y + base.altura;
    aoMudar({ x, y, largura: fimX - x, altura: fimY - y });
  }
  function mover(evento: GestureResponderEvent) {
    ajustar((evento.nativeEvent.pageX - inicio.current.x) / largura, (evento.nativeEvent.pageY - inicio.current.y) / altura);
  }
  return <View accessible accessibilityRole="adjustable" accessibilityLabel={`Canto ${inferior ? "inferior" : "superior"} ${direita ? "direito" : "esquerdo"} do recorte`}
    accessibilityHint="Arraste para ajustar o recorte. As ações de aumentar e diminuir também ajustam este canto."
    accessibilityActions={[{ name: "increment", label: "Ampliar recorte" }, { name: "decrement", label: "Reduzir recorte" }]}
    onAccessibilityAction={({ nativeEvent }) => {
      if (desabilitado) return;
      const passo = nativeEvent.actionName === "increment" ? 0.025 : -0.025;
      ajustar(direita ? passo : -passo, inferior ? passo : -passo, recorte);
    }}
    onStartShouldSetResponder={() => !desabilitado}
    onResponderGrant={(evento) => { inicio.current = { x: evento.nativeEvent.pageX, y: evento.nativeEvent.pageY, recorte }; }}
    onResponderMove={mover} onResponderTerminationRequest={() => false}
    style={[estilos.alca, { left: (recorte.x + (direita ? recorte.largura : 0)) * largura, top: (recorte.y + (inferior ? recorte.altura : 0)) * altura }]}>
    <View style={estilos.ponto} />
  </View>;
}

export function EditorFoto({ foto, restantes, aoConfirmar, aoDescartar, aoCancelar }: {
  foto: ImagePickerAsset; restantes: number; aoConfirmar: (uri: string) => void; aoDescartar: () => void; aoCancelar: () => void;
}) {
  const { tema, estilos } = useEstilosTema(criarEstilos);
  const [imagem, definirImagem] = useState({ uri: foto.uri, width: foto.width, height: foto.height });
  const [recorte, definirRecorte] = useState(inteiro);
  const [area, definirArea] = useState({ largura: 0, altura: 0 });
  const [ocupado, definirOcupado] = useState(false);
  const [erro, definirErro] = useState("");
  const [carregada, definirCarregada] = useState(false);
  const operacao = useRef(false);
  const escala = imagem.width > 0 && imagem.height > 0 ? Math.min(area.largura / imagem.width, area.altura / imagem.height) : 0;
  const largura = imagem.width * escala;
  const altura = imagem.height * escala;

  async function processar(girar: boolean) {
    if (operacao.current || !carregada) return;
    operacao.current = true;
    definirOcupado(true);
    definirErro("");
    try {
      const mudouRecorte = recorte.x !== 0 || recorte.y !== 0 || recorte.largura !== 1 || recorte.altura !== 1;
      if (!girar && !mudouRecorte) { aoConfirmar(imagem.uri); return; }
      const contexto = ImageManipulator.manipulate(imagem.uri);
      try {
        if (girar) contexto.rotate(90);
        else {
          const originX = Math.round(recorte.x * imagem.width);
          const originY = Math.round(recorte.y * imagem.height);
          contexto.crop({ originX, originY, width: Math.max(1, Math.min(imagem.width - originX, Math.round(recorte.largura * imagem.width))), height: Math.max(1, Math.min(imagem.height - originY, Math.round(recorte.altura * imagem.height))) });
        }
        const renderizada = await contexto.renderAsync();
        try {
          const resultado = await renderizada.saveAsync({ format: SaveFormat.JPEG, compress: 1 });
          if (girar) {
            definirCarregada(false);
            definirImagem(resultado);
            definirRecorte(inteiro);
          } else aoConfirmar(resultado.uri);
        } finally { renderizada.release(); }
      } finally { contexto.release(); }
    } catch {
      definirErro("Não foi possível editar esta imagem. Tente novamente ou restaure a original.");
    } finally {
      operacao.current = false;
      definirOcupado(false);
    }
  }

  return <Modal visible animationType="fade" onRequestClose={() => { if (!ocupado) aoCancelar(); }}>
    <SafeAreaView style={estilos.tela}>
      <View style={estilos.cabecalho}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancelar edição das fotos restantes" disabled={ocupado} onPress={aoCancelar} style={estilos.fechar}>
          <X size={tema.icones.medio} color={tema.cores.texto} />
        </Pressable>
        <View style={estilos.identificacao}>
          <Texto style={estilos.titulo}>Ajustar foto do cartão</Texto>
          <Texto style={estilos.discreto}>{restantes > 1 ? `${restantes} fotos para revisar` : "Confira antes de adicionar"}</Texto>
        </View>
      </View>
      <Texto style={estilos.instrucao}>Arraste os quatro cantos para recortar. Mantenha vacinas, doses e datas visíveis.</Texto>
      <View style={estilos.area} onLayout={({ nativeEvent }) => definirArea({ largura: Math.max(0, nativeEvent.layout.width - tema.espacamentos.pagina * 2), altura: Math.max(0, nativeEvent.layout.height - tema.espacamentos.pagina * 2) })}>
        {largura > 0 && altura > 0 ? <View style={{ width: largura, height: altura }}>
          <Image source={{ uri: imagem.uri }} style={StyleSheet.absoluteFill} resizeMode="contain"
            accessibilityLabel="Imagem em edição" onLoad={() => definirCarregada(true)} onError={() => { definirCarregada(false); definirErro("Não foi possível carregar esta foto. Descarte-a e selecione outra imagem."); }} />
          <View pointerEvents="none" style={[estilos.sombra, { left: 0, top: 0, width: largura, height: recorte.y * altura }]} />
          <View pointerEvents="none" style={[estilos.sombra, { left: 0, top: (recorte.y + recorte.altura) * altura, width: largura, bottom: 0 }]} />
          <View pointerEvents="none" style={[estilos.sombra, { left: 0, top: recorte.y * altura, width: recorte.x * largura, height: recorte.altura * altura }]} />
          <View pointerEvents="none" style={[estilos.sombra, { left: (recorte.x + recorte.largura) * largura, top: recorte.y * altura, right: 0, height: recorte.altura * altura }]} />
          <View pointerEvents="none" style={[estilos.recorte, { left: recorte.x * largura, top: recorte.y * altura, width: recorte.largura * largura, height: recorte.altura * altura }]} />
          {[false, true].flatMap((inferior) => [false, true].map((direita) => <Canto key={`${inferior}-${direita}`} inferior={inferior} direita={direita} recorte={recorte} largura={largura} altura={altura} aoMudar={definirRecorte} desabilitado={ocupado || !carregada} />))}
        </View> : null}
        {ocupado ? <ActivityIndicator style={StyleSheet.absoluteFill} color={tema.cores.marca} accessibilityLabel="Processando imagem" /> : null}
      </View>
      <View style={estilos.rodape}>
        {erro ? <Texto accessibilityRole="alert" style={estilos.erro}>{erro}</Texto> : null}
        <View style={estilos.ferramentas}>
          <Acao titulo="Girar" icone={RotateCw} aoPressionar={() => processar(true)} desabilitado={ocupado || !carregada} />
          <Acao titulo="Restaurar" icone={RotateCcw} aoPressionar={() => { definirImagem({ uri: foto.uri, width: foto.width, height: foto.height }); definirRecorte(inteiro); definirErro(""); }} desabilitado={ocupado} />
        </View>
        <Acao titulo={ocupado ? "Processando…" : "Adicionar foto"} icone={Check} principal aoPressionar={() => processar(false)} desabilitado={ocupado || !carregada} />
        <Acao titulo="Descartar esta foto" icone={X} aoPressionar={aoDescartar} desabilitado={ocupado} />
      </View>
    </SafeAreaView>
  </Modal>;
}

const criarEstilos = (tema: Tema) => StyleSheet.create({
  tela: { flex: 1, backgroundColor: tema.cores.identidade.superficie },
  cabecalho: { flexDirection: "row", alignItems: "center", gap: tema.espacamentos.pequeno, padding: tema.espacamentos.medio },
  fechar: { width: tema.dimensoes.alturaControle, height: tema.dimensoes.alturaControle, justifyContent: "center", alignItems: "center" },
  identificacao: { flex: 1, gap: tema.espacamentos.minimo },
  titulo: { color: tema.cores.titulo, fontSize: tema.tipografia.tamanhos.apoio, fontWeight: tema.tipografia.pesos.forte },
  discreto: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.legenda },
  instrucao: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.auxiliar, lineHeight: tema.tipografia.entrelinhas.corpo, paddingHorizontal: tema.espacamentos.pagina },
  area: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: tema.dimensoes.alturaFoto },
  sombra: { position: "absolute", backgroundColor: tema.cores.conversa.mascaraFoto },
  recorte: { position: "absolute", borderWidth: tema.dimensoes.borda, borderColor: tema.cores.sobreAcao },
  alca: { position: "absolute", width: tema.dimensoes.alturaControle, height: tema.dimensoes.alturaControle, transform: [{ translateX: -tema.dimensoes.alturaControle / 2 }, { translateY: -tema.dimensoes.alturaControle / 2 }], alignItems: "center", justifyContent: "center", touchAction: "none" },
  ponto: { width: tema.espacamentos.controle, height: tema.espacamentos.controle, borderRadius: tema.raios.circular, backgroundColor: tema.cores.sobreAcao, borderWidth: tema.dimensoes.borda, borderColor: tema.cores.acoes.secundaria },
  rodape: { padding: tema.espacamentos.controle, gap: tema.espacamentos.pequeno },
  ferramentas: { flexDirection: "row", gap: tema.espacamentos.pequeno, justifyContent: "center", flexWrap: "wrap" },
  acao: { minHeight: tema.dimensoes.alturaControle, paddingHorizontal: tema.espacamentos.controle, paddingVertical: tema.espacamentos.pequeno, borderRadius: tema.raios.circular, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tema.espacamentos.pequeno, backgroundColor: tema.cores.conversa.acentoSuave },
  principal: { backgroundColor: tema.cores.acoes.secundaria },
  textoAcao: { color: tema.cores.marca, fontSize: tema.tipografia.tamanhos.auxiliar, fontWeight: tema.tipografia.pesos.medio },
  sobreAcao: { color: tema.cores.sobreAcao },
  erro: { color: tema.cores.conversa.erro, fontSize: tema.tipografia.tamanhos.auxiliar },
  pressionado: { opacity: tema.interacao.opacidadePressionado },
  desabilitado: { opacity: tema.interacao.opacidadePressionado / 2 }
});
