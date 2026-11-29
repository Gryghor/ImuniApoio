import { Stack } from "expo-router";
import { opcoesVisuaisPilha } from "@/constants/navegacao";

export default function LayoutoAutenticacao() {
  return <Stack screenOptions={opcoesVisuaisPilha} />;
}
