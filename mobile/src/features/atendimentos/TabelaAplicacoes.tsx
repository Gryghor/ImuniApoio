import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Texto as Text, CampoTexto as TextInput } from "@/components/ui/Tipografia";
import { ChevronDown, Check, Plus, X } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { tema } from "@/constants/tema";
import { exibirData, situacoesLeitura, vacinas, type RegistroVacinal, type AplicacaoParaConferencia } from "./fluxo";

type PropriedadesTabela = {
  registros: RegistroVacinal[];
  editavel?: boolean;
  aoSalvar?: (linhas: AplicacaoParaConferencia[]) => void;
};
const colunas = [
  { campo: "vacina", titulo: "Vacina", largura: tema.tabela.vacina },
  { campo: "dose", titulo: "Dose", largura: tema.tabela.dose },
  { campo: "dataAplicacao", titulo: "Data identificada", largura: tema.tabela.data },
  { campo: "leitura", titulo: "Leitura", largura: tema.tabela.leitura },
  { campo: "observacao", titulo: "Observação", largura: tema.tabela.observacao }
] as const;

export function TabelaAplicacoes({ registros, editavel = false, aoSalvar }: PropriedadesTabela) {
  const [linhas, definirLinhas] = useState<AplicacaoParaConferencia[]>(() => registros.map((registro) => ({ ...registro, dataAplicacao: registro.dataAplicacao ? exibirData(registro.dataAplicacao) : "" })));
  const [selecao, definirSelecao] = useState<{ indice: number; campo: "vacina" | "leitura" } | null>(null);

  function atualizar(indice: number, campo: keyof RegistroVacinal, valor: string) {
    definirLinhas((anteriores) => anteriores.map((linha, posicao) => posicao === indice ? { ...linha, [campo]: valor } : linha));
  }

  const visiveis = editavel ? linhas : registros;
  return (
    <View style={estilos.container}>
      <Text style={estilos.instrucao}>{editavel ? "Edite os campos e salve as correções. " : "Aplicações para revisão. "}Deslize a tabela para os lados para ver todas as colunas.</Text>
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator>
        <View role="table" aria-label="Aplicações identificadas" style={estilos.tabela}>
          <View role="row" style={estilos.cabecalho}>
            {colunas.map((coluna) => <View key={coluna.campo} role="columnheader" style={[estilos.celula, { width: coluna.largura }]}><Text style={estilos.titulo}>{coluna.titulo}</Text></View>)}
          </View>
          {visiveis.map((linha, indice) => <View key={indice} role="row" style={estilos.linha}>
            {colunas.map(({ campo, largura, titulo }) => (
              <View key={campo} role="cell" style={[estilos.celula, { width: largura }]}>
                {!editavel ? <Text style={estilos.texto}>{campo === "dataAplicacao" ? exibirData(linha[campo]) : linha[campo] || (campo === "dose" ? "Não identificada" : "—")}</Text>
                  : campo === "vacina" || campo === "leitura" ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`${titulo} do registro ${indice + 1}: ${linha[campo]}`} onPress={() => definirSelecao({ indice, campo })} style={estilos.seletor}>
                      <Text style={[estilos.texto, estilos.valorSeletor]}>{linha[campo] || "Selecione a vacina"}</Text>
                      <ChevronDown size={tema.icones.pequeno} color={tema.cores.conversa.acento} />
                    </Pressable>
                  ) : <TextInput accessibilityLabel={`${titulo} do registro ${indice + 1}`} value={linha[campo]} onChangeText={(valor) => atualizar(indice, campo, valor)}
                    placeholder={campo === "dataAplicacao" ? "DD/MM/AAAA" : campo === "dose" ? "Ex.: 1ª dose" : "Opcional"}
                    placeholderTextColor={tema.cores.textoSecundario} maxLength={campo === "dataAplicacao" ? 10 : 500}
                    keyboardType={campo === "dataAplicacao" ? "numbers-and-punctuation" : "default"}
                    multiline={campo === "observacao"} style={estilos.campo} />}
              </View>
            ))}
          </View>)}
        </View>
      </ScrollView>
      {!visiveis.length ? <Text style={estilos.instrucao}>Nenhuma aplicação identificada nas fotos. Revise a nitidez e o enquadramento ou use “Adicionar linha” para registrar uma aplicação que conseguir confirmar no cartão.</Text> : null}
      {editavel ? <>
        <Pressable accessibilityRole="button" style={estilos.adicionar} onPress={() => definirLinhas((anteriores) => [...anteriores, { vacina: "", dose: "", dataAplicacao: "", leitura: "Não conferido", observacao: "" }])}>
          <Plus size={tema.icones.pequeno} color={tema.cores.conversa.acento} /><Text style={estilos.textoAdicionar}>Adicionar linha</Text>
        </Pressable>
        {linhas.slice(registros.length).map((_, indice) => {
          const posicao = registros.length + indice;
          return <Pressable key={posicao} accessibilityRole="button" accessibilityLabel={`Remover nova linha ${posicao + 1}`} style={estilos.fechar} onPress={() => definirLinhas((anteriores) => anteriores.filter((_, numero) => numero !== posicao))}>
            <X size={tema.icones.pequeno} color={tema.cores.textoSecundario} /><Text style={estilos.instrucao}>Remover nova linha {posicao + 1}</Text>
          </Pressable>;
        })}
        <Text style={estilos.instrucao}>Preencha apenas o que conseguir confirmar nas fotos. Use “Parcial” ou “Ilegível” quando houver dúvida; isso não indica ausência da aplicação.</Text>
        <Pressable accessibilityRole="button" onPress={() => aoSalvar?.(linhas)} style={estilos.salvar}>
          <Check size={tema.icones.pequeno} color={tema.cores.sobreAcao} /><Text style={estilos.textoSalvar}>Salvar correções</Text>
        </Pressable>
      </> : null}
      <Modal visible={selecao !== null} animationType="slide" onRequestClose={() => definirSelecao(null)}>
        <SafeAreaView style={estilos.modal}>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar opções" style={estilos.fechar} onPress={() => definirSelecao(null)}><X size={tema.icones.medio} color={tema.cores.texto} /><Text style={estilos.titulo}>Fechar</Text></Pressable>
          <Text style={estilos.titulo}>{selecao?.campo === "vacina" ? "Selecione a vacina" : "Situação da leitura"}</Text>
          <ScrollView keyboardShouldPersistTaps="handled">
            {(selecao?.campo === "vacina" ? vacinas : situacoesLeitura).map((opcao) => <Pressable key={opcao} accessibilityRole="button" style={estilos.opcao} onPress={() => {
              if (selecao) atualizar(selecao.indice, selecao.campo, opcao);
              definirSelecao(null);
            }}><Text style={estilos.texto}>{opcao}</Text></Pressable>)}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: { gap: tema.espacamentos.medio },
  instrucao: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.auxiliar, lineHeight: tema.tipografia.entrelinhas.corpo },
  tabela: { borderWidth: tema.dimensoes.borda, borderColor: tema.cores.borda, borderRadius: tema.raios.controle, overflow: "hidden" },
  cabecalho: { flexDirection: "row", backgroundColor: tema.cores.conversa.acentoSuave },
  linha: { flexDirection: "row", borderTopWidth: tema.dimensoes.borda, borderColor: tema.cores.borda },
  celula: { padding: tema.espacamentos.pequeno, justifyContent: "center" },
  titulo: { color: tema.cores.titulo, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.forte },
  texto: { color: tema.cores.texto, fontSize: tema.tipografia.tamanhos.corpo, lineHeight: tema.tipografia.entrelinhas.corpo },
  campo: { minHeight: tema.dimensoes.alturaControle, borderWidth: tema.dimensoes.borda, borderColor: tema.cores.borda, borderRadius: tema.raios.controle, padding: tema.espacamentos.pequeno, color: tema.cores.texto, fontSize: tema.tipografia.tamanhos.corpo, backgroundColor: tema.cores.conversa.fundo },
  seletor: { minHeight: tema.dimensoes.alturaControle, flexDirection: "row", alignItems: "center", gap: tema.espacamentos.pequeno, borderWidth: tema.dimensoes.borda, borderColor: tema.cores.borda, borderRadius: tema.raios.controle, padding: tema.espacamentos.pequeno },
  valorSeletor: { flex: 1 },
  salvar: { minHeight: tema.dimensoes.alturaControle, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tema.espacamentos.pequeno, borderRadius: tema.raios.circular, backgroundColor: tema.cores.conversa.acento, padding: tema.espacamentos.controle },
  textoSalvar: { color: tema.cores.sobreAcao, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.medio },
  adicionar: { minHeight: tema.dimensoes.alturaControle, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tema.espacamentos.pequeno, borderRadius: tema.raios.circular, backgroundColor: tema.cores.conversa.acentoSuave, padding: tema.espacamentos.controle },
  textoAdicionar: { color: tema.cores.conversa.acento, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.medio },
  modal: { flex: 1, backgroundColor: tema.cores.conversa.fundo, padding: tema.espacamentos.pagina, gap: tema.espacamentos.medio },
  fechar: { minHeight: tema.dimensoes.alturaControle, flexDirection: "row", alignItems: "center", gap: tema.espacamentos.pequeno },
  opcao: { minHeight: tema.dimensoes.alturaControle, justifyContent: "center", borderBottomWidth: tema.dimensoes.borda, borderColor: tema.cores.conversa.linha, paddingVertical: tema.espacamentos.medio }
});
