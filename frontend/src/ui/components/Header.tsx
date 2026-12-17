import type { FC } from 'react'
import { Activity, History, LayoutGrid, LogOut, Plus, ReceiptText, Settings2, Utensils, UserRound } from 'lucide-react'
import type { SimulationStatus } from '../../domain'

export type ActiveView = 'kds' | 'tables' | 'completed' | 'pipeline'

interface HeaderProps {
  status: SimulationStatus
  isBackendConnected: boolean
  activeView: ActiveView
  onSelectView: (view: ActiveView) => void
  onNewOrder: () => void
  onOpenSettings: () => void
  onOpenHistory: () => void
  onOpenAuth: () => void
  currentUser: { fullName: string; email?: string } | null
  onLogout: () => void
}

export const Header: FC<HeaderProps> = ({
  status,
  isBackendConnected,
  activeView,
  onSelectView,
  onNewOrder,
  onOpenSettings,
  onOpenHistory,
  onOpenAuth,
  currentUser,
  onLogout,
}) => {
  const online = isBackendConnected || status === 'RUNNING'

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-stone-200 bg-white/95 px-4 sm:px-6 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-stone-900">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-amber-500 text-stone-950 font-bold">F</span>
            <span>FlashFood</span>
            <span className="hidden rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-500 xl:inline">KDS Hub</span>
          </div>
          <span className="hidden h-4 w-px bg-stone-200 md:block" />
          <span className="hidden items-center gap-2 text-xs text-stone-500 md:flex" aria-live="polite">
            <span className={`h-1.5 w-1.5 rounded-full ${online ? 'bg-emerald-500' : 'bg-stone-400'}`} />
            {online ? 'Operação ativa' : 'Aguardando pedido'}
          </span>
        </div>

        <nav aria-label="Navegação principal" className="hidden items-center gap-1 lg:flex">
          <button onClick={() => onSelectView('kds')} aria-current={activeView === 'kds' ? 'page' : undefined} className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors ${activeView === 'kds' ? 'bg-amber-100 text-amber-900' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'}`}><Utensils className="h-4 w-4" />Cozinha</button>
          <button onClick={() => onSelectView('tables')} aria-current={activeView === 'tables' ? 'page' : undefined} className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors ${activeView === 'tables' ? 'bg-rose-100 text-rose-900' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'}`}><LayoutGrid className="h-4 w-4" />Salão & Mesas</button>
          <button onClick={() => onSelectView('completed')} aria-current={activeView === 'completed' ? 'page' : undefined} className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors ${activeView === 'completed' ? 'bg-emerald-100 text-emerald-900' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'}`}><ReceiptText className="h-4 w-4" />Concluídos & Pagos</button>
          <button onClick={() => onSelectView('pipeline')} aria-current={activeView === 'pipeline' ? 'page' : undefined} className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors ${activeView === 'pipeline' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'}`}><Activity className="h-4 w-4" />Acompanhamento</button>
        </nav>

        <div className="flex items-center gap-1.5">
          <button onClick={onNewOrder} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-amber-500 px-3 text-xs font-semibold text-stone-950 transition-colors hover:bg-amber-400">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Nova comanda</span>
            <span className="sm:hidden">Comanda</span>
          </button>

          <button onClick={onOpenHistory} title="Histórico salvo" aria-label="Histórico salvo" className="grid h-8 w-8 place-items-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900">
            <History className="h-4 w-4" />
          </button>

          <button onClick={onOpenSettings} title="Simulador e ajustes" aria-label="Simulador e ajustes" className="grid h-8 w-8 place-items-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900">
            <Settings2 className="h-4 w-4" />
          </button>

          {currentUser ? (
            <div className="ml-1 flex items-center gap-1.5 border-l border-stone-200 pl-2">
              <span className="hidden text-xs font-medium text-stone-700 xl:inline max-w-[130px] truncate" title={currentUser.email || currentUser.fullName}>
                {currentUser.fullName}
              </span>
              <button
                type="button"
                onClick={onLogout}
                title={`Sair da conta (${currentUser.fullName})`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-stone-200 bg-stone-50 px-2.5 text-xs font-semibold text-stone-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sair</span>
              </button>
            </div>
          ) : (
            <button onClick={onOpenAuth} className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-md border border-stone-200 bg-stone-50 px-2.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900">
              <UserRound className="h-3.5 w-3.5" />
              <span>Entrar</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
