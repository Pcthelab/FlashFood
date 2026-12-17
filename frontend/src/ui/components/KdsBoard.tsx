import { useMemo, useState, type FC } from 'react'
import { Clock3, PackageCheck, Truck, Utensils } from 'lucide-react'
import type { IOrderTicket } from '../../domain'
import { useClock } from '../hooks/useClock'

interface KdsBoardProps { orders: IOrderTicket[]; cookName?: string }
type Channel = 'all' | 'delivery' | 'dining' | 'pickup'
type Lane = 'waiting' | 'cooking' | 'ready'

const lanes: { id: Lane; title: string; icon: typeof Clock3 }[] = [
  { id: 'waiting', title: 'Fila de entrada', icon: Clock3 },
  { id: 'cooking', title: 'Em Preparo', icon: Utensils },
  { id: 'ready', title: 'Pronto · Expedição', icon: PackageCheck },
]

const channelOf = (name: string): Exclude<Channel, 'all'> => {
  if (/ifood|rappi/i.test(name)) return 'delivery'
  if (/retirada balcão|balcão/i.test(name)) return 'pickup'
  return 'dining'
}

const laneOf = (status: IOrderTicket['status']): Lane | null => {
  if (status === 'WAITING_COOK') return 'waiting'
  if (status === 'COOKING') return 'cooking'
  if (status === 'WAITING_SERVER' || status === 'DELIVERING' || status === 'READY_FOR_PICKUP') return 'ready'
  return null
}

const sourceLabel = (name: string) => {
  if (/ifood/i.test(name)) return 'iFood Delivery · Motoboy a caminho'
  if (/rappi/i.test(name)) return 'Rappi Delivery · Motoboy a caminho'
  if (/retirada balcão|balcão/i.test(name)) return name
  return name.includes('TOTVS') ? name : `${name} · Salão`
}

const elapsed = (createdAt: number, now: number) => Math.max(0, Math.floor((now - createdAt) / 1000))
const formatTimer = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

const channels: { id: Channel; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'dining', label: 'Salão / Mesas' },
  { id: 'pickup', label: 'Balcão / Retirada' },
]

