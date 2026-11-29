const azulSistema = "#084b9b";

export const tema = {
  cores: {
    fundo: "#f4f8fc",
    marca: azulSistema,
    titulo: "#132c40",
    texto: "#334e63",
    textoSecundario: "#526778",
    textoDiscreto: "#5f6368",
    borda: "#d0d5dd",
    sobreAcao: "#fff",
    inicio: {
      fundo: "#fff", cartao: "#fff", titulo: "#19334d", texto: "#536779", icone: "#49718f",
      principal: azulSistema, destaque: "rgba(255,255,255,0.08)", etiqueta: "rgba(255,255,255,0.16)", textoPrincipal: "#f2f7ff",
      atalho: { fundo: "#f3f4f5", hover: "#eef0f2", pressionado: "#e7eaed", borda: "#f3f4f5", icone: azulSistema,
        bordasDegrade: { verde: ["#008547", "#b8dfcb"], amarelo: ["#ffca05", "#fff0b0"] }
      }
    },
    navegacao: { fundo: "#fff", borda: "#e4eaf2", ativo: azulSistema, inativo: "#65798c", sombra: "rgba(17,49,84,0.14)" },
    conversa: { fundo: "#fff", assistente: "#f5f7fa", resposta: azulSistema, acento: azulSistema, acentoSuave: "#edf3fa", linha: "#edf0f4", aviso: "#fff3d6", erro: "#a32929", selecionado: "#e5f6ef", mascaraFoto: "rgba(0,0,0,0.5)" },
    acoes: { primaria: "#008547", secundaria: azulSistema },
    identidade: { azul: azulSistema, verde: "#008547", amarelo: "#ffca05", azulClaro: "#5ac4f6", superficie: "#fff", borda: "#e2eaf3", suave: "#eaf3fe", verdeSuave: "#e8f5ee", iconeSobreAcao: "rgba(255,255,255,0.16)", descricaoSobreAcao: "#f0f6ff" }
  },
  espacamentos: {
    minimo: 4,
    pequeno: 8,
    icone: 10,
    medio: 12,
    controle: 14,
    entreAcoes: 20,
    pagina: 24,
    cartao: 26,
    cabecalho: 28,
    secao: 32,
    rodape: 36
  },
  tipografia: {
    familias: { regular: "Montserrat_400Regular", medio: "Montserrat_600SemiBold", forte: "Montserrat_700Bold", marca: "Montserrat_800ExtraBold" },
    tamanhos: { legenda: 12, auxiliar: 14, corpo: 16, apoio: 17, subtitulo: 18, titulo: 24, acao: 26, destaque: 27, marca: 28, abertura: 30 },
    entrelinhas: { corpo: 24, apoio: 26 },
    pesos: { medio: "600", forte: "700", marca: "800" },
    espacamentoMarca: -0.8
  },
  raios: { controle: 8, balao: 18, cartao: 24, circular: 999 },
  dimensoes: { larguraConteudo: 680, alturaCartao: 210, alturaNavegacao: 72, borda: 1, alturaControle: 48, alturaFoto: 160, larguraFoto: 120, alturaObservacao: 96, avatarChat: 36, avatarMensagem: 28, alturaResposta: 120, larguraBalao: "85%" },
  icones: { pequeno: 20, medio: 24, marca: 30, cartao: 36, acao: 64, tracoMarca: 2, tracoAcao: 1.7 },
  interacao: { opacidadePressionado: 0.85, escalaPressionado: 0.98 },
  tabela: { vacina: 190, dose: 150, data: 170, leitura: 170, observacao: 260 },
  inicio: { larguraMaxima: 680, larguraLogo: 96, proporcaoLogo: 1952 / 796, alturaPrincipal: 190, alturaAtalho: 208, paddingAtalho: 16, entrelinhaAtalho: 22, larguraMinimaDuasColunas: 360, tamanhoSeta: 44, decoracao: 190, deslocamentoDecoracao: -52 },
  navegacao: { altura: 76, larguraMaxima: 400, margem: 20, afastamentoInferior: 16, raio: 38, sombra: "0px 8px 28px rgba(17,49,84,0.14)" },
  login: { larguraMaxima: 460, larguraLogo: 300, larguraLogoCompacta: 160, alturaCompacta: 540, alturaMinimaTeclado: 120, alturaCampo: 56, alturaBotao: 56, entrelinhaTitulo: 34 }
} as const;
