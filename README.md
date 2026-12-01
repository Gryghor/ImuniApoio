# ImuniApoio

Monorepositório do aplicativo móvel e da API do projeto ImuniApoio.

A biblioteca padrão de ícones do aplicativo é `lucide-react-native`, com `react-native-svg`.

A tipografia padrão é **Montserrat**, com arquivos empacotados no aplicativo e pesos regular, seminegrito, negrito e extranegrito. Textos e campos compartilhados ficam em `mobile/src/components/ui/Tipografia.tsx`, com as famílias definidas no tema. A tela aguarda o carregamento das fontes antes de abrir o conteúdo.

No login, o cabeçalho fica compacto durante a digitação e o formulário permanece rolável. O iOS utiliza compensação de teclado; no Android, a janela usa `softwareKeyboardLayoutMode: "resize"`. No navegador, o formulário também acompanha a área visível quando o teclado virtual reduz o espaço disponível.

## Atendimento guiado

Em **Início → Novo atendimento**, as etapas são: **1. Identificação → 2. Fotos do cartão → 3. Revisão das aplicações → 4. Conferência**. Depois das fotos, a conversa abre diretamente a tabela de revisão, sem perguntar vacina, dose ou data de aplicação uma por uma. É possível corrigir e adicionar linhas e exportar a transcrição em CSV.

É obrigatório adicionar pelo menos uma foto do cartão para avançar. Use **Tirar foto** e **Tirar outra foto** para capturar várias páginas em sequência, ou **Galeria** para selecionar várias imagens de uma vez. As imagens se acumulam no atendimento e podem ser ampliadas ou removidas antes de continuar. No navegador, a captura depende do suporte do dispositivo. Alterações na permissão de câmera em `app.json` exigem uma nova compilação para aplicativos nativos já instalados.

Antes de anexar, cada imagem passa pelo editor: arraste os cantos para recortar, use **Girar** para corrigir a orientação e **Restaurar** para recuperar a imagem original. **Adicionar foto** confirma somente a imagem atual; **Descartar esta foto** passa para a próxima. Fechar o editor descarta as imagens ainda não confirmadas e mantém as já adicionadas. A edição usa `expo-image-manipulator` localmente, sem alterar o arquivo original da galeria.

Depois de confirmar as imagens, use **Ler cartão e continuar**. O aplicativo prepara as fotos em JPEG, envia ao backend e aguarda a leitura. O backend chama a Maritaca AI com `sabiazinho-4`, solicita um JSON estruturado e devolve as aplicações para preencher a tabela de correção. Todas as linhas devem ser conferidas nas fotos antes de concluir. Campos duvidosos permanecem sem preenchimento ou marcados como parciais; datas inválidas são preservadas como observação, sem inventar dia ou ano. Nenhuma regra do PNI é aplicada nessa etapa.

As fotos são enviadas ao backend e à Maritaca AI somente quando a leitura é solicitada. O aplicativo não salva imagens nem resultados no banco; as correções ficam na memória da sessão e ainda não aparecem em Atendimentos anteriores. Use imagens anonimizadas. A exportação gera um download no navegador ou abre o compartilhamento de arquivos no celular. Falhas de conexão, serviço não configurado e cancelamento preservam as fotos para tentar novamente. Uma leitura sem aplicações identificadas permite voltar às fotos ou registrar manualmente o que puder ser confirmado.

### Configurar a leitura pela Maritaca AI

No `backend/.env`, defina:

```dotenv
MARITACA_API_KEY=sua-chave-da-maritaca
MARITACA_MODEL=sabiazinho-4
```

Reinicie a API com `npm run dev`. A chave fica exclusivamente no backend e nunca deve usar o prefixo `EXPO_PUBLIC_`. Configure `EXPO_PUBLIC_API_URL` no mobile para apontar à API acessível pelo dispositivo. Sem chave, a API retorna erro de configuração e o aplicativo mantém as fotos; não há preenchimento fictício como alternativa.

O endpoint é `POST /api/atendimentos/leitura-cartao`, com JSON `{ "fotos": [{ "dados": "data:image/jpeg;base64,..." }] }`. São aceitas de 1 a 10 imagens, até 5 MB por imagem e 15 MB no total. O mobile reduz o maior lado para até 2400 px e mantém as fotos originais editadas para consulta. A chamada ao provedor tem limite de 120 segundos e o cliente aguarda até 150 segundos para a resposta HTTP. Não há tentativas automáticas que possam repetir cobranças.

