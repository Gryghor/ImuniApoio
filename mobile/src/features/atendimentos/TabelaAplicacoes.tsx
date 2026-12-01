import { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Texto as Text, CampoTexto as TextInput } from "@/components/ui/Tipografia";
import { ChevronDown, Check, Plus, Trash2, X } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { tema as temaBase, type Tema } from "@/constants/tema";
import { useEstilosTema } from "@/stores/tema";
import { formatarEntradaData, prepararAplicacoesParaConferencia, situacoesLeitura, vacinas, type RegistroVacinal, type AplicacaoParaConferencia } from "./fluxo";

type PropriedadesTabela = {
  registros: RegistroVacinal[];
  editavel?: boolean;
  aoSalvar?: (linhas: AplicacaoParaConferencia[]) => void;
};
const colunasComuns = [
  { campo: "vacina", titulo: "Vacina", largura: temaBase.tabela.vacina },
  { campo: "dose", titulo: "Dose", largura: temaBase.tabela.dose },
  { campo: "dataAplicacao", titulo: "Data da aplicação", largura: temaBase.tabela.data },
  { campo: "observacao", titulo: "Observação", largura: temaBase.tabela.observacao }
] as const;
const colunasLeitura = [...colunasComuns, { campo: "leitura", titulo: "Leitura", largura: temaBase.tabela.leitura }] as const;

type Linha = { id: number; aplicacao: AplicacaoParaConferencia };
type LinhaVisivel = Linha & { numero: number };