export const KdsBoard: FC<KdsBoardProps> = ({ orders, cookName }) => {
  const now = useClock()
  const [channel, setChannel] = useState<Channel>('all')

  const openOrders = useMemo(() => orders.filter((order) => laneOf(order.status)), [orders])
  const counts = useMemo(() => ({
    all: openOrders.length,
    delivery: openOrders.filter((order) => channelOf(order.customerName) === 'delivery').length,
    dining: openOrders.filter((order) => channelOf(order.customerName) === 'dining').length,
    pickup: openOrders.filter((order) => channelOf(order.customerName) === 'pickup').length,
  }), [openOrders])

  return (
    <div>
      <nav aria-label="Filtrar comandas por canal" className="mb-5 flex flex-wrap gap-2">
        {channels.map((item) => (
          <button key={item.id} onClick={() => setChannel(item.id)} aria-pressed={channel === item.id} className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors ${channel === item.id ? 'bg-amber-100 text-amber-900' : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 hover:text-stone-950'}`}>
            {item.label}<span className={`font-mono text-[11px] tabular-nums ${channel === item.id ? 'text-amber-800' : 'text-stone-400'}`}>{counts[item.id]}</span>
          </button>
        ))}
      </nav>

      <section aria-label="Fluxo de comandas" className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-4 xl:gap-6">
        {lanes.map((lane) => {
          const laneOrders = openOrders
            .filter((order) => laneOf(order.status) === lane.id)
            .filter((order) => channel === 'all' || channelOf(order.customerName) === channel)
            .sort((a, b) => {
              const priority = Number(channelOf(b.customerName) === 'delivery') - Number(channelOf(a.customerName) === 'delivery')
              return priority || a.createdAt - b.createdAt
            })
          const Icon = lane.icon

          return (
            <section key={lane.id} aria-labelledby={`lane-${lane.id}`} className="min-w-0">
              <header className={`mb-3 flex items-center justify-between rounded-t-lg border border-b-0 px-3.5 py-3 ${lane.id === 'waiting' ? 'border-amber-200 bg-amber-50' : lane.id === 'cooking' ? 'border-orange-200 bg-orange-50' : 'border-emerald-200 bg-emerald-50'}`}>
                <h2 id={`lane-${lane.id}`} className={`flex items-center gap-2 text-sm font-semibold ${lane.id === 'waiting' ? 'text-amber-900' : lane.id === 'cooking' ? 'text-orange-900' : 'text-emerald-900'}`}><Icon className="h-4 w-4" />{lane.title}</h2>
                <span className="rounded-full bg-white px-2 py-0.5 font-mono text-xs tabular-nums text-stone-600 shadow-sm">{laneOrders.length}</span>
              </header>

              <div className="space-y-3">
                {laneOrders.map((order) => {
                  const age = elapsed(order.createdAt, now)
                  const urgency = age > 360 ? 'late' : age > 180 ? 'warning' : 'on-time'
                  const channelType = channelOf(order.customerName)
                  const items = order.items.reduce<Map<string, number>>((map, item) => {
                    map.set(item.name, (map.get(item.name) ?? 0) + 1)
                    return map
                  }, new Map())
                  const timerColor = urgency === 'late' ? 'border-red-200 bg-red-50 text-red-800' : urgency === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-stone-200 bg-stone-50 text-stone-700'
                  const stepColor = lane.id === 'waiting' ? 'border-amber-200 bg-amber-50 text-amber-800' : lane.id === 'cooking' ? 'border-orange-200 bg-orange-50 text-orange-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  const laneBorder = lane.id === 'waiting' ? 'border-amber-200' : lane.id === 'cooking' ? 'border-orange-200' : 'border-emerald-200'

                  return (
                    <article className={`relative overflow-hidden rounded-b-lg rounded-t-none border bg-white text-stone-900 shadow-sm ${laneBorder} ${channelType === 'delivery' ? 'border-l-4 border-l-red-500' : ''}`} key={order.orderNumber}>
                      <header className="flex min-h-12 items-center justify-between gap-3 border-b border-stone-100 px-3.5 py-2">
                        <h3 className={`font-mono text-lg font-black tabular-nums ${lane.id === 'ready' ? 'text-emerald-700' : 'text-stone-900'}`}>{channelType === 'pickup' ? `Senha ${String(order.orderNumber).padStart(2, '0')}` : `#${order.orderNumber}`}</h3>
                        <span className={`rounded-md border px-2 py-1 font-mono text-lg font-bold tabular-nums ${timerColor} ${urgency === 'late' ? 'animate-pulse' : ''}`}>{formatTimer(age)}<span className="ml-1 text-[10px] font-bold">min</span></span>
                      </header>
                      <div className="p-3.5">
                        {channelType === 'delivery' && <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-bold text-red-800"><Truck className="h-3.5 w-3.5" />{sourceLabel(order.customerName)}</p>}
                        <p className="mb-2 text-[11px] font-medium text-stone-500">{sourceLabel(order.customerName)}</p>
                        <ul className="space-y-1.5 border-t border-stone-100 pt-2.5">
                          {[...items.entries()].map(([name, quantity]) => <li key={name} className="flex gap-2 text-sm font-semibold leading-5"><span className="w-6 shrink-0 font-mono tabular-nums text-stone-500">{quantity}×</span><span>{name}</span></li>)}
                        </ul>
                        <p className="mt-3 flex items-center justify-between gap-2 text-[10px] font-medium"><span className={`rounded border px-2 py-1 ${stepColor}`}>{lane.id === 'waiting' ? 'Aguardando preparo' : lane.id === 'cooking' ? 'Em Preparo' : 'Pronto · Expedição'}</span>{lane.id === 'cooking' && <span className="truncate text-orange-800">Cozinheiro: {order.responsibleCook ?? cookName ?? 'Cozinha'}</span>}{urgency === 'late' && <span className="font-bold text-red-800">Tempo excedido</span>}</p>
                      </div>
                    </article>
                  )
                })}
                {!laneOrders.length && <p className="rounded-b-lg border border-dashed border-stone-200 bg-white py-8 text-center text-xs text-stone-400">Nenhuma comanda nesta etapa</p>}
              </div>
            </section>
          )
        })}
      </section>
    </div>
  )
}
