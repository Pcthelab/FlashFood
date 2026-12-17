import type { FC } from 'react'
import { Utensils, CheckCircle2 } from 'lucide-react'
import type { ICustomer } from '../../../domain'

interface DiningStationProps {
  diningCustomers: ICustomer[]
}

export const DiningStation: FC<DiningStationProps> = ({ diningCustomers }) => {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-lg">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400">
              <Utensils className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Salão de Refeições
              </h3>
              <p className="text-[10px] text-slate-400">
                Clientes com pedido retirado degustando
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-pink-500/10 text-pink-300 border border-pink-500/20">
            {diningCustomers.length} {diningCustomers.length === 1 ? 'mesa ocupada' : 'mesas ocupadas'}
          </span>
        </div>

        {/* Visual Seated Tables (Clean Professional Cards, No AI Emojis) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 min-h-[110px] max-h-[160px] overflow-y-auto pr-1">
          {diningCustomers.length === 0 ? (
            <div className="col-span-full py-7 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-1.5">
              <Utensils className="w-5 h-5 text-slate-600" />
              <span>Salão aguardando clientes com pedidos concluídos</span>
            </div>
          ) : (
            diningCustomers.map((cust) => (
              <div
                key={cust.id}
                className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-2.5 flex flex-col items-center text-center transition-all shadow-sm"
              >
                <div className="w-8 h-8 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center font-bold text-xs">
                  {cust.name.charAt(0)}
                </div>
                <div className="mt-1.5 font-semibold text-xs text-slate-200 truncate w-full">
                  {cust.name}
                </div>
                {cust.orderTicket && (
                  <span className="text-[10px] font-mono text-pink-400 font-semibold mt-0.5">
                    Ticket #{cust.orderTicket.orderNumber}
                  </span>
                )}
                <div className="flex items-center gap-1 text-[10px] text-emerald-400 mt-1 font-medium">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Degustando</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400 flex items-center justify-between">
        <span>Ciclo de Vida Concluído</span>
        <span className="text-pink-400 font-mono font-semibold">proceedToDining()</span>
      </div>
    </div>
  )
}
