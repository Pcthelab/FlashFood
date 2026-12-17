import { useEffect, useState, type FC } from 'react'
import {
  Activity,
  AlertTriangle,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Square,
  Store,
  Truck,
  UserPlus,
  Utensils,
  X,
} from 'lucide-react'
import type { OrderItem, PaymentMethod } from '../../domain'
import type { InjectOrderPayload, SimulationFormValues } from '../hooks/useSimulation'

interface OperationDrawerProps {
  isOpen: boolean
  mode: 'order' | 'settings'
  onSwitchMode: (mode: 'order' | 'settings') => void
  isRunning: boolean
  automaticArrivals: boolean
  formValues: SimulationFormValues
  errors: { [K in keyof SimulationFormValues]?: string }
  menuItems: OrderItem[]
  onClose: () => void
  onInputChange: (field: keyof SimulationFormValues, value: string | number) => void
  onSpeedChange: (speed: number) => void
  onStartAuto: () => void
  onToggleAutoArrivals: (enabled: boolean) => void
  onStop: () => void
  onReset: () => void
  onSpawnRandom: () => void
  onInjectOrder: (payload: InjectOrderPayload) => void
}

const PAYMENT_METHODS: PaymentMethod[] = ['Pix', 'Cartão de Crédito', 'Débito', 'iFood Online']

