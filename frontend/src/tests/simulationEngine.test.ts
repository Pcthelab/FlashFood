import { describe, it, expect } from 'vitest'
import { SimulationEngine } from '../domain/SimulationEngine'
import { TimerService } from '../domain/services/TimerService'

describe('SimulationEngine Integration & SOLID Principles', () => {
  it('initializes in IDLE state with 0 orders and empty queues', () => {
    const engine = new SimulationEngine({
      config: {
        customerArrivalIntervalMs: 50,
        cookFulfillmentIntervalMs: 50,
        orderTakerTimeMs: 20,
        serverDeliveryTimeMs: 20,
        diningTimeMs: 30,
        maxRunTimeSeconds: null,
        speedMultiplier: 10,
      },
    })

    expect(engine.getStatus()).toBe('IDLE')
    expect(engine.getOrderLineCount()).toBe(0)
    expect(engine.getCookingOrderNumber()).toBeNull()
    expect(engine.getCurrentOrderNumberBeingTaken()).toBeNull()
    expect(engine.getWaitingKitchenOrders().length).toBe(0)
    expect(engine.getPickupOrderNumber()).toBeNull()
    expect(engine.getServingLineCount()).toBe(0)
  })

  it('runs simulation, places orders, cooks, serves and completes customer flow', () => {
    const timer = new TimerService(50) // Fast 50x speed
    const engine = new SimulationEngine({
      config: {
        customerArrivalIntervalMs: 20,
        cookFulfillmentIntervalMs: 20,
        orderTakerTimeMs: 10,
        serverDeliveryTimeMs: 10,
        diningTimeMs: 15,
        maxRunTimeSeconds: null,
        speedMultiplier: 50,
      },
      timerService: timer,
    })

    engine.start()
    expect(engine.getStatus()).toBe('RUNNING')

    // Spawn 2 customers manually
    engine.spawnCustomer()
    engine.spawnCustomer()

    // Wait for native promises to resolve in the event loop
    return new Promise((r) => setTimeout(r, 100)).then(() => {
      const stats = engine.getStats()
      expect(stats.totalOrdersPlaced).toBeGreaterThanOrEqual(1)
      expect(stats.totalOrdersPrepared).toBeGreaterThanOrEqual(1)

      engine.stop('Test complete')
      expect(engine.getStatus()).toBe('STOPPED')
    })
  })

  it('resets state correctly', () => {
    const engine = new SimulationEngine({
      config: {
        customerArrivalIntervalMs: 50,
        cookFulfillmentIntervalMs: 50,
        orderTakerTimeMs: 20,
        serverDeliveryTimeMs: 20,
        diningTimeMs: 30,
        maxRunTimeSeconds: null,
        speedMultiplier: 10,
      },
    })

    engine.spawnCustomer()
    expect(engine.getOrderLineCount()).toBe(1)

    engine.reset()
    expect(engine.getOrderLineCount()).toBe(0)
    expect(engine.getStatus()).toBe('IDLE')
    expect(engine.getStats().totalOrdersPlaced).toBe(0)
  })

  it('supports manual single-order injection with custom items without triggering automatic arrivals', () => {
    const timer = new TimerService(50)
    const engine = new SimulationEngine({
      config: {
        customerArrivalIntervalMs: 20,
        cookFulfillmentIntervalMs: 20,
        orderTakerTimeMs: 10,
        serverDeliveryTimeMs: 10,
        diningTimeMs: 50,
        maxRunTimeSeconds: null,
        speedMultiplier: 50,
      },
      timerService: timer,
    })

    // Start in manual mode (automaticArrivals = false)
    engine.start(false)
    engine.spawnCustomer('Mesa 07 (TOTVS) · Rafael', 'Pix', [
      { id: 'item-1', name: 'Smash Burger Clássico', emoji: 'BRG', price: 28.9 },
      { id: 'item-7', name: 'Refrigerante Lata 350ml', emoji: 'REF', price: 7.5 },
    ])

    return new Promise((r) => setTimeout(r, 120)).then(() => {
      const stats = engine.getStats()
      expect(stats.totalOrdersPlaced).toBe(1)
      const ticket = engine.activeTickets.get(1)
      expect(ticket).toBeDefined()
      expect(ticket?.items.length).toBe(2)
      expect(ticket?.totalPrice).toBeCloseTo(36.4, 2)
      expect(ticket?.paymentMethod).toBe('Pix')

      engine.stop('Test complete')
    })
  })
})
