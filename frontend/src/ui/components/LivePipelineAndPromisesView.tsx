import { useState, type FC } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  GitCommit,
  PackageCheck,
  ShieldCheck,
  Terminal,
  UserCheck,
  Users,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react'
import type {
  ICook,
  ICustomer,
  IOrderTaker,
  IOrderTicket,
  IServer,
  PromiseStatus,
} from '../../domain'
import type { EventLogEntry } from '../hooks/useSimulation'

interface LivePipelineAndPromisesViewProps {
  orderLineCount: number
  arrivalQueue: ICustomer[]
  currentOrderBeingTaken: number | null
  orderTaker: IOrderTaker | null
  cookingOrderNumber: number | null
  waitingOrders: IOrderTicket[]
  cook: ICook | null
  pickupOrderNumber: number | null
  servingLineCount: number
  servingLineCustomers: ICustomer[]
  server: IServer | null
  diningCustomers: ICustomer[]
  activeTickets: IOrderTicket[]
  logs: EventLogEntry[]
  arrivalIntervalSec: number
  cookIntervalSec: number
  isRunning: boolean
}

const CATEGORY_LABELS: Record<EventLogEntry['category'], string> = {
  SYSTEM: 'Sistema',
  CUSTOMER: 'Cliente',
  ORDER_TAKER: 'Atendimento',
  COOK: 'Cozinha',
  SERVER: 'Balcão',
  PROMISE: 'Andamento',
}

