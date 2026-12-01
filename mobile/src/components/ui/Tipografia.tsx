import { forwardRef, type ComponentRef } from "react";
import { StyleSheet, Text as TextoNativo, TextInput as CampoNativo, type TextProps, type TextInputProps, type TextStyle, type StyleProp } from "react-native";
import { tema } from "@/constants/tema";
import { useTema } from "@/stores/tema";

function obterFonte(estilo: StyleProp<TextStyle>) {
  const propriedades = StyleSheet.flatten(estilo) ?? {};
  const peso = propriedades.fontWeight === "bold" ? 700 : Number(propriedades.fontWeight ?? 400);
  const familias = tema.tipografia.familias;
  const familia = peso >= 800 ? familias.marca : peso >= 700 ? familias.forte : peso >= 600 ? familias.medio : familias.regular;
  return { fontFamily: propriedades.fontFamily ?? familia, fontWeight: "normal" as const };
}

export const Texto = forwardRef<ComponentRef<typeof TextoNativo>, TextProps>(function Texto({ style, ...propriedades }, referencia) {
  const { tema } = useTema();
  return <TextoNativo ref={referencia} {...propriedades} style={[estilos.base, { color: tema.cores.texto }, style, obterFonte(style)]} />;
});

export const CampoTexto = forwardRef<ComponentRef<typeof CampoNativo>, TextInputProps>(function CampoTexto({ style, ...propriedades }, referencia) {
  const { tema } = useTema();
  return <CampoNativo ref={referencia} placeholderTextColor={tema.cores.textoSecundario} {...propriedades}
    style={[estilos.base, { color: tema.cores.texto }, style, obterFonte(style)]} />;
});

const estilos = StyleSheet.create({ base: { fontFamily: tema.tipografia.familias.regular, fontSize: tema.tipografia.tamanhos.corpo } });