export function TabelaAplicacoes({ registros, editavel = false, aoSalvar }: PropriedadesTabela) {
  const { tema, estilos } = useEstilosTema(criarEstilos);
  const [linhas, definirLinhas] = useState<Linha[]>(() => prepararAplicacoesParaConferencia(registros).map((aplicacao, id) => ({ id, aplicacao })));
  const proximoId = useRef(registros.length);
  const [selecao, definirSelecao] = useState<{ id: number; campo: "vacina" | "leitura" } | null>(null);

  function atualizar(id: number, campo: Exclude<keyof RegistroVacinal, "origem">, valor: string) {
    const entrada = campo === "dataAplicacao" ? formatarEntradaData(valor) : valor;
    definirLinhas((anteriores) => anteriores.map((linha) => linha.id === id ? { ...linha, aplicacao: { ...linha.aplicacao, [campo]: entrada } } : linha));
  }

  function adicionarLinha() {
    const id = proximoId.current++;
    definirLinhas((anteriores) => [...anteriores, { id, aplicacao: { origem: "manual", vacina: "", dose: "", dataAplicacao: "", observacao: "" } }]);
  }

  const visiveis = (editavel ? linhas : prepararAplicacoesParaConferencia(registros).map((aplicacao, id) => ({ id, aplicacao })))
    .map((linha, indice) => ({ ...linha, numero: indice + 1 }));
  const linhasLeitura = visiveis.filter(({ aplicacao }) => aplicacao.origem === "leitura");
  const linhasManuais = visiveis.filter(({ aplicacao }) => aplicacao.origem === "manual");

  function renderizarTabela(grupo: LinhaVisivel[], manual: boolean) {
    if (!grupo.length) return null;
    const colunas = manual ? colunasComuns : colunasLeitura;
    const tituloTabela = manual ? "Aplicações manuais" : "Aplicações identificadas";
    return <View style={estilos.container}>
      <Text accessibilityRole="header" style={estilos.titulo}>{tituloTabela}</Text>
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator>
        <View role="table" aria-label={tituloTabela} style={estilos.tabela}>
          <View role="row" style={estilos.cabecalho}>
            {editavel ? <View role="columnheader" style={estilos.celulaAcao}><Text style={estilos.rotuloAcao}>Ações</Text></View> : null}
            {colunas.map((coluna) => <View key={coluna.campo} role="columnheader" style={[estilos.celula, { width: coluna.largura }]}><Text style={estilos.titulo}>{coluna.titulo}</Text></View>)}
          </View>
          {grupo.map(({ id, aplicacao, numero }) => <View key={id} role="row" style={estilos.linha}>
            {editavel ? <View role="cell" style={estilos.celulaAcao}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remover linha ${numero}${aplicacao.vacina ? `: ${aplicacao.vacina}` : ""}`}
                style={({ pressed }) => [estilos.remover, pressed && estilos.pressionado]}
                onPress={() => definirLinhas((anteriores) => anteriores.filter((linha) => linha.id !== id))}>
                <Trash2 size={tema.icones.pequeno} color={tema.cores.conversa.erro} />
              </Pressable>
            </View> : null}
            {colunas.map(({ campo, largura, titulo }) => {
              const valor = campo === "leitura" ? (aplicacao.origem === "leitura" ? aplicacao.leitura : "") : aplicacao[campo];
              return <View key={campo} role="cell" style={[estilos.celula, { width: largura }]}>
                {!editavel ? <Text style={estilos.texto}>{valor || (campo === "dose" || campo === "dataAplicacao" ? "Não identificada" : "—")}</Text>
                  : campo === "vacina" || campo === "leitura" ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`${titulo} do registro ${numero}: ${valor || "Selecione a vacina"}`} onPress={() => definirSelecao({ id, campo })} style={estilos.seletor}>
                      <Text style={[estilos.texto, estilos.valorSeletor]}>{valor || "Selecione a vacina"}</Text>
                      <ChevronDown size={tema.icones.pequeno} color={tema.cores.conversa.acento} />
                    </Pressable>
                  ) : <TextInput accessibilityLabel={`${titulo} do registro ${numero}`} aria-required={manual} value={valor} onChangeText={(entrada) => atualizar(id, campo, entrada)}
                    placeholder={campo === "dataAplicacao" ? "DD/MM/AAAA" : campo === "dose" ? "Ex.: 1ª dose" : manual ? "Ex.: Conferido no cartão" : "Opcional"}
                    placeholderTextColor={tema.cores.textoSecundario} maxLength={campo === "dataAplicacao" ? 10 : 500}
                    keyboardType={campo === "dataAplicacao" ? "number-pad" : "default"}
                    multiline={campo === "observacao"} style={estilos.campo} />}
              </View>;
            })}
          </View>)}
        </View>
      </ScrollView>
    </View>;
  }

  return (
    <View style={estilos.container}>
      {visiveis.length ? <Text style={estilos.instrucao}>Deslize a tabela para os lados para ver todas as colunas.</Text> :
        <Text style={estilos.instrucao}>{editavel ? "Use “Adicionar linha” para registrar uma aplicação confirmada no cartão." : "Nenhuma aplicação registrada."}</Text>}
      {renderizarTabela(linhasLeitura, false)}
      {editavel && linhasManuais.length ? <Text style={estilos.instrucao}>Preencha vacina, dose, data da aplicação e observação em cada linha manual.</Text> : null}
      {renderizarTabela(linhasManuais, true)}
      {editavel ? <>
        <Pressable accessibilityRole="button" style={estilos.adicionar} onPress={adicionarLinha}>
          <Plus size={tema.icones.pequeno} color={tema.cores.conversa.acento} /><Text style={estilos.textoAdicionar}>Adicionar linha</Text>
        </Pressable>
        {linhasLeitura.length ? <Text style={estilos.instrucao}>Use “Parcial” ou “Ilegível” quando houver dúvida na leitura da foto.</Text> : null}
        <Pressable accessibilityRole="button" disabled={!linhas.length && !registros.length}
          onPress={() => aoSalvar?.(linhas.map(({ aplicacao }) => aplicacao))}
          style={[estilos.salvar, !linhas.length && !registros.length && estilos.desabilitado]}>
          <Check size={tema.icones.pequeno} color={tema.cores.sobreAcao} /><Text style={estilos.textoSalvar}>Salvar correções</Text>
        </Pressable>
      </> : null}
      <Modal visible={selecao !== null} animationType="slide" onRequestClose={() => definirSelecao(null)}>
        <SafeAreaView style={estilos.modal}>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar opções" style={estilos.fechar} onPress={() => definirSelecao(null)}><X size={tema.icones.medio} color={tema.cores.texto} /><Text style={estilos.titulo}>Fechar</Text></Pressable>
          <Text style={estilos.titulo}>{selecao?.campo === "vacina" ? "Selecione a vacina" : "Situação da leitura"}</Text>
          <ScrollView keyboardShouldPersistTaps="handled">
            {(selecao?.campo === "vacina" ? vacinas : situacoesLeitura).map((opcao) => <Pressable key={opcao} accessibilityRole="button" style={estilos.opcao} onPress={() => {
              if (selecao) atualizar(selecao.id, selecao.campo, opcao);
              definirSelecao(null);
            }}><Text style={estilos.texto}>{opcao}</Text></Pressable>)}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const criarEstilos = (tema: Tema) => StyleSheet.create({
  container: { gap: tema.espacamentos.medio },
  instrucao: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.auxiliar, lineHeight: tema.tipografia.entrelinhas.corpo },
  tabela: { borderWidth: tema.dimensoes.borda, borderColor: tema.cores.borda, borderRadius: tema.raios.controle, overflow: "hidden" },
  cabecalho: { flexDirection: "row", backgroundColor: tema.cores.conversa.acentoSuave },
  linha: { flexDirection: "row", borderTopWidth: tema.dimensoes.borda, borderColor: tema.cores.borda },
  celula: { padding: tema.espacamentos.pequeno, justifyContent: "center" },
  celulaAcao: { width: tema.dimensoes.alturaControle + tema.espacamentos.pequeno * 2, padding: tema.espacamentos.pequeno, alignItems: "center", justifyContent: "center" },
  rotuloAcao: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.legenda, fontWeight: tema.tipografia.pesos.medio },
  remover: { width: tema.dimensoes.alturaControle, height: tema.dimensoes.alturaControle, alignItems: "center", justifyContent: "center", borderRadius: tema.raios.controle, backgroundColor: tema.cores.conversa.aviso },
  pressionado: { opacity: tema.interacao.opacidadePressionado },
  desabilitado: { opacity: tema.interacao.opacidadePressionado / 2 },
  titulo: { color: tema.cores.titulo, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.forte },
  texto: { color: tema.cores.texto, fontSize: tema.tipografia.tamanhos.corpo, lineHeight: tema.tipografia.entrelinhas.corpo },
  campo: { minHeight: tema.dimensoes.alturaControle, borderWidth: tema.dimensoes.borda, borderColor: tema.cores.borda, borderRadius: tema.raios.controle, padding: tema.espacamentos.pequeno, color: tema.cores.texto, fontSize: tema.tipografia.tamanhos.corpo, backgroundColor: tema.cores.conversa.fundo },
  seletor: { minHeight: tema.dimensoes.alturaControle, flexDirection: "row", alignItems: "center", gap: tema.espacamentos.pequeno, borderWidth: tema.dimensoes.borda, borderColor: tema.cores.borda, borderRadius: tema.raios.controle, padding: tema.espacamentos.pequeno },
  valorSeletor: { flex: 1 },
  salvar: { minHeight: tema.dimensoes.alturaControle, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tema.espacamentos.pequeno, borderRadius: tema.raios.circular, backgroundColor: tema.cores.acoes.secundaria, padding: tema.espacamentos.controle },
  textoSalvar: { color: tema.cores.sobreAcao, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.medio },
  adicionar: { minHeight: tema.dimensoes.alturaControle, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tema.espacamentos.pequeno, borderRadius: tema.raios.circular, backgroundColor: tema.cores.conversa.acentoSuave, padding: tema.espacamentos.controle },
  textoAdicionar: { color: tema.cores.conversa.acento, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.medio },
  modal: { flex: 1, backgroundColor: tema.cores.conversa.fundo, padding: tema.espacamentos.pagina, gap: tema.espacamentos.medio },
  fechar: { minHeight: tema.dimensoes.alturaControle, flexDirection: "row", alignItems: "center", gap: tema.espacamentos.pequeno },
  opcao: { minHeight: tema.dimensoes.alturaControle, justifyContent: "center", borderBottomWidth: tema.dimensoes.borda, borderColor: tema.cores.conversa.linha, paddingVertical: tema.espacamentos.medio }
});
