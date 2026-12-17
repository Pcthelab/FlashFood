import type { ICook } from '../types/actor.types'
import type { IOrderTicket, Meal } from '../types/order.types'
import type { ITimerService } from '../services/TimerService'

export interface CookProps {
  id?: string
  name?: string
  avatar?: string
  timerService: ITimerService
}

/**
 * Cook actor (Single Responsibility: Prepares meal and fulfills cookPromise).
 * Uses native Promises with timerService.delay without async/await.
 */
export class Cook implements ICook {
  public readonly id: string
  public readonly name: string
  public readonly avatar: string
  public isBusy: boolean = false
  public currentTicket: IOrderTicket | null = null

  private timerService: ITimerService

  constructor(props: CookProps) {
    this.id = props.id || 'cook-1'
    this.name = props.name || 'Chef Gordon'
    this.avatar = props.avatar || '👨‍🍳'
    this.timerService = props.timerService
  }

  /**
   * Prepares the order. When the fixed interval passes, resolves ticket.cookPromise!
   *
   * STRICT CONSTRAINT: Native Promise chaining (.then()), NO async/await.
   */
  public cookOrder(
    ticket: IOrderTicket,
    cookTimeMs: number,
    signal?: AbortSignal
  ): Promise<Meal> {
    this.isBusy = true
    this.currentTicket = ticket
    ticket.status = 'COOKING'
    ticket.startedCookingAt = Date.now()
    ticket.responsibleCook = this.name

    return this.timerService
      .delay(cookTimeMs, signal)
      .then(() => {
        const meal: Meal = {
          orderNumber: ticket.orderNumber,
          items: ticket.items,
          preparedBy: this.name,
          preparedAt: Date.now(),
        }

        // FULFILL the Cook Promise! The Server is waiting for this resolution.
        ticket.resolveCook(meal)

        this.isBusy = false
        this.currentTicket = null

        return meal
      })
      .catch((error) => {
        ticket.rejectCook(error)
        this.isBusy = false
        this.currentTicket = null
        return Promise.reject(error)
      })
  }
}
