import type { FC } from 'react'
import { Bell, Users, PackageCheck, Send } from 'lucide-react'
import type { IServer, ICustomer } from '../../../domain'

interface PickupStationProps {
  pickupOrderNumber: number | null
  servingLineCount: number
  servingLineCustomers: ICustomer[]
  server: IServer | null
}

/**
 * User Story:
 * "User can see a Pickup area containing a text box showing the order number
 * that's currently available for pickup by the Customer and a text box showing
 * the number of Customers waiting in the serving line."
 */
export const PickupStation: FC<PickupStationProps> = ({
  pickupOrderNumber,
  servingLineCount,
  servingLineCustomers,
  server,
}) => {
  const isDelivering = server?.isBusy
  const hasOrderReady = pickupOrderNumber !== null

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-lg relative overflow-hidden">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <PackageCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Balcão de Retirada
              </h3>
              <p className="text-[10px] text-slate-400">
                Server (Fulfills customerFuture)
              </p>
            </div>
          </div>
        </div>

        {/* User Story Specification: Explicit Text Box showing order number currently available for pickup */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-2.5 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-emerald-400" /> Pronto para Retirada:
          </span>
          <span
            className={`text-sm font-mono font-extrabold px-3 py-1 rounded-md border transition-all ${
              hasOrderReady
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm animate-pulse'
                : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            {hasOrderReady ? `#${pickupOrderNumber}` : 'Nenhum'}
          </span>
        </div>

        {/* User Story Specification: Explicit Text Box showing number of Customers waiting in serving line */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-3 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-blue-400" /> Clientes no Balcão:
          </span>
          <span className="text-sm font-mono font-extrabold px-2.5 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/30">
            {servingLineCount}
          </span>
        </div>

        {/* Server Status Card */}
        <div className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-700/50 mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-xs border border-emerald-500/30">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                {server?.name || 'Server'}
              </div>
              <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isDelivering ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'
                  }`}
                ></span>
                <span>
                  {isDelivering
                    ? 'Transportando para o balcão'
                    : hasOrderReady
                    ? 'Chamando senha do cliente'
                    : 'Aguardando cookFuture'}
                </span>
              </div>
            </div>
          </div>
          {isDelivering && (
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-mono">
              Entregando...
            </span>
          )}
        </div>

        {/* Serving Line Customers Queue View */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400">
            Aguardando chamada de senha:
          </span>
          <div className="min-h-[38px] max-h-[60px] overflow-y-auto pr-1 flex flex-wrap gap-1.5 items-center">
            {servingLineCustomers.length === 0 ? (
              <span className="text-[11px] text-slate-500 italic">
                Nenhum cliente aguardando no balcão
              </span>
            ) : (
              servingLineCustomers.map((cust) => (
                <div
                  key={cust.id}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700 text-xs text-slate-300"
                >
                  <span className="truncate max-w-[90px]">{cust.name}</span>
                  {cust.orderTicket && (
                    <span className="text-[10px] font-mono text-emerald-400">
                      (#{cust.orderTicket.orderNumber})
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400 flex items-center justify-between">
        <span>cookFuture.thenCompose()</span>
        <span className="text-emerald-400 font-mono font-semibold">
          Fulfills customerFuture
        </span>
      </div>
    </div>
  )
}
