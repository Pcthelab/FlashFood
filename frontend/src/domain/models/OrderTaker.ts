import type { IOrderTaker, ICustomer } from '../types/actor.types'
import type { IOrderTicket, OrderItem, PromiseStatus } from '../types/order.types'
import type { ITimerService } from '../services/TimerService'
import { OrderTicket } from './OrderTicket'

export interface OrderTakerProps {
  id?: string
  name?: string
  avatar?: string
  timerService: ITimerService
  menuItems: OrderItem[]
  onPromiseStateChange?: (
    orderNumber: number,
    type: 'cookPromise' | 'customerPromise',
    status: PromiseStatus
  ) => void
}

/**
 * OrderTaker actor (Single Responsibility: Takes order, instantiates OrderTicket).
 * Uses native Promises with timerService.delay without async/await.
 */
export class OrderTaker implements IOrderTaker {
  public readonly id: string
  public readonly name: string
  public readonly avatar: string
  public isBusy: boolean = false
  public currentCustomer: ICustomer | null = null
  public currentOrderNumber: number | null = null

  private timerService: ITimerService
  private menuItems: OrderItem[]
  private onPromiseStateChange?: (
    orderNumber: number,
    type: 'cookPromise' | 'customerPromise',
    status: PromiseStatus
  ) => void

  constructor(props: OrderTakerProps) {
    this.id = props.id || 'taker-1'
    this.name = props.name || 'Alex (Order Taker)'
    this.avatar = props.avatar || '🧑‍💼'
    this.timerService = props.timerService
    this.menuItems = props.menuItems
    this.onPromiseStateChange = props.onPromiseStateChange
  }

  private getRandomItems(): OrderItem[] {
    const count = 1 + Math.floor(Math.random() * 3)
    const selected: OrderItem[] = []
    for (let i = 0; i < count; i++) {
      const item = this.menuItems[Math.floor(Math.random() * this.menuItems.length)]
      selected.push({ ...item })
    }
    return selected
  }

  /**
   * Takes order from customer. Simulates time to enter ticket,
   * creates OrderTicket, connects Customer to their customerPromise.
   *
   * STRICT CONSTRAINT: Native Promise chaining (.then()), NO async/await.
   */
  public takeOrder(
    customer: ICustomer,
    orderNumber: number,
    durationMs: number,
    signal?: AbortSignal
  ): Promise<IOrderTicket> {
    this.isBusy = true
    this.currentCustomer = customer
    this.currentOrderNumber = orderNumber
    customer.state = 'ORDERING'
    customer.orderedAt = Date.now()

    return this.timerService
      .delay(durationMs, signal)
      .then(() => {
        // Create ticket with the 2 Promises
        const items =
          customer.selectedItems && customer.selectedItems.length > 0
            ? customer.selectedItems.map((item) => ({ ...item }))
            : this.getRandomItems()
        const ticket = new OrderTicket({
          orderNumber,
          customer,
          items,
          onPromiseStateChange: this.onPromiseStateChange,
        })
        ticket.paymentMethod = customer.paymentMethod

        customer.orderTicket = ticket

        // Give Customer their customerPromise to wait on in the serving line
        customer.waitForOrder(ticket.customerPromise)

        this.isBusy = false
        this.currentCustomer = null
        this.currentOrderNumber = null

        return ticket
      })
      .catch((error) => {
        this.isBusy = false
        this.currentCustomer = null
        this.currentOrderNumber = null
        return Promise.reject(error)
      })
  }
}
