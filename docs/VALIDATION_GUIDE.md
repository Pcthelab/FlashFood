# Guia de Teste e Validação do Simulador — FlashFood OS

Este documento descreve o **processo completo de QA / validação** que um avaliador técnico, recrutador ou testador deve seguir para validar ponta a ponta todas as regras do simulador, interface KDS, persistência e segurança.

---

## Etapa 1 — Validação Automatizada (Backend & Frontend)

Antes de abrir o navegador, valide que a camada de domínio (`CompletableFuture`, `Promise`, `SOLID`), segurança (`BCrypt`, `JWT`, `IDOR`) e compilação estão íntegras:

1. **Backend Java 21:**
   ```powershell
   .\mvnw.cmd test
   ```
   - **Esperado:** `10` testes aprovados (`AuthAndSecurityTest`, `CompletableFutureFlowTest`, `SimulationEngineTest`, `SolidPrinciplesTest`), cobrindo:
     - Registro com hash BCrypt (`$2a$12$`) e login com JWT.
     - Bloqueio de ataque **IDOR** (Usuário B tentando ler sessão do Usuário A recebe `AccessDeniedException` / HTTP `403`).
     - Resolução sequencial de `cookFuture` e `customerFuture` sem `async/await`.
     - Substituição de Liskov (LSP) com `GourmetMasterChef`.

2. **Frontend TypeScript + Vitest:**
   ```powershell
   cd frontend
   npm.cmd run build
   npm.cmd test -- --run
   ```
   - **Esperado:** `tsc -b` sem erros, build do Vite concluído e `8` testes aprovados (`promiseFlow.test.ts`, `simulationEngine.test.ts`, `solid.test.ts`).

---

## Etapa 2 — Subida da Aplicação

1. Suba o backend (`.\mvnw.cmd spring-boot:run`) e o frontend (`cd frontend ; npm.cmd run dev`), ou execute via Docker (`docker compose up --build -d`).
2. Abra a aplicação no navegador (`http://localhost:5173` ou `http://localhost:8081`).
3. **Verificação Inicial:**
   - No canto superior direito do painel de operações, observe a pílula **`API + PostgreSQL sincronizados`** (ou `API online · Faça login p/ salvar histórico`).
   - A barra superior de métricas (`StatsBar`) exibe `Pedidos do dia: 0`, `Em produção: 0`, `Mesas ocupadas: 0`, `Tempo médio: 00m 00s`, `Faturamento total: R$ 0,00`.

---

## Etapa 3 — Teste de Autenticação, Segurança e Histórico no Banco

1. Clique no ícone de usuário (canto superior direito) para abrir o modal de autenticação.
2. Na aba **Cadastrar**, crie um usuário (ex: `avaliador@flashfood.com` / `SenhaForte123!`).
   - **Esperado:** Conta criada no PostgreSQL com senha em BCrypt e login automático com JWT salvo.
3. Clique no botão **Histórico** (ícone de relógio no Header).
   - **Esperado:** O modal abre sem erros, consultando `GET /api/simulation/history` isolado para o usuário autenticado.
4. **Teste de IDOR via API (opcional com curl/Insomnia):**
   - Crie um segundo usuário B, tente consultar `/api/simulation/history/{sessionIdDoUsuarioA}` com o token de B.
   - **Esperado:** Resposta `403 Forbidden` em JSON limpo, sem vazar stacktrace.

---

## Etapa 4 — Teste de Lançamento Manual (Sem Disparo Automático)

Valida que lançar uma comanda manual **não** aciona criação infinita de pedidos fantasmas:

1. Clique em **`Nova comanda`** (botão âmbar no Header ou no banner inicial).
2. Escolha canal **`TOTVS · Salão`**, informe **Mesa `07`**, cliente `Rafael`, pagamento **`Pix`**, adicione `1x Smash Burger Clássico` e `1x Refrigerante Lata 350ml` e clique em **`Enviar para cozinha`**.
3. **Esperado na aba `Cozinha`:**
   - Apenas **1 pedido (`#1`)** entra na operação.
   - Nenhum outro pedido automático aparece após 3s, 6s ou 10s.
   - O card passa por **Fila de entrada** ➔ **Em Preparo** (exibindo `Cozinheiro: Chef Gordon`) ➔ **Pronto · Expedição**.
4. **Teste de Prioridade iFood:**
   - Lance uma comanda **`TOTVS · Salão`** (Mesa `02`) e em seguida uma **`iFood Delivery`** (`Mariana #4821`).
   - **Esperado:** O card do iFood exibe tarja lateral vermelha e selo `iFood Delivery · Motoboy a caminho`, ficando posicionado com prioridade na coluna da cozinha.

---

## Etapa 5 — Teste de Salão Dinâmico & Liberação de Mesa

1. Clique na aba **`Salão & Mesas`**.
2. Observe as mesas exibidas:
   - **Esperado:** Somente as mesas com comandas ativas aparecem (ex: `Mesa 02`, `Mesa 07` — sem cards de mesas vazias ou limite artificial de 12 mesas).
   - Pedidos ainda na cozinha aparecem como **`Aguardando pedido`** (âmbar); pedidos entregues aparecem como **`Servidos`** (verde) com contador de tempo na mesa.
3. Clique em **`Liberar mesa`** em uma mesa servida.
   - **Esperado:** A mesa sai do salão imediatamente e o horário de liberação (`Mesa liberada HH:MM:SS`) passa a constar na auditoria.

---

## Etapa 6 — Teste de Auditoria (`Concluídos & Pagos`)

1. Clique na aba **`Concluídos & Pagos`**.
2. **Esperado:**
   - Os cards no topo mostram `Faturamento fechado`, `Pedidos concluídos`, `Ticket médio` e `Ciclo médio`.
   - Cada linha exibe `#pedido`, origem (`Mesa XX`, `iFood` ou `Balcão`), itens detalhados com quantidades e valores em `R$`, linha do tempo completa (`Pedido -> Cozinha -> Pago`), forma de pagamento e selo `Pago`.

---

## Etapa 7 — Teste de Stress Test, Validação de Intervalos e Dual-Promise

1. Clique no ícone de engrenagem (**Ajustes da operação**) para abrir a aba **`Simulador & Stress Test`** da gaveta.
2. **Validação de Erros (User Story #2):**
   - Digite `0.1` em *Chegada de clientes (s)* ou `90` em *Preparo da cozinha (s)*.
   - **Esperado:** Mensagens de alerta claras em vermelho abaixo dos campos e bloqueio do botão de início até corrigir.
3. **Cenário de Sobrecarga + Velocidade:**
   - Clique no preset **`Sobrecarga`** (`0.9s` chegada / `4.5s` chapa), selecione velocidade **`5x`** e clique em **`Iniciar simulação contínua`**.
4. Vá para a aba **`Fluxo & Promises`**:
   - **Esperado:**
     - Alerta de gargalo no topo indicando que a taxa de entrada por minuto supera a capacidade da cozinha.
     - As 5 estações exibem contagens em tempo real (`Fila de Entrada`, `Caixa / Pedido`, `Cozinha` com lista sequencial de espera, `Retirada`, `Salão`).
     - O inspetor **Dual-Promise** mostra cada ticket evoluindo de `PENDING` ➔ `FULFILLED` primeiro em `cookPromise` e depois em `customerPromise`.
5. Clique em **`Parar tudo`** na gaveta (ou pause o fluxo contínuo) e confirme que todas as contagens param imediatamente e **`Reiniciar turno`** zera o estado para um novo teste.
