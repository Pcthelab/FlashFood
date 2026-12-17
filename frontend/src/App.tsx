import { useEffect, useState } from 'react'
import { Activity, LayoutGrid, Play, Plus, ReceiptText, SlidersHorizontal, Utensils } from 'lucide-react'
import { Header, type ActiveView } from './ui/components/Header'
import { StatsBar } from './ui/components/StatsBar'
import { KdsBoard } from './ui/components/KdsBoard'
import { TableMapView } from './ui/components/TableMapView'
import { CompletedOrdersView } from './ui/components/CompletedOrdersView'
import { LivePipelineAndPromisesView } from './ui/components/LivePipelineAndPromisesView'
import { OperationDrawer } from './ui/components/OperationDrawer'
import { AuthModal } from './ui/components/AuthModal'
import { AuthScreen, type AuthSuccessPayload } from './ui/components/AuthScreen'
import { SessionHistoryModal } from './ui/components/SessionHistoryModal'
import { useSimulation } from './ui/hooks/useSimulation'

interface UserSession {
  email: string
  fullName: string
  role: string
}

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('kds')
  const [drawer, setDrawer] = useState<'order' | 'settings' | null>(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [offlineDemo, setOfflineDemo] = useState(false)

  const [jwtToken, setJwtToken] = useState<string | null>(() => localStorage.getItem('flashfood_jwt'))
  const [currentUser, setCurrentUser] = useState<UserSession | null>(() => {
    const savedToken = localStorage.getItem('flashfood_jwt')
    const savedUser = localStorage.getItem('flashfood_user')
    if (!savedToken || !savedUser) return null
    try {
      return JSON.parse(savedUser)
    } catch {
      localStorage.removeItem('flashfood_jwt')
      localStorage.removeItem('flashfood_user')
      return null
    }
  })

  const sessionKey = currentUser?.email ?? (offlineDemo ? 'offline-demo' : 'guest')

  const {
    formValues,
    errors,
    isBackendConnected,
    automaticArrivals,
    menuItems,
    status,
    stats,
    orderLineCount,
    currentOrderBeingTaken,
    cookingOrderNumber,
    waitingOrders,
    pickupOrderNumber,
    servingLineCount,
    arrivalQueue,
    servingLineCustomers,
    diningCustomers,
    activeTicketsList,
    orderTakerState,
    cookState,
    serverState,
    logs,
    handleInputChange,
    startSimulation,
    toggleAutomaticArrivals,
    stopSimulation,
    resetSimulation,
    spawnCustomer,
    injectOrder,
    releaseTable,
    setSpeedMultiplier,
  } = useSimulation(jwtToken, sessionKey)

  const handleAuthSuccess = (data: AuthSuccessPayload) => {
    setOfflineDemo(false)
    setJwtToken(data.token)
    setCurrentUser({ email: data.email, fullName: data.fullName, role: data.role })
    setActiveView('kds')
  }

  const handleLogout = () => {
    localStorage.removeItem('flashfood_jwt')
    localStorage.removeItem('flashfood_user')
    resetSimulation()
    setOfflineDemo(false)
    setJwtToken(null)
    setCurrentUser(null)
    setDrawer(null)
    setIsHistoryOpen(false)
    setActiveView('kds')
  }

  // Validate saved JWT token against backend when connected
  useEffect(() => {
    if (!isBackendConnected || !jwtToken) return
    let active = true

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${jwtToken}` },
    })
      .then((res) => {
        if (active && res.status === 401) {
          localStorage.removeItem('flashfood_jwt')
          localStorage.removeItem('flashfood_user')
          setJwtToken(null)
          setCurrentUser(null)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [isBackendConnected, jwtToken])

  // Require login/registration before entering the FlashFood simulator
  if (!currentUser && !offlineDemo) {
    return (
      <AuthScreen
        isBackendConnected={isBackendConnected}
        onSuccess={handleAuthSuccess}
        onDemoOffline={() => setOfflineDemo(true)}
      />
    )
  }

  const mobileTabs: { id: ActiveView; label: string; icon: typeof Utensils }[] = [
    { id: 'kds', label: 'Cozinha', icon: Utensils },
    { id: 'tables', label: 'Salão', icon: LayoutGrid },
    { id: 'completed', label: 'Pagos', icon: ReceiptText },
    { id: 'pipeline', label: 'Fluxo', icon: Activity },
  ]

  return (
    <div className="min-h-screen bg-[#f7f6f3] text-stone-900 selection:bg-amber-200 selection:text-stone-950">
      <Header
        status={status}
        isBackendConnected={isBackendConnected}
        activeView={activeView}
        onSelectView={setActiveView}
        onNewOrder={() => setDrawer('order')}
        onOpenSettings={() => setDrawer('settings')}
        onOpenHistory={() => (currentUser ? setIsHistoryOpen(true) : setIsAuthOpen(true))}
        onOpenAuth={() => setIsAuthOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Mobile / Tablet Navigation */}
      <nav
        aria-label="Navegação móvel"
        className="sticky top-14 z-20 grid grid-cols-4 border-b border-stone-200 bg-white/95 px-2 py-1.5 backdrop-blur lg:hidden"
      >
        {mobileTabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveView(id)}
            className={`flex flex-col items-center gap-0.5 rounded-md py-1 text-[11px] font-medium ${
              activeView === id ? 'bg-amber-50 text-amber-900' : 'text-stone-500'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <main className="mx-auto w-full max-w-[1600px] px-4 pb-12 sm:px-6">
        <StatsBar
          stats={stats}
          orders={activeTicketsList}
          diners={diningCustomers}
          waitingForDish={servingLineCustomers}
        />

        {/* Quick Onboarding Strip when empty */}
        {activeTicketsList.length === 0 && orderLineCount === 0 && (
          <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-amber-950">
                {currentUser
                  ? `Turno pronto para ${currentUser.fullName}`
                  : 'Simulador em demonstração local'}
              </p>
              <p className="mt-0.5 text-xs text-amber-900/80">
                Lance uma comanda individual (TOTVS, iFood ou Balcão) ou inicie o fluxo contínuo para testar gargalos na cozinha.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDrawer('order')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-stone-950 hover:bg-amber-400"
              >
                <Plus className="h-4 w-4" />
                Nova comanda
              </button>
              <button
                type="button"
                onClick={() => startSimulation(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                Iniciar fluxo contínuo
              </button>
              <button
                type="button"
                onClick={() => setDrawer('settings')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Ajustar tempos
              </button>
            </div>
          </div>
        )}

        <div className="pt-5">
          {activeView === 'kds' && (
            <>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-stone-900">
                    KDS Cozinha
                  </h1>
                  <p className="mt-1 text-sm text-stone-500">
                    Comandas ordenadas por prioridade de entrega (Delivery primeiro) e ordem de chegada.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-stone-500">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                      isBackendConnected
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-stone-200 bg-white text-stone-600'
                    }`}
                  >
                    {isBackendConnected
                      ? currentUser
                        ? 'Operação sincronizada'
                        : 'Modo local'
                      : 'Modo demonstração'}
                  </span>
                  {automaticArrivals && (
                    <button
                      type="button"
                      onClick={() => toggleAutomaticArrivals(false)}
                      className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Fluxo contínuo ({formValues.speedMultiplier}x) · Pausar
                    </button>
                  )}
                </div>
              </div>
              <KdsBoard orders={activeTicketsList} cookName={cookState?.name} />
            </>
          )}

          {activeView === 'tables' && (
            <TableMapView
              diners={diningCustomers}
              waitingForDish={servingLineCustomers}
              onReleaseTable={releaseTable}
              canReleaseTable={true}
            />
          )}

          {activeView === 'completed' && (
            <CompletedOrdersView orders={activeTicketsList} />
          )}

          {activeView === 'pipeline' && (
            <LivePipelineAndPromisesView
              orderLineCount={orderLineCount}
              arrivalQueue={arrivalQueue}
              currentOrderBeingTaken={currentOrderBeingTaken}
              orderTaker={orderTakerState}
              cookingOrderNumber={cookingOrderNumber}
              waitingOrders={waitingOrders}
              cook={cookState}
              pickupOrderNumber={pickupOrderNumber}
              servingLineCount={servingLineCount}
              servingLineCustomers={servingLineCustomers}
              server={serverState}
              diningCustomers={diningCustomers}
              activeTickets={activeTicketsList}
              logs={logs}
              arrivalIntervalSec={formValues.customerArrivalIntervalSec}
              cookIntervalSec={formValues.cookFulfillmentIntervalSec}
              isRunning={status === 'RUNNING'}
            />
          )}
        </div>
      </main>

      <OperationDrawer
        isOpen={drawer !== null}
        mode={drawer ?? 'order'}
        onSwitchMode={(next) => setDrawer(next)}
        isRunning={status === 'RUNNING'}
        automaticArrivals={automaticArrivals}
        formValues={formValues}
        errors={errors}
        menuItems={menuItems}
        onClose={() => setDrawer(null)}
        onInputChange={handleInputChange}
        onSpeedChange={setSpeedMultiplier}
        onStartAuto={() => startSimulation(true)}
        onToggleAutoArrivals={toggleAutomaticArrivals}
        onStop={stopSimulation}
        onReset={resetSimulation}
        onSpawnRandom={() => spawnCustomer()}
        onInjectOrder={injectOrder}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <SessionHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        token={jwtToken}
      />
    </div>
  )
}

export default App
