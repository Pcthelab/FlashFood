import type { IServer } from '../types/actor.types'
import type { IOrderTicket, Meal } from '../types/order.types'
import type { ITimerService } from '../services/TimerService'

export interface ServerProps {
  id?: string
  name?: string
  avatar?: string
  timerService: ITimerService
}

/**
 * Server actor (Single Responsibility: Waits on CookPromise, moves meal to pickup counter,
 * and fulfills CustomerPromise).
 *
 * STRICT CONSTRAINT: Listens to cookPromise via .then() and delays with native Promises.
 * NO async/await!
 */
export class Server implements IServer {
  public readonly id: string
  public readonly name: string
  public readonly avatar: string
  public isBusy: boolean = false
  public currentTicket: IOrderTicket | null = null
  public readyTicketForPickup: IOrderTicket | null = null

  private timerService: ITimerService

  constructor(props: ServerProps) {
    this.id = props.id || 'server-1'
    this.name = props.name || 'Sam (Server)'
    this.avatar = props.avatar || '🧑‍🍳'
    this.timerService = props.timerService
  }

  /**
   * The Server listens on the Cook Promise!
   * Once cookPromise resolves, server delivers it to pickup counter and resolves customerPromise.
   *
   * STRICT CONSTRAINT: Native .then() chaining, NO async/await.
   */
  public listenAndServe(
    ticket: IOrderTicket,
    deliveryTimeMs: number,
    signal?: AbortSignal
  ): Promise<void> {
    // Server explicitly waits on ticket.cookPromise using native .then()!
    return ticket.cookPromise
      .then((meal: Meal) => {
        // Cook has prepared the meal! Now server carries it to pickup counter.
        return this.serveOrder(ticket, meal, deliveryTimeMs, signal)
      })
      .catch((error) => {
        // If cooking was rejected or cancelled, propagate
        return Promise.reject(error)
      })
  }

  /**
   * Moves meal to pickup counter and fulfills Customer Promise.
   * STRICT CONSTRAINT: Native .then() chaining, NO async/await.
   */
  public serveOrder(
    ticket: IOrderTicket,
    _meal: Meal,
    deliveryTimeMs: number,
    signal?: AbortSignal
  ): Promise<void> {
    this.isBusy = true
    this.currentTicket = ticket
    ticket.status = 'DELIVERING'

    return this.timerService
      .delay(deliveryTimeMs, signal)
      .then(() => {
        // Meal arrived at pickup counter!
        this.readyTicketForPickup = ticket
        this.isBusy = false
        this.currentTicket = null

        // FULFILL the Customer Promise! The Customer waiting in line will now proceed.
        ticket.resolveCustomer(ticket)
      })
      .catch((error) => {
        this.isBusy = false
        this.currentTicket = null
        ticket.rejectCustomer(error)
        return Promise.reject(error)
      })
  }
}
