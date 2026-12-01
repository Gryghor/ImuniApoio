import { useEffect, useState } from "react";
import { Link } from "expo-router";
import { ActivityIndicator, Pressable, Switch, View } from "react-native";
import { Texto } from "@/components/ui/Tipografia";
import { solicitarTriagemVacinal, type RespostaTriagem, type SituacaoVacinal } from "@/services/api";
import { exibirData, type EstadoAtendimento } from "./fluxo";
import { useEstilosAtendimento } from "./estilos";

const rotulos: Record<SituacaoVacinal["situacao"], string> = {
  registrada: "Doses registradas",
  pendente: "Pendência a confirmar",
  aguardar: "Ainda não prevista pela rotina",
  foraDaJanela: "Fora da janela de rotina",
  revisar: "Precisa de conferência"
};

export function ResultadoVacinal({ estado }: { estado: EstadoAtendimento }) {
  const { tema, estilos } = useEstilosAtendimento();
  const [cadernetaCompleta, definirCadernetaCompleta] = useState(false);
  const [triagem, definirTriagem] = useState<{ cadernetaCompleta: boolean; resposta: RespostaTriagem } | null>(null);
  const [erro, definirErro] = useState("");
  const [tentativa, definirTentativa] = useState(0);
  const { nascimento, avaliacao, registros } = estado;

  useEffect(() => {
    const cancelamento = new AbortController();
    const { signal } = cancelamento;
    const pedido = {
      nascimento, avaliacao, cadernetaCompleta,
      registros: registros.map(({ vacina, dose, dataAplicacao, origem, leitura }) => ({ vacina, dose, dataAplicacao, origem, leitura }))
    };
    void solicitarTriagemVacinal(pedido, signal).then((dados) => {
      if (!signal.aborted) definirTriagem({ cadernetaCompleta, resposta: dados });
    }).catch((falha: unknown) => {
      if (!signal.aborted) definirErro(falha instanceof Error ? falha.message : "Não foi possível calcular a triagem vacinal.");
    });
    return () => cancelamento.abort();
  }, [nascimento, avaliacao, registros, cadernetaCompleta, tentativa]);

  const resposta = triagem?.cadernetaCompleta === cadernetaCompleta ? triagem.resposta : null;
  const resultado = resposta?.resultado;

  return <View style={estilos.cartao}>
    <Texto accessibilityRole="header" style={estilos.autor}>Triagem vacinal</Texto>
    {resposta ? <Texto style={estilos.discreto}>{resposta.cobertura}</Texto> : null}
    {resultado ? <>
      <Texto style={estilos.discreto}>Leve o resultado e a caderneta à UBS para confirmar as pendências, contraindicações e situações especiais.</Texto>
      <View style={estilos.contexto}>
        <Texto style={[estilos.discreto, estilos.textoFlexivel]}>Conferi toda a caderneta e os registros da tabela</Texto>
        <Switch accessibilityLabel="Conferi toda a caderneta e os registros da tabela" value={cadernetaCompleta} onValueChange={(valor) => {
          definirTriagem(null);
          definirErro("");
          definirCadernetaCompleta(valor);
        }}
          trackColor={{ false: tema.cores.borda, true: tema.cores.acoes.secundaria }} thumbColor={tema.cores.sobreAcao} />
      </View>
      {resultado.map((item) => <View key={item.id} style={estilos.resultadoVacina}>
        <Texto style={estilos.autor}>{item.vacina}</Texto>
        <Texto style={estilos.etapa}>{rotulos[item.situacao]}</Texto>
        <Texto style={estilos.discreto}>{item.detalhe}</Texto>
        {item.data ? <Texto style={estilos.status}>{item.situacao === "aguardar" ? "Previsão de rotina" : "Limite da janela de rotina"} · {exibirData(item.data)}</Texto> : null}
        <Texto style={estilos.status}>Instrução Normativa {resposta?.ano} · seção {item.secao}</Texto>
      </View>)}
    </> : resultado === null ? <Texto style={estilos.discreto}>Esta avaliação está fora da cobertura da triagem. Leve a caderneta à UBS.</Texto> : erro ? <>
      <Texto accessibilityRole="alert" accessibilityLiveRegion="polite" style={estilos.erro}>{erro}</Texto>
      <Pressable accessibilityRole="button" style={estilos.corrigir} onPress={() => { definirErro(""); definirTentativa((anterior) => anterior + 1); }}>
        <Texto style={estilos.textoLink}>Tentar novamente</Texto>
      </Pressable>
    </> : <View style={estilos.aviso} accessibilityLiveRegion="polite">
      <ActivityIndicator color={tema.cores.marca} />
      <Texto style={estilos.discreto}>Calculando a triagem vacinal…</Texto>
    </View>}
    {resposta ? <Link href={resposta.fonte as `https://${string}`} asChild>
      <Pressable accessibilityRole="link" style={estilos.corrigir}><Texto style={estilos.textoLink}>Consultar calendário oficial do Ministério da Saúde</Texto></Pressable>
    </Link> : null}
  </View>;
}
