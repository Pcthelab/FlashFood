import type { FC } from 'react'
import { Check, Clock3, CreditCard, ReceiptText, ShoppingBag, Timer, Wallet } from 'lucide-react'
import type { IOrderTicket } from '../../domain'

interface CompletedOrdersViewProps { orders: IOrderTicket[] }

const formatCycle = (ms: number) => {
  const minutes = Math.max(0, Math.floor(ms / 60_000))
  const seconds = Math.max(0, Math.floor((ms % 60_000) / 1000))
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`
}
const formatTableTime = (order: IOrderTicket) => order.tableReleasedAt ? formatCycle(order.tableReleasedAt - order.createdAt) : null
const time = (value?: number) => value ? new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const tableNumber = (name: string) => name.match(/mesa\s*0?(\d+)/i)?.[1]
const origin = (name: string) => {
  if (/ifood/i.test(name)) return { label: 'iFood', style: 'border-red-200 bg-red-50 text-red-800' }
  if (/rappi/i.test(name)) return { label: 'Rappi', style: 'border-red-200 bg-red-50 text-red-800' }
  if (/retirada balcão|balcão/i.test(name)) return { label: 'Balcão', style: 'border-amber-200 bg-amber-50 text-amber-900' }
  return { label: 'Salão', style: 'border-rose-200 bg-rose-50 text-rose-800' }
}
const personLabel = (name: string) => name.replace(/mesa\s*0?\d+\s*\(salão\)\s*·?\s*/i, '').replace(/mesa\s*0?\d+\s*·\s*/i, '').replace(/\s*·\s*salão\s*$/i, '').trim()

export const CompletedOrdersView: FC<CompletedOrdersViewProps> = ({ orders }) => {
  const completed = orders.filter((order) => order.status === 'COMPLETED').sort((a, b) => (b.paidAt ?? b.pickedUpAt ?? 0) - (a.paidAt ?? a.pickedUpAt ?? 0))
  const closedRevenue = completed.reduce((sum, order) => sum + order.totalPrice, 0)
  const averageTicket = completed.length ? closedRevenue / completed.length : 0
  const averageCycle = completed.length ? completed.reduce((sum, order) => sum + ((order.paidAt ?? order.pickedUpAt ?? order.createdAt) - order.createdAt), 0) / completed.length : 0
  const metrics = [
    { label: 'Faturamento fechado', value: money(closedRevenue), icon: Wallet, valueStyle: 'text-emerald-800' },
    { label: 'Pedidos concluídos', value: String(completed.length), icon: ShoppingBag, valueStyle: 'text-stone-900' },
    { label: 'Ticket médio', value: money(averageTicket), icon: CreditCard, valueStyle: 'text-stone-900' },
    { label: 'Ciclo médio', value: formatCycle(averageCycle), icon: Timer, valueStyle: 'text-stone-900' },
  ]

  return (
    <section aria-label="Pedidos concluídos e pagos">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-semibold tracking-tight text-stone-900">Concluídos & Pagos</h2><p className="mt-1 text-sm text-stone-500">Fechamento e auditoria dos pedidos deste turno.</p></div>
        <span className="rounded-md border border-stone-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-stone-500">{completed.length} pedidos</span>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, valueStyle }) => <div key={label} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm"><p className="flex items-center gap-2 text-xs text-stone-500"><Icon className="h-4 w-4 text-amber-600" />{label}</p><p className={`mt-2 text-lg font-semibold tabular-nums ${valueStyle}`}>{value}</p></div>)}
      </div>
      {completed.length ? (
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
          <div className="hidden grid-cols-[100px_150px_minmax(220px,1fr)_minmax(240px,1fr)_120px] gap-4 border-b border-stone-200 bg-stone-50 px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-stone-500 lg:grid"><span>Pedido</span><span>Origem</span><span>Itens</span><span>Horários</span><span className="text-right">Pago</span></div>
          {completed.map((order) => {
            const paidAt = order.paidAt ?? order.pickedUpAt ?? order.createdAt
            const channel = origin(order.customerName)
            const counts = order.items.reduce<Map<string, { quantity: number; total: number }>>((map, item) => {
              const current = map.get(item.name) ?? { quantity: 0, total: 0 }
              map.set(item.name, { quantity: current.quantity + 1, total: current.total + item.price })
              return map
            }, new Map())
            return (
              <article key={order.orderNumber} className="grid gap-4 border-b border-stone-100 px-4 py-4 last:border-b-0 lg:grid-cols-[100px_150px_minmax(220px,1fr)_minmax(240px,1fr)_120px] lg:items-center">
                <div><p className="font-mono text-lg font-bold tabular-nums text-stone-900">{/retirada balcão|balcão/i.test(order.customerName) ? `Senha ${String(order.orderNumber).padStart(2, '0')}` : `#${order.orderNumber}`}</p><p className="mt-1 text-[11px] text-stone-500">Pedido às {time(order.createdAt)}</p></div>
                <div><span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${channel.style}`}>{tableNumber(order.customerName) ? `Mesa ${String(tableNumber(order.customerName)).padStart(2, '0')}` : channel.label}</span>{tableNumber(order.customerName) && personLabel(order.customerName) && <p className="mt-1.5 text-xs text-rose-800">{personLabel(order.customerName)}</p>}</div>
                <ul className="space-y-1.5 text-xs text-stone-700">{[...counts.entries()].map(([name, item]) => <li key={name} className="flex justify-between gap-3"><span><span className="mr-1.5 font-mono text-amber-800">{item.quantity}×</span>{name}</span><span className="shrink-0 tabular-nums text-stone-500">{money(item.total)}</span></li>)}</ul>
                <div className="space-y-1.5 text-[11px] text-stone-600"><p className="flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-amber-600" />Pedido {time(order.createdAt)} <span className="text-stone-400">→</span> Cozinha {time(order.completedCookingAt)} <span className="text-stone-400">→</span> Pago {time(paidAt)}</p><p className="text-stone-500">Ciclo até pagamento: {formatCycle(paidAt - order.createdAt)}{order.tableReleasedAt ? ` · Mesa liberada ${time(order.tableReleasedAt)}` : ''}</p>{tableNumber(order.customerName) && <p className="font-medium text-rose-800">Tempo na mesa: {formatTableTime(order) ?? 'Em andamento'}</p>}<p className="text-stone-600">Pagamento: {order.paymentMethod ?? 'Não informado'}</p></div>
                <div className="flex items-center justify-between gap-2 lg:justify-end"><span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-800"><Check className="h-3.5 w-3.5" />Pago</span><span className="font-semibold tabular-nums text-emerald-800">{money(order.totalPrice)}</span></div>
              </article>
            )
          })}
        </div>
      ) : <div className="flex flex-col items-center rounded-lg border border-stone-200 bg-white px-4 py-12 text-center"><ReceiptText className="mb-3 h-5 w-5 text-stone-400" /><p className="text-sm font-medium text-stone-700">Nenhum pedido concluído neste turno.</p><p className="mt-1 text-xs text-stone-500">Os pedidos entregues aparecerão aqui.</p></div>}
    </section>
  )
}