export const OperationDrawer: FC<OperationDrawerProps> = ({
  isOpen,
  mode,
  onSwitchMode,
  isRunning,
  automaticArrivals,
  formValues,
  errors,
  menuItems,
  onClose,
  onInputChange,
  onSpeedChange,
  onStartAuto,
  onToggleAutoArrivals,
  onStop,
  onReset,
  onSpawnRandom,
  onInjectOrder,
}) => {
  const [channel, setChannel] = useState<'TOTVS' | 'IFOOD' | 'BALCAO'>('TOTVS')
  const [tableNumber, setTableNumber] = useState('04')
  const [customerName, setCustomerName] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix')
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    menuItems.length > 0 ? { [menuItems[0].id]: 1 } : {}
  )

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const hasErrors = Object.keys(errors).length > 0

  const updateQuantity = (id: string, delta: number) => {
    setQuantities((prev) => {
      const nextVal = Math.max(0, (prev[id] || 0) + delta)
      const copy = { ...prev }
      if (nextVal === 0) delete copy[id]
      else copy[id] = nextVal
      return copy
    })
  }

  const selectedItems: OrderItem[] = Object.entries(quantities).flatMap(([id, qty]) => {
    const found = menuItems.find((m) => m.id === id)
    if (!found || qty <= 0) return []
    return Array.from({ length: qty }, () => ({ ...found }))
  })

  const orderTotal = selectedItems.reduce((sum, item) => sum + item.price, 0)

  const handleSubmitOrder = () => {
    onInjectOrder({
      channel,
      tableNumber: tableNumber || '01',
      customerName,
      paymentMethod,
      selectedItems,
    })
    onClose()
  }

  const handleChannelSelect = (nextChannel: 'TOTVS' | 'IFOOD' | 'BALCAO') => {
    setChannel(nextChannel)
    if (nextChannel === 'IFOOD') {
      setPaymentMethod('iFood Online')
    } else if (paymentMethod === 'iFood Online') {
      setPaymentMethod('Pix')
    }
  }

  const applyPreset = (
    arrivalSec: number,
    cookSec: number,
    takerSec: number,
    serverSec: number,
    diningSec: number
  ) => {
    onInputChange('customerArrivalIntervalSec', arrivalSec)
    onInputChange('cookFulfillmentIntervalSec', cookSec)
    onInputChange('orderTakerTimeSec', takerSec)
    onInputChange('serverDeliveryTimeSec', serverSec)
    onInputChange('diningTimeSec', diningSec)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/40 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="ml-auto flex h-full w-full max-w-lg flex-col border-l border-stone-200 bg-white text-stone-900 shadow-2xl"
      >
        {/* Header with Mode Switcher */}
        <header className="border-b border-stone-200 bg-stone-50 px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="drawer-title" className="text-base font-semibold text-stone-900">
                {mode === 'order' ? 'Lançar nova comanda' : 'Simulador & Capacidade'}
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                {mode === 'order'
                  ? 'Injeta um único pedido no fluxo da cozinha sem disparo automático.'
                  : 'Configure intervalos de chegada, preparo e teste de carga do turno.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel"
              className="grid h-8 w-8 place-items-center rounded-md text-stone-500 hover:bg-stone-200/70 hover:text-stone-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg border border-stone-200 bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => onSwitchMode('order')}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'order'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              Nova comanda
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('settings')}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'settings'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              Simulador & Stress Test
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {mode === 'order' ? (
            <>
              {/* Channel */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-stone-700">
                  Canal de origem
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'TOTVS' as const, label: 'TOTVS · Salão' },
                    { id: 'IFOOD' as const, label: 'iFood Delivery' },
                    { id: 'BALCAO' as const, label: 'Balcão' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleChannelSelect(item.id)}
                      aria-pressed={channel === item.id}
                      className={`h-9 rounded-lg border text-xs font-semibold transition-colors ${
                        channel === item.id
                          ? item.id === 'IFOOD'
                            ? 'border-red-300 bg-red-50 text-red-900'
                            : 'border-amber-400 bg-amber-50 text-amber-950'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Identification */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {channel === 'TOTVS' && (
                  <div>
                    <label htmlFor="table-number" className="mb-1.5 block text-xs font-medium text-stone-700">
                      Número da mesa
                    </label>
                    <input
                      id="table-number"
                      type="number"
                      min={1}
                      max={999}
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      className="h-9 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 font-mono text-sm text-stone-900 outline-none focus:border-amber-500 focus:bg-white"
                    />
                  </div>
                )}

                <div className={channel === 'TOTVS' ? '' : 'sm:col-span-2'}>
                  <label htmlFor="customer-name" className="mb-1.5 block text-xs font-medium text-stone-700">
                    {channel === 'IFOOD' ? 'Cliente / Código iFood' : 'Nome do cliente (opcional)'}
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={
                      channel === 'IFOOD' ? 'Ex: Mariana C. #4821' : 'Ex: Rafael Silva'
                    }
                    className="h-9 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 text-sm text-stone-900 outline-none focus:border-amber-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-stone-700">
                  Forma de pagamento
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-lg border px-2 py-2 text-[11px] font-medium transition-colors ${
                        paymentMethod === method
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Menu Item Picker */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold text-stone-700">
                    Itens do cardápio
                  </label>
                  <span className="text-[11px] text-stone-500">
                    {selectedItems.length > 0
                      ? `${selectedItems.length} selecionado(s)`
                      : 'Vazio = seleção automática'}
                  </span>
                </div>

                <div className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50/60 p-2">
                  {menuItems.map((item) => {
                    const qty = quantities[item.id] || 0
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-lg border border-stone-200/80 bg-white px-3 py-2"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate text-xs font-semibold text-stone-800">{item.name}</p>
                          <p className="font-mono text-[11px] text-stone-500">
                            {item.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, -1)}
                            disabled={qty === 0}
                            aria-label={`Remover ${item.name}`}
                            className="grid h-7 w-7 place-items-center rounded-md border border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100 disabled:opacity-35"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold tabular-nums text-stone-900">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, 1)}
                            aria-label={`Adicionar ${item.name}`}
                            className="grid h-7 w-7 place-items-center rounded-md bg-amber-500 text-stone-950 hover:bg-amber-400"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {channel === 'IFOOD' ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>
                    Pedidos Delivery recebem prioridade máxima na fila da cozinha para evitar atraso do motoboy.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
                  <Store className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Apenas esta comanda entra na fila de produção, sem ativar a geração automática contínua.
                  </span>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Quick Presets */}
              <section>
                <h3 className="mb-2 text-xs font-semibold text-stone-700">
                  Cenários de carga (Teste de Ritmo)
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => applyPreset(6.0, 8.0, 3.0, 4.0, 25.0)}
                    className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-2 text-left text-xs transition-colors hover:border-amber-300 hover:bg-amber-50"
                  >
                    <span className="block font-semibold text-stone-900">Equilibrado</span>
                    <span className="text-[10px] text-stone-500">Chegada 6s · Cozinha 8s</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(3.5, 8.0, 2.5, 3.0, 20.0)}
                    className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-left text-xs transition-colors hover:bg-amber-100/70"
                  >
                    <span className="block font-semibold text-amber-950">Pico Sexta</span>
                    <span className="text-[10px] text-amber-800">Chegada 3,5s · Cozinha 8s</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(1.8, 9.0, 2.0, 3.0, 18.0)}
                    className="rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-2 text-left text-xs transition-colors hover:bg-rose-100/70"
                  >
                    <span className="block font-semibold text-rose-950">Sobrecarga</span>
                    <span className="text-[10px] text-rose-800">Chegada 1,8s · Cozinha 9s</span>
                  </button>
                </div>
              </section>

              {/* Validation Error Summary */}
              {hasErrors && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <p className="font-semibold">Parâmetros fora do intervalo permitido</p>
                    <p className="mt-0.5 text-[11px]">
                      Corrija os campos destacados em vermelho antes de iniciar a simulação.
                    </p>
                  </div>
                </div>
              )}

              {/* Timing Controls */}
              <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <NumberField
                  id="arrival-interval"
                  label="Chegada de clientes (s)"
                  value={formValues.customerArrivalIntervalSec}
                  step={0.1}
                  error={errors.customerArrivalIntervalSec}
                  onChange={(v) => onInputChange('customerArrivalIntervalSec', v)}
                />
                <NumberField
                  id="cook-interval"
                  label="Preparo da cozinha (s)"
                  value={formValues.cookFulfillmentIntervalSec}
                  step={0.1}
                  error={errors.cookFulfillmentIntervalSec}
                  onChange={(v) => onInputChange('cookFulfillmentIntervalSec', v)}
                />
                <NumberField
                  id="taker-interval"
                  label="Registro / Caixa (s)"
                  value={formValues.orderTakerTimeSec}
                  step={0.1}
                  error={errors.orderTakerTimeSec}
                  onChange={(v) => onInputChange('orderTakerTimeSec', v)}
                />
                <NumberField
                  id="server-interval"
                  label="Expedição / Balcão (s)"
                  value={formValues.serverDeliveryTimeSec}
                  step={0.1}
                  error={errors.serverDeliveryTimeSec}
                  onChange={(v) => onInputChange('serverDeliveryTimeSec', v)}
                />
                <NumberField
                  id="dining-interval"
                  label="Permanência na mesa (s)"
                  value={formValues.diningTimeSec}
                  step={1}
                  error={errors.diningTimeSec}
                  onChange={(v) => onInputChange('diningTimeSec', v)}
                />
                <div>
                  <label htmlFor="max-run-time" className="mb-1 block text-xs font-medium text-stone-700">
                    Duração máxima (s, opcional)
                  </label>
                  <input
                    id="max-run-time"
                    type="number"
                    placeholder="Contínuo"
                    value={formValues.maxRunTimeSec}
                    onChange={(e) =>
                      onInputChange('maxRunTimeSec', e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={`h-9 w-full rounded-lg border px-3 font-mono text-sm outline-none ${
                      errors.maxRunTimeSec
                        ? 'border-rose-400 bg-rose-50 text-rose-900'
                        : 'border-stone-200 bg-stone-50 text-stone-900 focus:border-amber-500 focus:bg-white'
                    }`}
                  />
                  {errors.maxRunTimeSec && (
                    <p className="mt-1 text-[11px] font-medium text-rose-700">{errors.maxRunTimeSec}</p>
                  )}
                </div>
              </section>

              {/* Speed */}
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-stone-700">
                  <Activity className="h-4 w-4 text-amber-600" />
                  Multiplicador de velocidade
                </h3>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 5, 10].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => onSpeedChange(value)}
                      aria-pressed={formValues.speedMultiplier === value}
                      className={`h-9 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                        formValues.speedMultiplier === value
                          ? 'border-amber-400 bg-amber-50 text-amber-950'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {value}x
                    </button>
                  ))}
                </div>
              </section>

              {/* Simulation Actions */}
              <section className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-stone-900">Entrada automática contínua</p>
                    <p className="text-[11px] text-stone-500">
                      {automaticArrivals
                        ? `Gerando clientes a cada ${formValues.customerArrivalIntervalSec}s`
                        : 'Desligada (apenas comandas manuais)'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={automaticArrivals}
                    disabled={hasErrors}
                    onClick={() => onToggleAutoArrivals(!automaticArrivals)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-40 ${
                      automaticArrivals ? 'bg-emerald-600' : 'bg-stone-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        automaticArrivals ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {!isRunning || !automaticArrivals ? (
                    <button
                      type="button"
                      disabled={hasErrors}
                      onClick={onStartAuto}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      Iniciar simulação contínua
                    </button>
                  ) : null}

                  {isRunning && (
                    <button
                      type="button"
                      onClick={onStop}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                    >
                      <Square className="h-3.5 w-3.5 fill-rose-700" />
                      Parar tudo
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onSpawnRandom}
                    disabled={hasErrors}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    +1 Cliente
                  </button>

                  <button
                    type="button"
                    onClick={onReset}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reiniciar turno
                  </button>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <footer className="border-t border-stone-200 bg-stone-50 px-5 py-4">
          {mode === 'order' ? (
            <button
              type="button"
              onClick={handleSubmitOrder}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 text-xs font-bold text-stone-950 transition-colors hover:bg-amber-400"
            >
              <Utensils className="h-4 w-4" />
              <span>
                Enviar para cozinha
                {selectedItems.length > 0
                  ? ` · ${orderTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`
                  : ' (itens aleatórios)'}
              </span>
            </button>
          ) : (
            <p className="text-center text-[11px] text-stone-500">
              As alterações de tempo passam a valer imediatamente nos próximos pedidos.
            </p>
          )}
        </footer>
      </aside>
    </div>
  )
}

interface NumberFieldProps {
  id: string
  label: string
  value: number
  step: number
  error?: string
  onChange: (value: number) => void
}

const NumberField: FC<NumberFieldProps> = ({ id, label, value, step, error, onChange }) => (
  <div>
    <label htmlFor={id} className="mb-1 block text-xs font-medium text-stone-700">
      {label}
    </label>
    <input
      id={id}
      type="number"
      step={step}
      value={Number.isNaN(value) ? '' : value}
      onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
      className={`h-9 w-full rounded-lg border px-3 font-mono text-sm outline-none ${
        error
          ? 'border-rose-400 bg-rose-50 text-rose-900'
          : 'border-stone-200 bg-stone-50 text-stone-900 focus:border-amber-500 focus:bg-white'
      }`}
    />
    {error && <p className="mt-1 text-[11px] font-medium text-rose-700">{error}</p>}
  </div>
)
