# FlashFood OS

**FlashFood OS** é um protótipo de operação de restaurante que reúne cozinha, salão, acompanhamento do fluxo e fechamento do turno em uma única interface. O projeto demonstra como pedidos podem avançar entre etapas e como a equipe pode acompanhar o ritmo da operação.

> **Estado atual:** este repositório é uma demonstração com simulação local, não um sistema de ponto de venda pronto para operar em uma lanchonete. A interface permite escolher origens como iFood, TOTVS e balcão para representar pedidos, mas ainda não se conecta a esses serviços, a terminais de pagamento ou a sistemas fiscais. Consulte [Limitações e integrações](#limitações-e-integrações) antes de avaliar uso operacional.

## Capturas de tela

As capturas abaixo mostram a interface incluída neste projeto. Os dados e pedidos exibidos são demonstrativos.

### Cozinha

![Tela de cozinha com fila de entrada, pedidos em preparo e prontos para retirada](docs/screenshots/02-kds-cozinha.png)

<details>
<summary>Ver as demais telas</summary>

#### Acesso

![Tela de acesso do FlashFood OS](docs/screenshots/01-login.png)

#### Salão e mesas

![Visão das mesas ativas e seus pedidos](docs/screenshots/03-salao-mesas.png)

#### Concluídos e pagos

![Histórico demonstrativo de pedidos concluídos e pagos](docs/screenshots/04-concluidos-pagos.png)

#### Acompanhamento do fluxo

![Visão de acompanhamento do fluxo de operação](docs/screenshots/05-acompanhamento-fluxo.png)

</details>

## O que é possível explorar

- **Cozinha:** acompanhe pedidos na fila de entrada, em preparo e prontos para retirada. Os cartões exibem itens, origem, tempo decorrido e responsável quando aplicável.
- **Salão e mesas:** veja mesas ocupadas, clientes, itens e tempo de permanência. A ocupação é derivada dos pedidos ativos da simulação.
- **Concluídos e pagos:** consulte pedidos encerrados na sessão demonstrativa, incluindo itens, valores, forma de pagamento e horários registrados pelo fluxo simulado.
- **Acompanhamento:** observe etapas operacionais, pedidos em andamento e o histórico de eventos apresentado pela simulação.
- **Nova comanda:** injete um pedido manual de demonstração com origem e itens selecionados. Isso não envia o pedido para serviços externos.
- **Simulação contínua:** ative a chegada automática de pedidos e ajuste parâmetros do fluxo para explorar cenários de carga.
- **Métricas:** acompanhe contagens e indicadores calculados sobre os dados da sessão atual.
- **Acesso e catálogo:** use autenticação JWT no backend e consulte o catálogo demonstrativo de produtos.

## Fluxo demonstrado

```text
Entrada do pedido
       |
       v
Fila de entrada -> Em preparo -> Pronto para retirada
                                      |
                                      v
                             Salão / consumo
                                      |
                                      v
                             Concluído e pago
```

As transições e os tempos são conduzidos pelo motor de simulação do frontend. O comportamento é útil para demonstrar a experiência e exercitar o fluxo, mas não representa integração com uma cozinha, caixa ou plataforma de delivery reais.

## Arquitetura

```mermaid
flowchart LR
    UI[Interface React] --> Engine[Motor de simulação no navegador]
    UI --> API[API Spring Boot]
    API --> Auth[Autenticação e usuários]
    API --> Catalogo[Catálogo de produtos]
    API --> Sim[Controle e resumo de sessões simuladas]
    API --> DB[(PostgreSQL)]
```

O frontend controla o estado operacional detalhado da simulação no navegador. Quando a API está disponível, o hook de simulação também envia comandos e consulta endpoints do backend. O backend fornece autenticação, catálogo e operações de sessão; a tela não consome atualmente os endpoints WebSocket configurados no servidor.

### Estrutura do repositório

```text
FlashFood/
├── backend/
│   └── src/main/java/com/flashfood/
│       ├── controller/       # Endpoints REST de autenticação, catálogo e simulação
│       ├── service/          # Casos de uso e regras de aplicação
│       ├── domain/           # Configuração e componentes de domínio
│       ├── model/            # Entidades persistidas
│       ├── repository/       # Acesso a dados
│       ├── security/         # JWT, filtro e principal autenticado
│       └── infrastructure/   # Infraestrutura, incluindo configuração WebSocket
├── frontend/
│   └── src/
│       ├── domain/            # Motor, modelos, eventos e catálogo local
│       ├── ui/components/     # Telas, cartões e componentes de operação
│       ├── ui/hooks/          # Estado de simulação e relógio
│       └── tests/             # Testes do frontend
├── docs/
│   └── screenshots/           # Capturas de tela usadas neste README
├── docker-compose.yml
└── pom.xml
```

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Interface | React 19, TypeScript, Vite, Tailwind CSS 4, Lucide React |
| Testes e qualidade | Vitest, Oxlint |
| API | Java 21, Spring Boot 3, Spring Security, JWT |
| Persistência | PostgreSQL 16, Spring Data JPA, Flyway |
| Ambiente local | Docker Compose |

## Executar localmente

### Requisitos

- Node.js e npm compatíveis com a versão atual do Vite do projeto.
- Java 21.
- Apache Maven 3.9 ou superior, para executar o backend fora do Docker.
- Docker Desktop com Docker Compose, para executar o PostgreSQL e/ou a stack completa.

### Opção 1: interface e backend em desenvolvimento

Na primeira execução, crie `.env` e configure senhas locais para o banco e JWT. O arquivo é ignorado pelo Git:

```powershell
Copy-Item .env.example .env
```

Edite `.env` para substituir os valores de exemplo antes de iniciar o PostgreSQL:

```powershell
docker compose up -d postgres
```

Inicie o backend a partir do módulo `backend`. Configure as credenciais no terminal antes de iniciar (use os mesmos valores do seu PostgreSQL local):

```powershell
$env:SPRING_DATASOURCE_PASSWORD = "a-mesma-senha-configurada-em-POSTGRES_PASSWORD"
$env:JWT_SECRET = "gere-uma-chave-aleatoria-com-pelo-menos-32-bytes"
cd backend
mvn spring-boot:run
```

Em outro terminal, na raiz do repositório, instale as dependências e inicie o frontend:

```powershell
cd frontend
npm ci
npm run dev
```

O Vite disponibiliza a interface em `http://localhost:5173` e encaminha chamadas `/api` e `/actuator` para o backend em `http://localhost:8080`.

### Opção 2: stack Docker Compose

Crie o arquivo local de ambiente a partir do exemplo e substitua os segredos:

```powershell
Copy-Item .env.example .env
```

Defina pelo menos `POSTGRES_PASSWORD` e `JWT_SECRET` em `.env` com valores aleatórios e exclusivos para o seu ambiente. Depois, suba os serviços:

```powershell
docker compose up --build -d
```

A interface ficará disponível em `http://localhost:8081`; ela encaminha as chamadas da API e de saúde para o backend dentro da rede Docker. O PostgreSQL fica disponível apenas na máquina local, em `localhost:5432`. Para encerrar os serviços:

```powershell
docker compose down
```

O Compose atual habilita simulação e cadastro público. Não publique essa configuração na internet sem revisar autenticação, cadastro, CORS, persistência e controles operacionais.

## Configuração

O arquivo `.env.example` documenta as variáveis consumidas pelo Docker Compose:

| Variável | Uso |
| --- | --- |
| `POSTGRES_PASSWORD` | Senha do banco de dados local |
| `JWT_SECRET` | Segredo usado para assinar tokens JWT |
| `APP_PORT` | Porta publicada para a interface; padrão `8081` |
| `CORS_ALLOWED_ORIGINS` | Origens permitidas pelo backend |

O backend também permite habilitar ou desabilitar a API de simulação e o cadastro público por propriedades Spring (`flashfood.simulation.enabled` e `flashfood.auth.self-registration-enabled`). No Compose atual, ambas as funcionalidades estão habilitadas.

## API disponível

As rotas de simulação exigem autenticação e só são registradas quando `flashfood.simulation.enabled=true`. Os nomes e parâmetros abaixo correspondem aos controllers do backend.

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Cria usuário, se o cadastro estiver habilitado |
| `POST` | `/api/auth/login` | Autentica e retorna dados/token de acesso |
| `GET` | `/api/auth/me` | Retorna o usuário autenticado |
| `GET` | `/api/products` | Lista produtos ativos do catálogo |
| `POST` | `/api/simulation/start` | Inicia uma sessão simulada |
| `POST` | `/api/simulation/stop` | Encerra a sessão ativa e registra seu resumo |
| `POST` | `/api/simulation/reset` | Reinicia o estado da simulação do usuário |
| `POST` | `/api/simulation/spawn` | Solicita a geração de um cliente na sessão simulada |
| `POST` | `/api/simulation/tables/{tableNumber}/release` | Libera uma mesa na simulação |
| `PATCH` | `/api/simulation/speed?speed={valor}` | Atualiza a velocidade da simulação |
| `GET` | `/api/simulation/snapshot` | Consulta o retrato atual da sessão simulada |
| `GET` | `/api/simulation/history` | Lista resumos das sessões do usuário autenticado |
| `GET` | `/api/simulation/history/{id}` | Consulta um resumo de sessão pertencente ao usuário |

O endpoint de saúde do Spring Boot é disponibilizado pelo Actuator em `/actuator/health`.

## Comandos de desenvolvimento

Na pasta `frontend`:

```powershell
npm run build
npm run lint
npm test
```

Na raiz do repositório:

```powershell
mvn -f backend/pom.xml test
```

## Limitações e integrações

- **Pedidos e etapas operacionais:** são mantidos no estado em memória do motor de simulação do navegador. Atualizar ou fechar a página reinicia esse estado.
- **Persistência do backend:** usuários, catálogo e resumos de sessões são persistidos no PostgreSQL. O caminho atual da simulação não grava cada pedido e seus itens como registros operacionais; portanto, o histórico detalhado de pedidos da interface não é um livro-caixa persistente.
- **Origens de pedidos:** iFood, TOTVS e balcão são opções demonstrativas. Não há conexão com APIs de delivery, ERP, PDV, impressoras ou terminais de pagamento.
- **Pagamento:** valores, horários e formas de pagamento são dados do fluxo demonstrativo. Não há cobrança nem confirmação por adquirente ou PSP.
- **Tempo real:** o backend inclui configuração WebSocket, mas o frontend atual não consome esse canal.
- **Operação real:** ainda são necessários desenho de integração, persistência transacional dos pedidos, reconciliação de pagamentos, gestão de cardápio e disponibilidade, observabilidade, implantação segura e validação com os fornecedores e equipamentos usados pelo restaurante.

Para integrar uma operação real, o próximo passo é definir um contrato canônico de pedido e selecionar uma fonte de entrada suportada por cada parceiro (API oficial, webhook, integração homologada ou conector do PDV). A integração deve tratar autenticação e segredos no backend, idempotência, reenvio seguro, cancelamentos, indisponibilidade e reconciliação, além de persistir cada transição com data e responsável. Não se deve automatizar scraping ou depender de credenciais pessoais de operadores.

## Licença

Nenhuma licença de distribuição foi identificada neste repositório. Defina e inclua uma licença antes de publicar ou permitir reutilização externa do código.
