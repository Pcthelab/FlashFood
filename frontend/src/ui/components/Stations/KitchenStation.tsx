import type { FC } from 'react'
import { Flame, ChefHat, Clock } from 'lucide-react'
import type { ICook, IOrderTicket } from '../../../domain'

interface KitchenStationProps {
  cookingOrderNumber: number | null
  waitingOrders: IOrderTicket[]
  cook: ICook | null
}

/**
 * User Story:
 * "User can see a kitchen area containing a text box showing the order number
 * that's being prepared and a text box listing the waiting orders in sequence,
 * along with a count of the number of waiting orders."
 */
export const KitchenStation: FC<KitchenStationProps> = ({
  cookingOrderNumber,
  waitingOrders,
  cook,
}) => {
  const isCooking = cook?.isBusy || cookingOrderNumber !== null
  const currentTicket = cook?.currentTicket

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-lg relative overflow-hidden">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400">
              <ChefHat className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Cozinha & Preparo
              </h3>
              <p className="text-[10px] text-slate-400">Cook (Processando cookFuture)</p>
            </div>
          </div>
        </div>

        {/* User Story Specification: Explicit Text Box showing order number currently being prepared */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-2.5 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-400" /> Em Preparo:
          </span>
          <span
            className={`text-sm font-mono font-extrabold px-3 py-1 rounded-md border transition-all ${
              cookingOrderNumber !== null
                ? 'bg-orange-500/20 text-orange-300 border-orange-500/40 shadow-sm'
                : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            {cookingOrderNumber !== null ? `#${cookingOrderNumber}` : 'Nenhum'}
          </span>
        </div>

        {/* Cook Status Card */}
        <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-700/50 mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-300 flex items-center justify-center font-bold text-xs border border-orange-500/30">
              <ChefHat className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                {cook?.name || 'Chef Gordon'}
              </div>
              <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isCooking ? 'bg-orange-400 animate-ping' : 'bg-slate-500'
                  }`}
                ></span>
                <span>{isCooking ? 'Cozinhando ticket atual' : 'Pronto para próximo pedido'}</span>
              </div>
            </div>
          </div>
          {currentTicket && (
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block">Itens:</span>
              <span className="text-xs font-bold text-orange-300 font-mono">
                {currentTicket.items.length} {currentTicket.items.length === 1 ? 'item' : 'itens'}
              </span>
            </div>
          )}
        </div>

        {/* User Story Specification: Text box listing waiting orders in sequence + count */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" /> Fila da Cozinha:
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-orange-300 border border-slate-700">
              {waitingOrders.length} {waitingOrders.length === 1 ? 'pedido' : 'pedidos'}
            </span>
          </div>

          {/* Sequence of waiting orders in text box */}
          <div className="min-h-[46px] max-h-[80px] overflow-y-auto pr-1 flex flex-wrap gap-1.5 items-center">
            {waitingOrders.length === 0 ? (
              <span className="text-[11px] text-slate-500 italic">
                Nenhum pedido pendente na cozinha
              </span>
            ) : (
              waitingOrders.map((ticket, idx) => (
                <div
                  key={ticket.orderNumber}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-800/80 border border-slate-700 text-xs font-mono text-slate-200"
                >
                  <span className="text-slate-400 text-[10px]">#{idx + 1}</span>
                  <span className="font-bold text-orange-300">#{ticket.orderNumber}</span>
                  <span className="text-[11px] text-slate-400 truncate max-w-[70px]">{ticket.customerName}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400 flex items-center justify-between">
        <span>Tempo Fixo</span>
        <span className="text-orange-400 font-mono font-semibold">
          Fulfills cookFuture
        </span>
      </div>
    </div>
  )
}
