import { useEffect, useState } from "react";
import { listarUsuarios } from "@/services/api";
import type { Usuario } from "@/types/usuario";

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    listarUsuarios()
      .then(setUsuarios)
      .finally(() => setCarregando(false));
  }, []);

  return { usuarios, carregando };
}