export const LivePipelineAndPromisesView: FC<LivePipelineAndPromisesViewProps> = ({
  orderLineCount,
  arrivalQueue,
  currentOrderBeingTaken,
  orderTaker,
  cookingOrderNumber,
  waitingOrders,
  cook,
  pickupOrderNumber,
  servingLineCount,
  servingLineCustomers,
  server,
  diningCustomers,
  activeTickets,
  logs,
  arrivalIntervalSec,
  cookIntervalSec,
  isRunning,
}) => {
  const [stageFilter, setStageFilter] = useState<'ALL' | 'PENDING' | 'FULFILLED'>('ALL')

  const arrivalPerMin = Math.round(60 / Math.max(0.3, arrivalIntervalSec))
  const cookPerMin = Math.round(60 / Math.max(0.3, cookIntervalSec))
  const hasKitchenBottleneck = isRunning && (waitingOrders.length >= 3 || arrivalPerMin > cookPerMin)

  const filteredTickets = activeTickets
    .slice()
    .reverse()
    .filter((ticket) => {
      if (stageFilter === 'PENDING') {
        return ticket.cookPromiseStatus === 'PENDING' || ticket.customerPromiseStatus === 'PENDING'
      }
      if (stageFilter === 'FULFILLED') {
        return ticket.cookPromiseStatus === 'FULFILLED' && ticket.customerPromiseStatus === 'FULFILLED'
      }
      return true
    })

  const renderStepBadge = (status: PromiseStatus) => {
    if (status === 'FULFILLED') {
      return (
        <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
          <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Concluído
        </span>
      )
    }
    if (status === 'REJECTED') {
      return (
        <span className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
          <XCircle className="h-3 w-3 text-rose-600" /> Cancelado
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
        <Clock className="h-3 w-3 text-amber-600" /> Em andamento
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header & Bottleneck Alert */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-stone-900">
            Acompanhamento do Fluxo da Loja
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Visão completa de cada setor do restaurante em tempo real: da entrada do pedido até a cozinha, balcão e entrega.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
            hasKitchenBottleneck
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {hasKitchenBottleneck ? (
            <>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>
                Atenção na cozinha: chegando {arrivalPerMin} pedidos/min e saindo {cookPerMin}/min
              </span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>
                Ritmo equilibrado ({arrivalPerMin} entrada/min · {cookPerMin} preparo/min)
              </span>
            </>
          )}
        </div>
      </div>

      {/* 5 Workstations Readout */}
      <section aria-label="Setores da operação" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {/* 1. Order Line */}
        <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-600">
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-amber-600" /> 1. Fila de Entrada
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-xs font-bold text-amber-900">
              {orderLineCount}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">Aguardando atendimento:</p>
          <div className="mt-2 min-h-[44px] space-y-1 text-xs">
            {arrivalQueue.length === 0 ? (
              <span className="text-stone-400">Ninguém aguardando</span>
            ) : (
              arrivalQueue.slice(0, 3).map((c) => (
                <div key={c.id} className="truncate rounded bg-stone-50 px-2 py-1 text-stone-700">
                  {c.name}
                </div>
              ))
            )}
          </div>
        </article>

        {/* 2. Order Taking */}
        <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-600">
            <span className="flex items-center gap-1.5">
              <UserCheck className="h-4 w-4 text-amber-600" /> 2. Caixa / Registro
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                currentOrderBeingTaken !== null
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-stone-100 text-stone-500'
              }`}
            >
              {currentOrderBeingTaken !== null ? `#${currentOrderBeingTaken}` : 'Livre'}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">
            Atendente: <span className="font-medium text-stone-700">{orderTaker?.name ?? 'Atendente'}</span>
          </p>
          <div className="mt-2 rounded bg-stone-50 px-2.5 py-2 text-xs text-stone-700">
            {orderTaker?.isBusy && orderTaker.currentCustomer
              ? `Registrando: ${orderTaker.currentCustomer.name}`
              : 'Caixa livre para próximo pedido'}
          </div>
        </article>

        {/* 3. Kitchen */}
        <article className="rounded-xl border border-orange-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-orange-900">
            <span className="flex items-center gap-1.5">
              <ChefHat className="h-4 w-4 text-orange-600" /> 3. Cozinha
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-xs font-bold ${
                cookingOrderNumber !== null
                  ? 'bg-orange-100 text-orange-900'
                  : 'bg-stone-100 text-stone-500'
              }`}
            >
              {cookingOrderNumber !== null ? `#${cookingOrderNumber}` : 'Livre'}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">
            {cook?.name ?? 'Chef Gordon'} · Na fila: <strong className="font-mono text-stone-800">{waitingOrders.length}</strong>
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {waitingOrders.length === 0 ? (
              <span className="text-xs text-stone-400">Nenhum pedido na fila da cozinha</span>
            ) : (
              waitingOrders.map((t) => (
                <span
                  key={t.orderNumber}
                  className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-900"
                >
                  #{t.orderNumber}
                </span>
              ))
            )}
          </div>
        </article>

        {/* 4. Pickup */}
        <article className="rounded-xl border border-emerald-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
            <span className="flex items-center gap-1.5">
              <PackageCheck className="h-4 w-4 text-emerald-600" /> 4. Balcão / Entrega
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-xs font-bold ${
                pickupOrderNumber !== null
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-stone-100 text-stone-500'
              }`}
            >
              {pickupOrderNumber !== null ? `#${pickupOrderNumber}` : 'Nenhum'}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">
            {server?.name ?? 'Garçom'} · Aguardando retirada:{' '}
            <strong className="font-mono text-stone-800">{servingLineCount}</strong>
          </p>
          <div className="mt-2 min-h-[36px] text-xs text-stone-600">
            {servingLineCustomers.length > 0
              ? `Pedidos aguardando: ${servingLineCustomers
                  .slice(0, 3)
                  .map((c) => `#${c.orderTicket?.orderNumber ?? '?'}`)
                  .join(', ')}`
              : 'Balcão livre'}
          </div>
        </article>

        {/* 5. Dining */}
        <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
            <span className="flex items-center gap-1.5">
              <UtensilsCrossed className="h-4 w-4 text-rose-600" /> 5. Salão
            </span>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 font-mono text-xs font-bold text-rose-900">
              {diningCustomers.length}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">Clientes consumindo agora:</p>
          <div className="mt-2 min-h-[36px] space-y-1 text-xs">
            {diningCustomers.length === 0 ? (
              <span className="text-stone-400">Salão vazio</span>
            ) : (
              diningCustomers.slice(0, 2).map((c) => (
                <div key={c.id} className="truncate rounded bg-stone-50 px-2 py-1 text-stone-700">
                  {c.name}
                </div>
              ))
            )}
          </div>
        </article>
      </section>

      {/* Bottom Split: Order Progress & Event Log */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Step-by-step Order Progress */}
        <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <GitCommit className="h-4 w-4 text-amber-600" />
              <div>
                <h3 className="text-sm font-semibold text-stone-900">
                  Andamento por Pedido
                </h3>
                <p className="text-[11px] text-stone-500">
                  Acompanhe quando a cozinha conclui o prato e quando o cliente recebe o pedido.
                </p>
              </div>
            </div>

            <div className="flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs">
              {(['ALL', 'PENDING', 'FULFILLED'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setStageFilter(mode)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    stageFilter === mode
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {mode === 'ALL' ? 'Todos' : mode === 'PENDING' ? 'Em andamento' : 'Concluídos'}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
            {filteredTickets.length === 0 ? (
              <p className="py-10 text-center text-xs text-stone-400">
                Nenhum pedido neste filtro até o momento.
              </p>
            ) : (
              filteredTickets.map((ticket) => (
                <div
                  key={ticket.orderNumber}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-stone-200 bg-stone-50/60 p-3 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-stone-900">
                        #{ticket.orderNumber}
                      </span>
                      <span className="truncate font-medium text-stone-700">
                        {ticket.customerName}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-stone-500">
                      {ticket.items.map((i) => i.name).join(', ')}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <div className="text-right">
                      <span className="mb-0.5 block text-[10px] font-medium text-stone-500">
                        Preparo na cozinha
                      </span>
                      {renderStepBadge(ticket.cookPromiseStatus)}
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
                    <div className="text-right">
                      <span className="mb-0.5 block text-[10px] font-medium text-stone-500">
                        Entrega ao cliente
                      </span>
                      {renderStepBadge(ticket.customerPromiseStatus)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Live Event Log */}
        <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-stone-900">Histórico de Atividades</h3>
            </div>
            <span className="font-mono text-[11px] text-stone-500">{logs.length} registros</span>
          </div>

          <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {logs.length === 0 ? (
              <p className="py-10 text-center text-xs text-stone-400">
                As etapas do atendimento aparecerão aqui em tempo real quando um pedido for lançado.
              </p>
            ) : (
              logs.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-stone-100 bg-stone-50 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                      {CATEGORY_LABELS[entry.category]}
                    </span>
                    <span className="font-mono text-[10px] text-stone-400">
                      {new Date(entry.timestamp).toLocaleTimeString('pt-BR')}
                    </span>
                  </div>
                  <p className="mt-0.5 font-medium text-stone-800">{entry.message}</p>
                  {entry.details && (
                    <p className="mt-0.5 text-[11px] text-stone-500">{entry.details}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
