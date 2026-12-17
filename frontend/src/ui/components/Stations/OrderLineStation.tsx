import type { FC } from 'react'
import { Users, LogIn, User } from 'lucide-react'
import type { ICustomer } from '../../../domain'

interface OrderLineStationProps {
  waitingCount: number
  arrivalQueue: ICustomer[]
}

/**
 * User Story:
 * "User can see an order line area containing a text box showing the number
 * of customers waiting to place orders."
 */
export const OrderLineStation: FC<OrderLineStationProps> = ({
  waitingCount,
  arrivalQueue,
}) => {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-lg">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <LogIn className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Fila de Entrada
              </h3>
              <p className="text-[10px] text-slate-400">Chegada contínua (Order Line)</p>
            </div>
          </div>
        </div>

        {/* User Story Specification: Explicit Text Box showing number of waiting customers */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-3 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-blue-400" /> Clientes Aguardando:
          </span>
          <span className="text-sm font-mono font-extrabold px-2.5 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/30">
            {waitingCount}
          </span>
        </div>

        {/* Visual Customers in Line (Clean Professional Avatars, No AI Emojis) */}
        <div className="min-h-[90px] max-h-[140px] overflow-y-auto pr-1 flex flex-col gap-1.5">
          {arrivalQueue.length === 0 ? (
            <div className="h-full py-5 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-1">
              <User className="w-5 h-5 text-slate-600" />
              <span>Nenhum cliente na fila de espera</span>
            </div>
          ) : (
            arrivalQueue.map((cust, idx) => (
              <div
                key={cust.id}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/50 text-xs transition-all"
              >
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-slate-700 text-slate-300 flex items-center justify-center font-bold text-[10px]">
                    {cust.name.charAt(0)}
                  </div>
                  <span className="font-medium text-slate-200 truncate max-w-[120px]">
                    {cust.name}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  Posição #{idx + 1}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400 flex items-center justify-between">
        <span>Intervalo Constante</span>
        <span className="text-blue-400 font-mono font-semibold">FIFO Queue</span>
      </div>
    </div>
  )
}
