import { useState, useEffect, useRef, useCallback } from 'react'
import { SimulationEngine, DEFAULT_MENU_ITEMS } from '../../domain'
import type {
  SimulationConfig,
  SimulationStats,
  SimulationStatus,
  IOrderTicket,
  ICustomer,
  IOrderTaker,
  ICook,
  IServer,
  OrderItem,
  PaymentMethod,
} from '../../domain'

export interface EventLogEntry {
  id: string
  timestamp: number
  category: 'SYSTEM' | 'CUSTOMER' | 'ORDER_TAKER' | 'COOK' | 'SERVER' | 'PROMISE'
  message: string
  details?: string
}

export interface SimulationFormValues {
  customerArrivalIntervalSec: number
  cookFulfillmentIntervalSec: number
  orderTakerTimeSec: number
  serverDeliveryTimeSec: number
  diningTimeSec: number
  maxRunTimeSec: number | ''
  speedMultiplier: number
}

export interface InjectOrderPayload {
  channel: 'TOTVS' | 'IFOOD' | 'BALCAO'
  tableNumber: string
  customerName: string
  paymentMethod: PaymentMethod
  selectedItems: OrderItem[]
}

function validateForm(values: SimulationFormValues): { [K in keyof SimulationFormValues]?: string } {
  const errs: { [K in keyof SimulationFormValues]?: string } = {}

  if (
    Number.isNaN(values.customerArrivalIntervalSec) ||
    values.customerArrivalIntervalSec < 0.3 ||
    values.customerArrivalIntervalSec > 60
  ) {
    errs.customerArrivalIntervalSec = 'Informe entre 0,3s e 60s para chegada de clientes.'
  }

  if (
    Number.isNaN(values.cookFulfillmentIntervalSec) ||
    values.cookFulfillmentIntervalSec < 0.3 ||
    values.cookFulfillmentIntervalSec > 60
  ) {
    errs.cookFulfillmentIntervalSec = 'Informe entre 0,3s e 60s para o preparo da cozinha.'
  }

  if (
    Number.isNaN(values.orderTakerTimeSec) ||
    values.orderTakerTimeSec < 0.2 ||
    values.orderTakerTimeSec > 30
  ) {
    errs.orderTakerTimeSec = 'Informe entre 0,2s e 30s para lançamento no caixa.'
  }

  if (
    Number.isNaN(values.serverDeliveryTimeSec) ||
    values.serverDeliveryTimeSec < 0.2 ||
    values.serverDeliveryTimeSec > 30
  ) {
    errs.serverDeliveryTimeSec = 'Informe entre 0,2s e 30s para expedição no balcão.'
  }

  if (
    Number.isNaN(values.diningTimeSec) ||
    values.diningTimeSec < 1 ||
    values.diningTimeSec > 120
  ) {
    errs.diningTimeSec = 'Informe entre 1s e 120s de permanência no salão.'
  }

  if (
    values.maxRunTimeSec !== '' &&
    (Number.isNaN(Number(values.maxRunTimeSec)) || Number(values.maxRunTimeSec) < 5 || Number(values.maxRunTimeSec) > 3600)
  ) {
    errs.maxRunTimeSec = 'Duração máxima deve ficar entre 5s e 3600s (ou vazio).'
  }

  return errs
}

function toEngineConfig(values: SimulationFormValues): SimulationConfig {
  return {
    customerArrivalIntervalMs: Math.round(values.customerArrivalIntervalSec * 1000),
    cookFulfillmentIntervalMs: Math.round(values.cookFulfillmentIntervalSec * 1000),
    orderTakerTimeMs: Math.round(values.orderTakerTimeSec * 1000),
    serverDeliveryTimeMs: Math.round(values.serverDeliveryTimeSec * 1000),
    diningTimeMs: Math.round(values.diningTimeSec * 1000),
    maxRunTimeSeconds: values.maxRunTimeSec === '' ? null : Number(values.maxRunTimeSec),
    speedMultiplier: values.speedMultiplier,
  }
}

