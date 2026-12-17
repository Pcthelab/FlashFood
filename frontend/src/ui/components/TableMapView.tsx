import { useMemo, type FC } from 'react'
import { Clock3, Utensils } from 'lucide-react'
import type { ICustomer } from '../../domain'
import { useClock } from '../hooks/useClock'

interface TableMapViewProps {
  diners: ICustomer[]
  waitingForDish: ICustomer[]
  onReleaseTable: (tableNumber: number) => void
  canReleaseTable: boolean
}

type TableState = 'waiting' | 'occupied'
interface ActiveTable { number: number; customers: ICustomer[]; state: TableState }

const tableNumberOf = (name: string) => {
  const match = name.match(/mesa\s*0?(\d+)/i)
  return match ? Number(match[1]) : null
}

const elapsedMinutes = (customer: ICustomer, now: number) => {
  const openedAt = customer.orderTicket?.createdAt ?? customer.orderCreatedAt ?? customer.orderedAt ?? customer.arrivedAt
  return Math.max(0, Math.floor((now - openedAt) / 60_000))
}

const formatDuration = (minutes: number) => minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes} min`

export const TableMapView: FC<TableMapViewProps> = ({ diners, waitingForDish, onReleaseTable, canReleaseTable }) => {
  const now = useClock()

  const tables = useMemo(() => {
    const occupied = new Map<number, ActiveTable>()
    const addCustomers = (customers: ICustomer[], state: TableState) => customers.forEach((customer) => {
      if (/ifood|rappi|retirada balcão/i.test(customer.name)) return
      const number = tableNumberOf(customer.name)
      if (number === null) return
      const current = occupied.get(number)
      if (current) {
        current.customers.push(customer)
        if (state === 'occupied') current.state = 'occupied'
      } else occupied.set(number, { number, customers: [customer], state })
    })
    addCustomers(waitingForDish, 'waiting')
    addCustomers(diners, 'occupied')
    return [...occupied.values()].sort((a, b) => a.number - b.number)
  }, [diners, waitingForDish])

  const occupiedCount = tables.length

  return (
    <section aria-label="Mapa de mesas">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-semibold text-stone-900">Salão & Mesas</h2><p className="mt-1 text-sm text-stone-500">{occupiedCount} {occupiedCount === 1 ? 'mesa ativa' : 'mesas ativas'}</p></div>
        <div className="flex flex-wrap gap-4 text-[11px] text-stone-600" aria-label="Legenda dos estados">
          <Legend color="bg-amber-500" label="Aguardando pedido" /><Legend color="bg-emerald-500" label="Servidos" />
        </div>
      </div>

      {tables.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
          {tables.map(({ number, customers, state }) => {
            const isWaiting = state === 'waiting'
            const styles = isWaiting ? 'border-amber-200 bg-white text-stone-800' : 'border-emerald-200 bg-white text-stone-800'
            const elapsed = Math.max(...customers.map((customer) => elapsedMinutes(customer, now)))
            const people = customers.map((customer) => customer.name.replace(/^.*?\(Salão\)\s*·?\s*/i, '').replace(/^Mesa\s*0?\d+\s*/i, '').trim()).filter(Boolean)
            const items = customers.flatMap((customer) => customer.orderTicket?.items.map((item) => item.name) ?? [])
            return (
              <article key={number} className={`overflow-hidden rounded-lg border shadow-sm ${styles}`}>
                <header className={`flex items-center justify-between border-b px-3.5 py-3 ${isWaiting ? 'border-amber-100 bg-amber-50' : 'border-emerald-100 bg-emerald-50'}`}>
                  <h3 className="font-mono text-base font-bold tabular-nums">Mesa {String(number).padStart(2, '0')}</h3>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${isWaiting ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>{isWaiting ? 'Aguardando pedido' : 'Servidos'}</span>
                </header>
                <div className="p-3.5">
                  {people.length > 0 && <p className="text-xs font-medium text-stone-600">{people.join(', ')}</p>}
                  <p className="mt-3 flex items-start gap-1.5 text-xs font-semibold text-stone-800"><Utensils className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-500" />{items.join(', ') || 'Comanda em andamento'}</p>
                  <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-stone-600"><Clock3 className="h-3.5 w-3.5" />Mesa aberta há {formatDuration(elapsed)}</p>
                  {!isWaiting && <button disabled={!canReleaseTable} onClick={() => onReleaseTable(number)} className="mt-3 h-9 w-full rounded-md border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50" title={canReleaseTable ? 'Liberar esta mesa' : 'Liberação manual indisponível nesta operação'}>Liberar mesa</button>}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="rounded-lg border border-stone-200 bg-white px-4 py-12 text-center text-sm text-stone-500">Nenhuma mesa ocupada no momento.</p>
      )}
      {!canReleaseTable && diners.length > 0 && <p className="mt-3 text-[11px] text-stone-500">A liberação manual está disponível no modo local. Na operação conectada, o status da mesa vem do sistema de origem.</p>}
    </section>
  )
}

const Legend: FC<{ color: string; label: string }> = ({ color, label }) => <span className="inline-flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${color}`} />{label}</span>