A Maritaca faz [extração por OCR de imagens PNG/JPEG](https://docs.maritaca.ai/pt/files) antes de entregar o texto ao modelo; o Sabiazinho-4 não recebe a imagem original nesse fluxo. A qualidade em cartões manuscritos precisa ser validada com casos representativos. O uso envolve cobrança de extração por imagem e de tokens pelo provedor. O contrato estruturado segue os [recursos documentados pela Maritaca](https://docs.maritaca.ai/pt/structured-outputs). Os testes locais simulam respostas do provedor e não validam a qualidade do OCR real.

Na conferência, as aplicações aparecem em uma tabela com vacina, dose, data identificada, leitura e observação. A ação **Corrigir aplicações** abre a edição da tabela, com rolagem horizontal no celular. As correções salvas atualizam o resumo e a exportação CSV; cancelar descarta apenas as alterações ainda não salvas.

O código do atendimento é gerado automaticamente com prefixo `CASO-` e um identificador aleatório, sem preenchimento pelo usuário. Na tabela, **Adicionar linha** permite registrar mais aplicações presentes no cartão de vacinação. Novas linhas começam sem vacina selecionada, para evitar presumir aplicações; escolha a vacina antes de salvar. Linhas recém-adicionadas podem ser removidas antes de salvar.

## Arquitetura

- `mobile/`: React Native, Expo SDK 58, Expo Router e TypeScript.
- `backend/`: JavaScript, Node.js, Express 5 e organização por camadas.
- PostgreSQL: banco relacional local executado pelo Docker Compose.

O aplicativo móvel nunca acessa o PostgreSQL diretamente. Toda comunicação passa pela API, que concentra autenticação, autorização, validação e regras de negócio.

### Responsabilidades

- `mobile/src/app/`: telas e navegação do Expo Router.
- `mobile/src/services/`: comunicação HTTP com o backend.
- `mobile/src/features/`: funcionalidades organizadas por domínio.
- `backend/app/api/`: rotas e composição da API.
- `backend/app/services/`: regras de negócio.
- `backend/app/repositories/`: consultas e persistência com Knex e o driver `pg`.
- `backend/app/schemas/`: contratos de saída e apresentação dos dados.
- `backend/app/db/`: conexão e configuração do PostgreSQL.
- `backend/migrations/`: migrações versionadas executadas pelo Knex.

O backend utiliza módulos JavaScript (`.js`, ESM). Os diretórios vazios de modelos e os arquivos de configuração Python foram removidos; o esquema persistido está nas migrações. As URLs e os campos retornados pela API foram preservados.

## Pré-requisitos

- Node.js 22.16 ou superior e npm.
- Docker Desktop com Docker Compose.

## Instalação

### Mobile

```powershell
cd mobile
npm install
```

O projeto usa Expo SDK 58, React Native 0.88.1 e React 19.3.0. O comando global `expo` não é necessário; use `npx expo`.

### Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Python, pip, FastAPI, SQLAlchemy e Alembic não são mais necessários para executar este projeto. A API usa `DATABASE_URL` com protocolo `postgresql://`; URLs antigas com `postgresql+psycopg://` também são aceitas para facilitar a transição. Não sobrescreva um `.env` existente com configurações próprias.

## Inicialização

### Banco e migrações

Na raiz do projeto:

```powershell
docker compose up -d banco
cd backend
npm run migrar
npm run migracoes:status
```

A migração inicial cria `usuarios` em bancos novos. Se o banco já tiver a revisão Alembic `0001_cria_usuarios`, ela valida as colunas e adota a tabela existente sem recriar registros. Tabelas sem essa versão conhecida exigem revisão do esquema antes de migrar. O histórico `alembic_version` permanece no banco como registro da migração anterior. A migração inicial não oferece reversão automática para evitar apagar usuários. Os nomes do banco, usuário e volume do Docker foram mantidos.

### Calendário vacinal no PostgreSQL

`0002_cria_calendario_vacinal.js` cria o catálogo versionado e carrega o recorte de rotina já revisado. A triagem consulta apenas as versões publicadas e as vacinas marcadas como avaliáveis, usando a data de avaliação para localizar o ano do calendário.

| Tabela | Campos usados pelo backend |
| --- | --- |
| `calendarios_vacinais` | Versão, ano, fonte, cobertura, idade máxima exclusiva, publicação e metadados do documento. |
| `vacinas_calendario` | Código da vacina por versão, nome, seção e páginas da fonte, nomes encontrados na caderneta, autorização para cálculo e definição original. |
| `doses_calendario` | Vacina e versão, ordem da dose, idade ideal e mínima, limites de idade, intervalo de rotina e orientação revisada para o fim da janela. |
| `faixas_alternativas_vacinais` | Identificador por vacina e versão, vínculo opcional com a dose, início e fim da faixa, inclusão do último dia, intervalo mínimo quando indicado, critérios, indicação de avaliação profissional, contagem no esquema e fonte. |

`0003_estrutura_faixas_vacinais.js` adota `A` para anos, `M` para meses e `D` para dias nos campos calculáveis. `P4A11M29D` representa 4 anos, 11 meses e 29 dias. A interface de cadastro pode exibir anos, meses e dias em campos separados. Nas faixas alternativas, `fim_inclusivo` indica se a data final faz parte da janela. Para uma faixa sem limite superior, deixe `idade_fim_faixa` vazio e use `fim_inclusivo: false`.

Uma mesma dose pode ter várias faixas alternativas, cada uma com suas condições. A faixa que conta para o esquema precisa apontar para uma dose de rotina. Uma dose zero pode ser registrada com `numero_dose` vazio e `contabiliza_no_esquema: false`. Os critérios dessas faixas ficam disponíveis para cadastro e revisão. A triagem automatiza as regras de rotina já revisadas.

O seed `backend/seeds/2026-importacao-revisao.json` contém as vacinas do documento fornecido e preserva as condições clínicas, as exceções e as instruções de origem para auditoria. A carga é transacional e pode ser repetida com o mesmo arquivo. Cada versão importada entra como rascunho.

```powershell
cd backend
npm run migrar
npm run calendario:carregar -- seeds/2026-importacao-revisao.json
```

Para converter outro arquivo no mesmo formato, indique o ano, o caminho de origem e um novo caminho de saída.

```powershell
npm run calendario:converter -- 2026 caminho/origem.json seeds/2026-nova-revisao.json
```

A triagem recebe data de nascimento, data da avaliação, produto, dose, data de aplicação, origem ou qualidade da leitura e confirmação da conferência da caderneta. Esses dados do atendimento são usados durante a requisição. Para ampliar a avaliação a situações especiais, o perfil precisará informar grupos clínicos relevantes, condições presentes ou desconhecidas e, conforme a regra, datas de eventos, tratamentos ou exposições. Essas decisões exigem critérios estruturados e revisados antes de publicação.

### API

```powershell
cd backend
npm run dev
```

A API ficará disponível em `http://localhost:8001`. Para iniciar sem observar alterações, use `npm start`. `PORT` e `HOST` podem ser definidos no `.env`; a API escuta na rede local por padrão. As migrações são executadas separadamente, antes de consultar usuários.

- Saúde: `GET /saude`
- Usuários: `GET /api/usuarios`
- Login provisório: `POST /api/auth/login` (ainda não autentica nem emite tokens)
- Documentação: `http://localhost:8001/docs`
- Contrato OpenAPI: `http://localhost:8001/openapi.json`

Configure `API_CORS_ORIGINS` com as URLs do Expo Web utilizadas no desenvolvimento. `/saude` confirma que o processo HTTP está respondendo; a consulta a `/api/usuarios` também depende do banco configurado e migrado. O login mobile continua sendo o protótipo local já existente.

### Aplicativo

Copie `mobile/.env.example` para `mobile/.env`. Em desenvolvimento nativo, o aplicativo troca `localhost` pelo computador que está executando o Expo e preserva a porta configurada da API. Por exemplo, `EXPO_PUBLIC_API_URL=http://localhost:8001` usa o IP do Expo com a porta 8001 no celular e mantém localhost no navegador. Uma URL explícita de rede ou de produção tem prioridade e não é alterada. Sem um endereço acessível no celular, o aplicativo apresenta uma instrução de configuração.

Mantenha `PORT` no `backend/.env` igual à porta de `EXPO_PUBLIC_API_URL`. Nesta máquina, a API foi configurada na porta **8001**, pois a 8000 pertence a outro serviço. Para acessar a API pelo celular, mantenha `HOST=0.0.0.0`, use a mesma rede do computador e teste `http://IP_DO_COMPUTADOR:8001/saude` no navegador do aparelho. Após alterar o `.env` do mobile, reinicie o Expo e recarregue o aplicativo. Em builds distribuídos, configure explicitamente a URL pública da API.

```powershell
cd mobile
npx expo start
```

Para abrir no navegador:

```powershell
npx expo start --web
```

## Verificações e testes

```powershell
cd mobile
npx expo-doctor
npx tsc --noEmit
npm test
```

```powershell
cd backend
npm test
npm audit
```

Os testes do backend usam o executor nativo do Node.js e `pg-mem`, uma dependência somente de desenvolvimento. Eles verificam respostas HTTP, consultas, restrições do banco, CORS e tratamento de erros sem alterar o PostgreSQL local. O simulador não substitui uma validação final com PostgreSQL real. Para conferir essa integração, inicie o banco, aplique as migrações e consulte `/api/usuarios` com a API em execução.

Para verificar as vulnerabilidades do mobile:

```powershell
cd mobile
npm audit
```

Não usar `npm audit fix --force` sem uma decisão explícita de compatibilidade e revisão do lockfile.

## Convenções de desenvolvimento

- Código de domínio, nomes de telas, funções, variáveis e mensagens em português brasileiro.
- Nomes exigidos pelas ferramentas permanecem no padrão da ferramenta, como `package.json`, `Router` e `useState`.
- Comentários ficam restritos a decisões ou regras que não sejam evidentes pelo código.
- Backend e mobile usam `camelCase` para funções e variáveis; os nomes de tabelas e colunas existentes são preservados.
- Toda alteração do esquema persistido deve incluir uma migração Knex.
- O mobile conversa somente com a API HTTP; não há acesso direto ao banco.
