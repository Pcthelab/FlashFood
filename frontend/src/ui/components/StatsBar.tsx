import type { FC } from 'react'
import { Clock3, CookingPot, DollarSign, ShoppingBag, Users } from 'lucide-react'
import type { ICustomer, IOrderTicket, SimulationStats } from '../../domain'

interface StatsBarProps {
  stats: SimulationStats
  orders: IOrderTicket[]
  diners: ICustomer[]
  waitingForDish: ICustomer[]
}

const duration = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}m ${String(seconds % 60).padStart(2, '0')}s`
}

const tableNumber = (name: string) => name.match(/mesa\s*0?(\d+)/i)?.[1]

export const StatsBar: FC<StatsBarProps> = ({ stats, orders, diners, waitingForDish }) => {
  const occupiedTables = new Set([...diners, ...waitingForDish]
    .filter((customer) => !/ifood|rappi|retirada balcão/i.test(customer.name))
    .map((customer) => tableNumber(customer.name))
    .filter((number): number is string => Boolean(number)))
  const metrics = [
    { label: 'Pedidos do dia', value: stats.totalOrdersPlaced, icon: ShoppingBag },
    { label: 'Em produção', value: orders.filter((order) => order.status === 'WAITING_COOK' || order.status === 'COOKING').length, icon: CookingPot },
    { label: 'Mesas ocupadas', value: occupiedTables.size, icon: Users },
    { label: 'Tempo médio', value: duration(stats.averageWaitTimeMs), icon: Clock3 },
    { label: 'Faturamento total', value: stats.totalRevenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), icon: DollarSign, highlight: true },
  ]

  return (
    <section aria-label="Resumo do turno" className="grid grid-cols-2 gap-3 border-b border-stone-200 py-4 sm:grid-cols-3 xl:grid-cols-5">
      {metrics.map(({ label, value, icon: Icon, highlight }) => (
        <div key={label} className="min-w-0 rounded-lg border border-stone-200 bg-white px-3 py-2.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] text-stone-500"><Icon className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" /><span className="truncate">{label}</span></div>
          <p className={`mt-1 text-sm font-semibold tabular-nums ${highlight ? 'text-emerald-700' : 'text-stone-900'}`}>{value}</p>
        </div>
      ))}
    </section>
  )
}
