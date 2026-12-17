import { useEffect, useState, type FC } from 'react'
import { X, History, Clock, DollarSign, ShoppingBag, Calendar, AlertCircle } from 'lucide-react'

interface SessionRecord {
  id: string
  status: string
  customerArrivalIntervalMs: number
  cookFulfillmentIntervalMs: number
  speedMultiplier: number
  startedAt: string
  endedAt?: string
  totalOrders: number
  totalRevenue: number
  avgWaitTimeMs: number
}

interface SessionHistoryModalProps {
  isOpen: boolean
  onClose: () => void
  token: string | null
}

export const SessionHistoryModal: FC<SessionHistoryModalProps> = ({ isOpen, onClose, token }) => {
  const [history, setHistory] = useState<SessionRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen || !token) return
    let active = true

    Promise.resolve()
      .then(() => {
        if (!active) return
        setLoading(true)
        setError(null)
        return fetch('/api/simulation/history', {
          headers: { Authorization: `Bearer ${token}` },
        })
      })
      .then((res) => {
        if (!res) return null
        if (!res.ok) throw new Error('Não foi possível carregar o histórico do servidor.')
        return res.json()
      })
      .then((data) => {
        if (active && data) setHistory(data)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [isOpen, token])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/35 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">Histórico de turnos salvos</h2>
              <p className="text-xs text-stone-500">
                Consulte os resultados dos turnos encerrados na sua conta.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar histórico"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/60 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-xs text-stone-500">Carregando histórico...</div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-stone-500">
              <Calendar className="h-7 w-7 text-stone-400" />
              <span>Nenhuma sessão gravada ainda. Faça login e inicie uma operação.</span>
            </div>
          ) : (
            history.map((s) => (
              <div
                key={s.id}
                className="space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-stone-500">#{s.id.slice(0, 8)}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        s.status === 'RUNNING'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-stone-200 bg-white text-stone-600'
                      }`}
                    >
                      {s.status === 'RUNNING'
                        ? 'Em andamento'
                        : s.status === 'COMPLETED'
                        ? 'Concluído'
                        : 'Encerrado'}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-500">
                    {new Date(s.startedAt).toLocaleString('pt-BR')}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                    <div className="flex items-center gap-1 text-[10px] text-stone-500">
                      <ShoppingBag className="h-3 w-3 text-amber-600" /> Pedidos
                    </div>
                    <div className="mt-0.5 font-mono font-bold text-stone-900">{s.totalOrders}</div>
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                    <div className="flex items-center gap-1 text-[10px] text-stone-500">
                      <Clock className="h-3 w-3 text-stone-500" /> Espera média
                    </div>
                    <div className="mt-0.5 font-mono font-bold text-stone-900">
                      {(s.avgWaitTimeMs / 1000).toFixed(1)}s
                    </div>
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                    <div className="flex items-center gap-1 text-[10px] text-stone-500">
                      <DollarSign className="h-3 w-3 text-emerald-600" /> Faturamento
                    </div>
                    <div className="mt-0.5 font-mono font-bold text-emerald-700">
                      {Number(s.totalRevenue).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
