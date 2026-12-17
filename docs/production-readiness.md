# Prontidão para operação em restaurante

## O que existe hoje

- `frontend/src/App.tsx`: shell da interface para Cozinha, Salão, Concluídos e Acompanhamento, alimentado pelo estado da simulação local.
- `frontend/src/domain`: motor de simulação, modelos e serviços usados pela interface para avançar os pedidos pelas etapas.
- `backend/src/main/java/com/flashfood/controller`: endpoints de autenticação, consulta de produtos e controle de sessões simuladas.
- `backend/src/main/resources/db/migration`: versionamento do esquema via Flyway; a migração `V2` carrega um catálogo demonstrativo. Bancos não vazios sem histórico Flyway são baselineados em `1` e passam pela validação de esquema do Hibernate.
- `backend/src/main/java/com/flashfood/service/SimulationService.java`: mantém o engine simulado em memória por usuário e persiste resumos das sessões encerradas. A rota de simulação só é registrada quando `FLASHFOOD_SIMULATION_ENABLED=true`.
- `backend/src/main/java/com/flashfood/model`: entidades persistidas de usuários, catálogo e sessões, além de entidades legadas relacionadas a pedidos simulados. O caminho atual não persiste cada pedido de operação como registro durável.
- `docker-compose.yml`: frontend servido por Nginx, API Spring, banco Postgres, health checks e credenciais externas ao repositório. A porta do banco é publicada em `5432` para desenvolvimento local.

O pacote sobe a interface e a API existente. Ele **não está pronto para processar pedidos reais**: a criação manual e a geração contínua de pedidos são demonstrações; não há endpoint autenticado para ingestão de pedidos de restaurante, armazenamento durável do ciclo real do pedido, nem adaptadores de fornecedores. A interface ainda pode operar localmente sem API para demonstrar o fluxo.

## Fluxo recomendado em uma lanchonete

O PDV continua sendo a fonte de verdade para cadastro, preço, pagamento e fechamento fiscal. O FlashFood recebe eventos/pedidos do PDV ou de um agregador autorizado e os projeta na cozinha. Para um sistema fechado sem API, primeiro confirme com o fornecedor se existe exportação automática, webhook, API, conector certificado ou integração via agregador. Arquivo CSV manual pode servir para cadastro e reconciliação, mas não é substituto seguro para sincronização de pedidos ao vivo.

Antes de escolher um conector, obtenha do restaurante e do fornecedor:

1. Nome e versão do PDV/tablet/marketplace, loja/unidade e responsável técnico.
2. Documentação oficial disponível, acesso de sandbox/homologação e credenciais próprias da unidade.
3. Eventos disponíveis (novo pedido, alteração, cancelamento, pagamento, pronto/entregue) e prazos para confirmar recebimento.
4. Como são representados adicionais, observações, combos, descontos, taxas, retirada, delivery, mesa e cliente.
5. Qual sistema controla o estado final e como agir quando internet ou integração falhar.

Não se deve pedir senha da conta do operador nem raspar a interface do tablet. Use API/webhook oficial, credenciais restritas e armazenamento de segredos fora do código.

### Caminho por fornecedor

