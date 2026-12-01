import { Stack } from "expo-router";
import { opcoesVisuaisPilha } from "@/constants/navegacao";
import { useTema } from "@/stores/tema";

export default function LayoutoAutenticacao() {
  const { tema } = useTema();
  return <Stack screenOptions={opcoesVisuaisPilha(tema)} />;
}
