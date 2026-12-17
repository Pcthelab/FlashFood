import { describe, it, expect } from 'vitest'
import type { ICook, IOrderTicket, Meal } from '../domain'
import { SimulationEngine } from '../domain/SimulationEngine'
import { TimerService } from '../domain/services/TimerService'

/**
 * SOLID LSP / OCP Verification:
 * A custom gourmet cook implementation can replace the default Cook
 * without altering any behavior or contracts of the SimulationEngine.
 */
class GourmetMasterChef implements ICook {
  public readonly id = 'gourmet-1'
  public readonly name = 'Chef Auguste Escoffier'
  public readonly avatar = '👨‍🍳⭐'
  public isBusy = false
  public currentTicket: IOrderTicket | null = null
  private timer: TimerService

  constructor(timer: TimerService) {
    this.timer = timer
  }

  public cookOrder(
    ticket: IOrderTicket,
    cookTimeMs: number,
    signal?: AbortSignal
  ): Promise<Meal> {
    this.isBusy = true
    this.currentTicket = ticket
    ticket.status = 'COOKING'

    return this.timer.delay(cookTimeMs, signal).then(() => {
      const gourmetMeal: Meal = {
        orderNumber: ticket.orderNumber,
        items: ticket.items,
        preparedBy: `${this.name} (Haute Cuisine)`,
        preparedAt: Date.now(),
      }

      ticket.resolveCook(gourmetMeal)
      this.isBusy = false
      this.currentTicket = null
      return gourmetMeal
    })
  }
}

describe('SOLID Principles Verification', () => {
  it('Liskov Substitution & Open-Closed: accepts custom ICook implementation seamlessly', () => {
    const timer = new TimerService(50)
    const customCook = new GourmetMasterChef(timer)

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
      cook: customCook, // Injected dependency (DIP & LSP)
      timerService: timer,
    })

    expect(engine.cook.name).toBe('Chef Auguste Escoffier')

    engine.start()
    const customer = engine.spawnCustomer()
    expect(customer).toBeDefined()

    return new Promise((r) => setTimeout(r, 120)).then(() => {
      const stats = engine.getStats()
      expect(stats.totalOrdersPrepared).toBeGreaterThanOrEqual(1)
      engine.stop()
    })
  })
})