- **iFood:** o portal oficial orienta começar com aplicativo/loja de teste, concluir o fluxo, criar o app de produção e passar pela homologação antes de solicitar acesso às lojas; informa requisitos de CNPJ/CNAE para desenvolvedores. Os eventos podem chegar via webhook ou polling. Como a entrega do webhook é pelo menos uma vez, a inbox precisa deduplicar; valide também o header `X-IFood-Signature`. Consulte [iFood Developer](https://developer.ifood.com.br/pt-BR), [guia de eventos](https://developer.ifood.com.br/en-US/docs/food/guides/modules/events/intro), [visão de webhook](https://developer.ifood.com.br/en-US/docs/food/guides/modules/events/webhook-overview) e [assinatura do webhook](https://developer.ifood.com.br/en-US/docs/food/guides/modules/events/webhook-signature).
- **TOTVS Chef:** confirme modelo, release, licença de Pedidos Online e serviços habilitados com a unidade e o suporte TOTVS. A documentação oficial descreve pedidos iFood integrados ao PDV-Entrega sob pré-requisitos específicos e mantém documentação/lista de integrações de parceiros. Pergunte primeiro qual interface oficial existe para disponibilizar os pedidos ao FlashFood; o catálogo de APIs do ChefWeb, por si só, não prova que a unidade possua uma API de eventos de pedidos habilitada. Veja [pré-requisitos da integração iFood no TOTVS Chef](https://tdn-homolog.totvs.com/display/public/TChef/iFood) e [integrações via Pedidos Online](https://tdn-homolog.totvs.com/plugins/viewsource/viewpagesrc.action?pageId=463803539).
- **Outros PDVs/tablets:** não presuma que exportar uma planilha forneça novos pedidos em tempo real. Peça ao fornecedor API/webhook, conector certificado, ou um agregador que já entregue o canal; CSV serve melhor para catálogo e reconciliação.

## Próxima arquitetura de aplicação

Separar o domínio do fornecedor do modelo canônico do FlashFood:

```text
PDV / iFood / agregador
        │ webhook/API autenticada
        ▼
Integration adapters ──► inbox durável + deduplicação
                                  │
                                  ▼
                         Order application service
                                  │ transação
                    pedido + itens + eventos de estado
                                  │
                       outbox / atualização ao vivo
                                  ▼
                         KDS, salão e histórico
```

Cada conector deve traduzir para um contrato canônico versionado contendo, no mínimo: `restaurantId`, `source`, `externalOrderId`, `orderNumber`, canal, mesa/cliente quando aplicável, itens com IDs/nome/quantidade/preço e modificadores, valores, moeda, observações, timestamps do fornecedor e estado. Guarde o identificador externo com restrição única por origem/unidade para que reenvios não dupliquem comandas. Preserve os IDs e timestamps da origem para auditoria.

Estados internos devem ser independentes dos estados do fornecedor e mapeados por adaptador. Assinatura/verificação do webhook, idempotência, retentativas, fila de falhas, autorização por unidade, trilha de auditoria e reconciliação são requisitos antes de liberar o KDS para produção. Atualizações de estado devem retornar ao sistema de origem somente quando o contrato do fornecedor permitir.

## Riscos que ainda impedem o go-live

- **Persistência do pedido real:** o modelo atual está amarrado à sessão de simulação. Criar agregado `RestaurantOrder` e migrações versionadas antes de receber pedidos.
- **Multiunidade e isolamento:** não existe tenancy por restaurante/unidade nas tabelas e autorização. Vincular usuário, credenciais, pedidos, catálogo e mesas a uma unidade e testar isolamento.
- **Banco/migrações:** a instalação nova usa Flyway e Hibernate `validate`. A primeira migração reflete o esquema legado, inclusive tabelas de simulação. Em banco existente, valide a compatibilidade com o esquema de origem e faça backup/restore de ensaio antes do piloto.
- **Integração e falhas:** não há inbox/outbox, idempotência, assinatura de webhook nem painel de saúde/reprocessamento por fornecedor.
- **Operação local:** validar rede e Wi-Fi da loja, tablet/tela KDS, impressoras se necessárias, alertas sonoros, queda de internet, recuperação após reinício e suporte fora do horário.
- **Segurança e privacidade:** cadastro público está habilitado na configuração atual e precisa ser substituído por convite/admin antes do piloto. Revisar papéis e permissões, rotação de segredos, política de retenção de dados pessoais, logs sem payload sensível, TLS e backups criptografados.
- **Receita e pagamento:** a aplicação não é adquirente nem sistema fiscal. Não registrar pedido como pago até receber confirmação do sistema que efetivamente processou o pagamento.

## Plano de implementação sugerido

1. Escolher uma loja-piloto e um único sistema de origem; conseguir documentação, sandbox e aprovação do fornecedor.
2. Definir contrato canônico, estados, política de cancelamento/alteração e limites de autoridade entre PDV e KDS.
3. Construir persistência de pedidos reais com migrações, isolamento por unidade, idempotência e trilha de eventos.
4. Implementar um adaptador e autenticação de webhook/API; observar eventos sem enviar comandos de volta inicialmente.
5. Fazer homologação com reenvio, atraso, pedido alterado/cancelado, duplicidade, indisponibilidade e reconciliação com o caixa.
6. Executar piloto com fallback operacional acordado, monitorar perdas/atrasos e só então liberar novas unidades ou canais.

## Entrega técnica deste repositório

`docker compose up --build` sobe UI, backend e banco. `JWT_SECRET` e senha do Postgres são obrigatórios e ficam fora do Git. A API de simulação e o cadastro público estão habilitados na configuração atual; o catálogo recebe produtos demonstrativos por migração. CORS usa origens configuradas.

Isso torna o pacote reproduzível para desenvolvimento/homologação, mas não constitui certificação de produção. Antes de usar dados de uma loja, substituir a inicialização Hibernate por migrações revisadas, configurar TLS/domínio/segredos e completar os itens acima.