export function useSimulation(jwtToken: string | null, sessionKey: string = 'guest') {
  const [formValues, setFormValues] = useState<SimulationFormValues>({
    customerArrivalIntervalSec: 6.0,
    cookFulfillmentIntervalSec: 8.0,
    orderTakerTimeSec: 3.0,
    serverDeliveryTimeSec: 4.0,
    diningTimeSec: 25.0,
    maxRunTimeSec: '',
    speedMultiplier: 1,
  })

  const [errors, setErrors] = useState<{ [K in keyof SimulationFormValues]?: string }>({})
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false)
  const [automaticArrivals, setAutomaticArrivalsState] = useState<boolean>(false)
  const [menuItems, setMenuItems] = useState<OrderItem[]>(DEFAULT_MENU_ITEMS)

  const [status, setStatus] = useState<SimulationStatus>('IDLE')
  const [stats, setStats] = useState<SimulationStats>({
    totalCustomersArrived: 0,
    totalOrdersPlaced: 0,
    totalOrdersPrepared: 0,
    totalOrdersDelivered: 0,
    totalRevenue: 0,
    averageWaitTimeMs: 0,
    elapsedTimeMs: 0,
    activeOrdersCount: 0,
  })

  const [orderLineCount, setOrderLineCount] = useState<number>(0)
  const [currentOrderBeingTaken, setCurrentOrderBeingTaken] = useState<number | null>(null)
  const [cookingOrderNumber, setCookingOrderNumber] = useState<number | null>(null)
  const [waitingOrders, setWaitingOrders] = useState<IOrderTicket[]>([])
  const [pickupOrderNumber, setPickupOrderNumber] = useState<number | null>(null)
  const [servingLineCount, setServingLineCount] = useState<number>(0)

  const [arrivalQueue, setArrivalQueue] = useState<ICustomer[]>([])
  const [servingLineCustomers, setServingLineCustomers] = useState<ICustomer[]>([])
  const [diningCustomers, setDiningCustomers] = useState<ICustomer[]>([])
  const [activeTicketsList, setActiveTicketsList] = useState<IOrderTicket[]>([])

  const [orderTakerState, setOrderTakerState] = useState<IOrderTaker | null>(null)
  const [cookState, setCookState] = useState<ICook | null>(null)
  const [serverState, setServerState] = useState<IServer | null>(null)
  const [logs, setLogs] = useState<EventLogEntry[]>([])

  const engineRef = useRef<SimulationEngine | null>(null)

  const appendLog = useCallback(
    (category: EventLogEntry['category'], message: string, details?: string) => {
      const entry: EventLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        category,
        message,
        details,
      }
      setLogs((prev) => [entry, ...prev.slice(0, 59)])
    },
    []
  )

  const syncFromLocalEngine = useCallback(() => {
    const engine = engineRef.current
    if (!engine) return

    setStatus(engine.getStatus())
    setStats({ ...engine.getStats() })
    setOrderLineCount(engine.getOrderLineCount())
    setCurrentOrderBeingTaken(engine.getCurrentOrderNumberBeingTaken())
    setCookingOrderNumber(engine.getCookingOrderNumber())
    setWaitingOrders([...engine.getWaitingKitchenOrders()])
    setPickupOrderNumber(engine.getPickupOrderNumber())
    setServingLineCount(engine.getServingLineCount())

    setArrivalQueue([...engine.customerArrivalQueue.getItems()])
    setServingLineCustomers([...engine.servingLineCustomers])
    setDiningCustomers([...engine.diningCustomers])
    setActiveTicketsList(Array.from(engine.activeTickets.values()))

    setOrderTakerState({ ...engine.orderTaker })
    setCookState({ ...engine.cook })
    setServerState({ ...engine.server })
  }, [])

  // Check backend connectivity & load catalog
  useEffect(() => {
    let active = true
    const checkHealth = async () => {
      try {
        const res = await fetch('/actuator/health')
        if (!active) return
        const ok = res.ok
        setIsBackendConnected(ok)

        if (ok) {
          const prodRes = await fetch('/api/products')
          if (prodRes.ok) {
            const products: Array<{ id: string; name: string; price: number }> = await prodRes.json()
            if (Array.isArray(products) && products.length > 0 && active) {
              setMenuItems(
                products.map((p, i) => ({
                  id: p.id || `prod-${i}`,
                  name: p.name,
                  emoji: p.name.slice(0, 3).toUpperCase(),
                  price: Number(p.price),
                }))
              )
            }
          }
        }
      } catch {
        if (active) setIsBackendConnected(false)
      }
    }

    checkHealth()
    const id = window.setInterval(checkHealth, 15000)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [])

  // Initialize SimulationEngine once
  useEffect(() => {
    const engine = new SimulationEngine({
      config: toEngineConfig(formValues),
    })
    engineRef.current = engine

    const unsubscribes = [
      engine.eventBus.on('SIMULATION_STARTED', () => {
        appendLog('SYSTEM', 'Operação iniciada', 'Fluxo pronto para receber pedidos.')
        syncFromLocalEngine()
      }),
      engine.eventBus.on('SIMULATION_STOPPED', (d) => {
        appendLog('SYSTEM', 'Operação pausada', d?.reason)
        setAutomaticArrivalsState(false)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('SIMULATION_COMPLETED', () => {
        appendLog('SYSTEM', 'Turno automático concluído', 'Tempo limite atingido.')
        setAutomaticArrivalsState(false)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('SIMULATION_RESET', () => {
        setLogs([])
        setAutomaticArrivalsState(false)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('CUSTOMER_ARRIVED', (d) => {
        appendLog('CUSTOMER', `Comanda recebida: ${d.customer.name}`, `Fila entrada: ${d.waitingQueueSize}`)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('ORDER_STARTED', (d) => {
        appendLog('ORDER_TAKER', `${d.orderTaker.name} registrando pedido`, d.customer.name)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('ORDER_TICKET_CREATED', (d) => {
        appendLog(
          'ORDER_TAKER',
          `Comanda #${d.ticket.orderNumber} enviada para cozinha`,
          `${d.ticket.items.length} itens · R$ ${d.ticket.totalPrice.toFixed(2)}`
        )
        syncFromLocalEngine()
      }),
      engine.eventBus.on('COOK_STARTED', (d) => {
        appendLog('COOK', `${d.cook.name} iniciou preparo #${d.ticket.orderNumber}`)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('COOK_FINISHED', (d) => {
        appendLog('COOK', `Prato #${d.ticket.orderNumber} finalizado`, 'Pronto para o garçom retirar')
        syncFromLocalEngine()
      }),
      engine.eventBus.on('SERVER_DELIVERING', (d) => {
        appendLog('SERVER', `${d.server.name} levando pedido #${d.ticket.orderNumber} ao balcão`)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('ORDER_READY_FOR_PICKUP', (d) => {
        appendLog('SERVER', `Pedido #${d.ticket.orderNumber} pronto para entrega`, 'Aguardando retirada pelo cliente')
        syncFromLocalEngine()
      }),
      engine.eventBus.on('CUSTOMER_PICKED_UP', (d) => {
        appendLog('CUSTOMER', `Pedido #${d.ticket.orderNumber} entregue e pago`, d.customer.name)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('CUSTOMER_DINING', (d) => {
        appendLog('CUSTOMER', `Consumindo no salão: ${d.customer.name}`)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('CUSTOMER_LEFT', (d) => {
        appendLog('CUSTOMER', `Finalizado / Mesa liberada: ${d.customer.name}`)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('PROMISE_STATE_CHANGED', (d) => {
        const etapa = d.promiseType === 'cookPromise' ? 'Preparo na cozinha' : 'Entrega ao cliente'
        const situacao =
          d.status === 'FULFILLED'
            ? 'Concluído'
            : d.status === 'REJECTED'
            ? 'Cancelado'
            : 'Em andamento'
        appendLog('PROMISE', `Pedido #${d.orderNumber}: ${etapa} (${situacao})`)
        syncFromLocalEngine()
      }),
      engine.eventBus.on('STATS_UPDATED', () => {
        syncFromLocalEngine()
      }),
    ]

    syncFromLocalEngine()

    return () => {
      unsubscribes.forEach((u) => u())
      engine.stop('Unmount')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Isolate simulation state strictly per authenticated account (or logout)
  const prevSessionKeyRef = useRef<string>(sessionKey)
  useEffect(() => {
    if (prevSessionKeyRef.current !== sessionKey) {
      prevSessionKeyRef.current = sessionKey
      if (engineRef.current) {
        engineRef.current.reset()
        setLogs([])
        setAutomaticArrivalsState(false)
        syncFromLocalEngine()
      }
    }
  }, [sessionKey, syncFromLocalEngine])

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (jwtToken) headers.Authorization = `Bearer ${jwtToken}`
    return headers
  }, [jwtToken])

  const handleInputChange = useCallback(
    (field: keyof SimulationFormValues, value: string | number) => {
      setFormValues((prev) => {
        const next = { ...prev, [field]: value }
        setErrors(validateForm(next))
        if (engineRef.current) {
          const valid = validateForm(next)
          if (Object.keys(valid).length === 0) {
            engineRef.current.updateConfig(toEngineConfig(next))
          }
        }
        return next
      })
    },
    []
  )

  const startSimulation = useCallback(
    async (withAutomaticArrivals = true) => {
      const validation = validateForm(formValues)
      setErrors(validation)
      if (Object.keys(validation).length > 0) return

      const cfg = toEngineConfig(formValues)
      if (engineRef.current) {
        engineRef.current.updateConfig(cfg)
        engineRef.current.start(withAutomaticArrivals)
        setAutomaticArrivalsState(withAutomaticArrivals)
        syncFromLocalEngine()
      }

      if (isBackendConnected && jwtToken) {
        try {
          await fetch('/api/simulation/start', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ ...cfg, automaticArrivals: withAutomaticArrivals }),
          })
        } catch {
          // Local engine continues seamlessly
        }
      }
    },
    [formValues, isBackendConnected, jwtToken, authHeaders, syncFromLocalEngine]
  )

  const toggleAutomaticArrivals = useCallback(
    (enabled: boolean) => {
      const validation = validateForm(formValues)
      setErrors(validation)
      if (Object.keys(validation).length > 0) return

      if (!engineRef.current) return
      if (engineRef.current.getStatus() !== 'RUNNING') {
        startSimulation(enabled)
        return
      }
      engineRef.current.setAutomaticArrivals(enabled)
      setAutomaticArrivalsState(enabled)
      appendLog(
        'SYSTEM',
        enabled ? 'Fluxo automático contínuo ativado' : 'Fluxo automático contínuo pausado',
        enabled
          ? `Novas comandas a cada ${formValues.customerArrivalIntervalSec}s`
          : 'Apenas comandas lançadas manualmente serão processadas.'
      )
      syncFromLocalEngine()
    },
    [formValues, startSimulation, appendLog, syncFromLocalEngine]
  )

  const stopSimulation = useCallback(async () => {
    if (engineRef.current) {
      engineRef.current.stop('Pausado pelo operador')
      setAutomaticArrivalsState(false)
      syncFromLocalEngine()
    }
    if (isBackendConnected && jwtToken) {
      try {
        await fetch('/api/simulation/stop', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ reason: 'Pausado pelo operador' }),
        })
      } catch {
        // Ignore
      }
    }
  }, [isBackendConnected, jwtToken, authHeaders, syncFromLocalEngine])

  const resetSimulation = useCallback(async () => {
    if (engineRef.current) {
      engineRef.current.reset()
      setAutomaticArrivalsState(false)
      syncFromLocalEngine()
    }
    if (isBackendConnected && jwtToken) {
      try {
        await fetch('/api/simulation/reset', {
          method: 'POST',
          headers: authHeaders(),
        })
      } catch {
        // Ignore
      }
    }
  }, [isBackendConnected, jwtToken, authHeaders, syncFromLocalEngine])

  const spawnCustomer = useCallback(
    async (
      customerName?: string,
      paymentMethod: PaymentMethod = 'Pix',
      selectedItems?: OrderItem[]
    ) => {
      if (!engineRef.current) return
      if (engineRef.current.getStatus() !== 'RUNNING') {
        engineRef.current.updateConfig(toEngineConfig(formValues))
        engineRef.current.start(false)
        setAutomaticArrivalsState(false)
      }
      engineRef.current.spawnCustomer(customerName, paymentMethod, selectedItems)
      syncFromLocalEngine()

      if (isBackendConnected && jwtToken) {
        try {
          const params = new URLSearchParams()
          if (customerName) params.set('customerName', customerName)
          if (paymentMethod) params.set('paymentMethod', paymentMethod)
          await fetch(`/api/simulation/spawn?${params.toString()}`, {
            method: 'POST',
            headers: authHeaders(),
          })
        } catch {
          // Local engine handles it cleanly
        }
      }
    },
    [formValues, isBackendConnected, jwtToken, authHeaders, syncFromLocalEngine]
  )

  const injectOrder = useCallback(
    async (payload: InjectOrderPayload) => {
      const cleanTable = payload.tableNumber.trim().padStart(2, '0')
      const cleanName = payload.customerName.trim()
      let formattedName = ''

      if (payload.channel === 'IFOOD') {
        formattedName = cleanName ? `${cleanName} · iFood` : 'Pedido iFood'
      } else if (payload.channel === 'BALCAO') {
        formattedName = cleanName ? `Retirada Balcão · ${cleanName}` : 'Retirada Balcão'
      } else {
        formattedName = cleanName
          ? `Mesa ${cleanTable} (TOTVS) · ${cleanName}`
          : `Mesa ${cleanTable} (TOTVS)`
      }

      await spawnCustomer(formattedName, payload.paymentMethod, payload.selectedItems)
    },
    [spawnCustomer]
  )

  const releaseTable = useCallback(
    async (tableNumber: number) => {
      if (engineRef.current) {
        engineRef.current.releaseTable(tableNumber)
        syncFromLocalEngine()
      }
      if (isBackendConnected && jwtToken) {
        try {
          await fetch(`/api/simulation/tables/${tableNumber}/release`, {
            method: 'POST',
            headers: authHeaders(),
          })
        } catch {
          // Ignore
        }
      }
    },
    [isBackendConnected, jwtToken, authHeaders, syncFromLocalEngine]
  )

  const setSpeedMultiplier = useCallback(
    async (speed: number) => {
      handleInputChange('speedMultiplier', speed)
      if (isBackendConnected && jwtToken) {
        try {
          await fetch(`/api/simulation/speed?speed=${speed}`, {
            method: 'PATCH',
            headers: authHeaders(),
          })
        } catch {
          // Ignore
        }
      }
    },
    [handleInputChange, isBackendConnected, jwtToken, authHeaders]
  )

  return {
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
  }
}
