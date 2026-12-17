import type { ICustomer, CustomerState } from '../types/actor.types'
import type { IOrderTicket, OrderItem } from '../types/order.types'
import type { ITimerService } from '../services/TimerService'

export interface CustomerProps {
  id: string
  name: string
  paymentMethod?: ICustomer['paymentMethod']
  selectedItems?: OrderItem[]
  avatar: string
  timerService: ITimerService
  onStateChange?: (customer: ICustomer, newState: CustomerState) => void
}

/**
 * Customer actor (Single Responsibility: Customer lifecycle and eating).
 * Listens to customerPromise using native Promises (.then, .catch), STRICTLY without async/await.
 */
export class Customer implements ICustomer {
  public readonly id: string
  public readonly name: string
  public readonly paymentMethod?: ICustomer['paymentMethod']
  public readonly selectedItems?: OrderItem[]
  public readonly avatar: string
  public state: CustomerState = 'IN_ARRIVAL_LINE'
  public orderTicket?: IOrderTicket
  public readonly arrivedAt: number
  public orderedAt?: number
  public pickedUpAt?: number
  public diningUntil?: number

  private timerService: ITimerService
  private onStateChange?: (customer: ICustomer, newState: CustomerState) => void
  private abortController: AbortController = new AbortController()

  constructor(props: CustomerProps) {
    this.id = props.id
    this.name = props.name
    this.paymentMethod = props.paymentMethod
    this.selectedItems = props.selectedItems
    this.avatar = props.avatar
    this.timerService = props.timerService
    this.onStateChange = props.onStateChange
    this.arrivedAt = Date.now()
  }

  private transitionTo(newState: CustomerState): void {
    this.state = newState
    if (this.onStateChange) {
      this.onStateChange(this, newState)
    }
  }

  /**
   * The Customer waits on the customerPromise given to them by the OrderTaker.
   * STRICT CONSTRAINT: Native .then() / .catch() chaining without async/await.
   */
  public waitForOrder(customerPromise: Promise<IOrderTicket>): Promise<IOrderTicket | null> {
    this.transitionTo('IN_SERVING_LINE')

    return customerPromise
      .then((ticket) => {
        this.pickedUpAt = Date.now()
        this.transitionTo('PICKING_UP')
        return ticket
      })
      .catch((_error) => {
        if (this.state !== 'CANCELLED') {
          this.transitionTo('CANCELLED')
        }
        return null
      })
  }

  /**
   * Proceed to dining area, eat, and leave.
   * STRICT CONSTRAINT: Native .then() chaining without async/await.
   */
  public proceedToDining(diningDurationMs: number): Promise<void> {
    this.transitionTo('DINING')
    this.diningUntil = Date.now() + diningDurationMs

    return this.timerService
      .delay(diningDurationMs, this.abortController.signal)
      .then(() => {
        this.transitionTo('LEFT')
      })
      .catch((error) => {
        // If aborted/cancelled during dining
        if (this.state !== 'CANCELLED') {
          this.transitionTo('CANCELLED')
        }
        return Promise.reject(error)
      })
  }

  public cancel(reason: string = 'Simulation stopped'): void {
    this.abortController.abort(new Error(reason))
    this.transitionTo('CANCELLED')
  }

  public leaveDiningNow(): void {
    if (this.state !== 'DINING') return
    this.abortController.abort(new Error('Table released'))
    this.transitionTo('LEFT')
  }
}
