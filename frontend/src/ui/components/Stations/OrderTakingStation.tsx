import type { FC } from 'react'
import { ClipboardList, UserCheck, Activity } from 'lucide-react'
import type { IOrderTaker } from '../../../domain'

interface OrderTakingStationProps {
  orderNumberBeingTaken: number | null
  orderTaker: IOrderTaker | null
}

/**
 * User Story:
 * "User can see an order area containing text boxes showing the order number
 * currently being taken."
 */
export const OrderTakingStation: FC<OrderTakingStationProps> = ({
  orderNumberBeingTaken,
  orderTaker,
}) => {
  const isBusy = orderTaker?.isBusy || orderNumberBeingTaken !== null
  const currentCustomer = orderTaker?.currentCustomer

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-lg relative overflow-hidden">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Balcão de Pedidos
              </h3>
              <p className="text-[10px] text-slate-400">Order Taker (Atendimento)</p>
            </div>
          </div>
        </div>

        {/* User Story Specification: Explicit Text Box showing order number currently being taken */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-3 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300">
            Pedido Sendo Anotado:
          </span>
          <span
            className={`text-sm font-mono font-extrabold px-3 py-1 rounded-md border transition-all ${
              orderNumberBeingTaken !== null
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            {orderNumberBeingTaken !== null ? `#${orderNumberBeingTaken}` : 'Nenhum'}
          </span>
        </div>

        {/* Actor Card (Clean UI) */}
        <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50 flex flex-col gap-2 min-h-[90px] justify-center">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-xs border border-amber-500/30">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">
                  {orderTaker?.name || 'Order Taker'}
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isBusy ? 'bg-amber-400 animate-ping' : 'bg-slate-500'
                    }`}
                  ></span>
                  <span>{isBusy ? 'Anotando pedido no sistema' : 'Disponível / Aguardando'}</span>
                </div>
              </div>
            </div>

            {isBusy && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-mono flex items-center gap-1">
                <Activity className="w-3 h-3" /> Gerando Ticket
              </span>
            )}
          </div>

          {currentCustomer && (
            <div className="mt-1 pt-2 border-t border-slate-700/40 flex items-center justify-between text-xs text-slate-300">
              <span className="text-slate-400 text-[11px]">Cliente:</span>
              <span className="font-semibold text-amber-300">
                {currentCustomer.name}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400 flex items-center justify-between">
        <span>Instancia Ticket</span>
        <span className="text-amber-400 font-mono font-semibold">CompletableFuture</span>
      </div>
    </div>
  )
}
