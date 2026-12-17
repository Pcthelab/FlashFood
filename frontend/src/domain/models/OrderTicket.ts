import type {
  IOrderTicket,
  OrderItem,
  OrderStatus,
  PromiseStatus,
  Meal,
} from '../types/order.types'
import type { ICustomer } from '../types/actor.types'

export interface OrderTicketProps {
  orderNumber: number
  customer: ICustomer
  items: OrderItem[]
  onPromiseStateChange?: (
    orderNumber: number,
    type: 'cookPromise' | 'customerPromise',
    status: PromiseStatus
  ) => void
}

/**
 * OrderTicket represents the physical and asynchronous contract in the restaurant.
 * Holds two native Promises:
 * 1. cookPromise: The Server waits on while the Cook prepares the order.
 * 2. customerPromise: The Customer waits on while in the serving line.
 *
 * Implemented strictly with native JS Promises, NO async/await.
 */
export class OrderTicket implements IOrderTicket {
  public readonly orderNumber: number
  public readonly customerId: string
  public readonly customerName: string
  public readonly customerAvatar: string
  public readonly items: OrderItem[]
  public readonly totalPrice: number
  public readonly createdAt: number

  public status: OrderStatus = 'WAITING_COOK'
  public startedCookingAt?: number
  public completedCookingAt?: number
  public deliveredAt?: number
  public pickedUpAt?: number
  public paidAt?: number
  public tableReleasedAt?: number
  public responsibleCook?: string
  public paymentMethod?: IOrderTicket['paymentMethod']

  // The two distinct native Promises required by the project specifications:
  public readonly cookPromise: Promise<Meal>
  public readonly customerPromise: Promise<IOrderTicket>

  public cookPromiseStatus: PromiseStatus = 'PENDING'
  public customerPromiseStatus: PromiseStatus = 'PENDING'

  // Resolvers/Rejecters captured from the native Promise constructors:
  public resolveCook!: (meal: Meal) => void
  public rejectCook!: (reason?: unknown) => void
  public resolveCustomer!: (ticket: IOrderTicket) => void
  public rejectCustomer!: (reason?: unknown) => void

  private onPromiseStateChange?: (
    orderNumber: number,
    type: 'cookPromise' | 'customerPromise',
    status: PromiseStatus
  ) => void

  constructor(props: OrderTicketProps) {
    this.orderNumber = props.orderNumber
    this.customerId = props.customer.id
    this.customerName = props.customer.name
    this.customerAvatar = props.customer.avatar
    this.items = props.items
    this.totalPrice = props.items.reduce((sum, item) => sum + item.price, 0)
    this.createdAt = Date.now()
    this.onPromiseStateChange = props.onPromiseStateChange

    // 1. Cook Promise: Native Promise created here. Cook will resolve it, Server will wait on it.
    this.cookPromise = new Promise<Meal>((resolve, reject) => {
      this.resolveCook = (meal: Meal) => {
        if (this.cookPromiseStatus === 'PENDING') {
          this.cookPromiseStatus = 'FULFILLED'
          this.completedCookingAt = Date.now()
          this.status = 'WAITING_SERVER'
          if (this.onPromiseStateChange) {
            this.onPromiseStateChange(this.orderNumber, 'cookPromise', 'FULFILLED')
          }
          resolve(meal)
        }
      }

      this.rejectCook = (reason?: unknown) => {
        if (this.cookPromiseStatus === 'PENDING') {
          this.cookPromiseStatus = 'REJECTED'
          this.status = 'CANCELLED'
          if (this.onPromiseStateChange) {
            this.onPromiseStateChange(this.orderNumber, 'cookPromise', 'REJECTED')
          }
          reject(reason)
        }
      }
    })

    // 2. Customer Promise: Native Promise created here. Server will resolve it, Customer will wait on it.
    this.customerPromise = new Promise<IOrderTicket>((resolve, reject) => {
      this.resolveCustomer = (ticket: IOrderTicket) => {
        if (this.customerPromiseStatus === 'PENDING') {
          this.customerPromiseStatus = 'FULFILLED'
          this.deliveredAt = Date.now()
          this.status = 'READY_FOR_PICKUP'
          if (this.onPromiseStateChange) {
            this.onPromiseStateChange(this.orderNumber, 'customerPromise', 'FULFILLED')
          }
          resolve(ticket)
        }
      }

      this.rejectCustomer = (reason?: unknown) => {
        if (this.customerPromiseStatus === 'PENDING') {
          this.customerPromiseStatus = 'REJECTED'
          this.status = 'CANCELLED'
          if (this.onPromiseStateChange) {
            this.onPromiseStateChange(this.orderNumber, 'customerPromise', 'REJECTED')
          }
          reject(reason)
        }
      }
    })

    // Prevent Node unhandled rejection if cancellation happens before an observer attaches
    this.cookPromise.catch(() => {})
    this.customerPromise.catch(() => {})
  }

  public cancel(reason: string = 'Simulation stopped'): void {
    if (this.cookPromiseStatus === 'PENDING') {
      this.rejectCook(new Error(reason))
    }
    if (this.customerPromiseStatus === 'PENDING') {
      this.rejectCustomer(new Error(reason))
    }
    this.status = 'CANCELLED'
  }
}
