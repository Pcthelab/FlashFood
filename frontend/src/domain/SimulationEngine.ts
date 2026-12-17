import type {
  SimulationConfig,
  SimulationStats,
  SimulationStatus,
} from './types/config.types'
import type {
  ICustomer,
  IOrderTaker,
  ICook,
  IServer,
  IQueue,
  CustomerState,
} from './types/actor.types'
import type { IOrderTicket, Meal, OrderItem, PromiseStatus } from './types/order.types'
import type { IEventBus } from './types/events.types'
import { EventBus } from './services/EventBus'
import { type ITimerService, TimerService } from './services/TimerService'
import { Queue } from './models/Queue'
import { Customer } from './models/Customer'
import { OrderTaker } from './models/OrderTaker'
import { Cook } from './models/Cook'
import { Server } from './models/Server'
import { DEFAULT_MENU_ITEMS, CUSTOMER_PRESETS } from './constants/menu'

export interface SimulationEngineProps {
  config: SimulationConfig
  eventBus?: IEventBus
  timerService?: ITimerService
  orderTaker?: IOrderTaker
  cook?: ICook
  server?: IServer
  customerArrivalQueue?: IQueue<ICustomer>
  kitchenQueue?: IQueue<IOrderTicket>
}

/**
 * SimulationEngine coordinates the take-away restaurant operation.
 * Demonstrates Dependency Inversion (accepts injected abstractions) and Single Responsibility.
 *
 * All asynchronous coordination uses native Promises without async/await.
 */
export class SimulationEngine {
  private config: SimulationConfig
  public readonly eventBus: IEventBus
  public readonly timerService: ITimerService

  // Actors
  public readonly orderTaker: IOrderTaker
  public readonly cook: ICook
  public readonly server: IServer

  // Queues
  public readonly customerArrivalQueue: IQueue<ICustomer>
  public readonly kitchenQueue: IQueue<IOrderTicket>

  // Active tracking sets
  public readonly servingLineCustomers: ICustomer[] = []
  public readonly diningCustomers: ICustomer[] = []
  public readonly completedCustomers: ICustomer[] = []
  public readonly activeTickets: Map<number, IOrderTicket> = new Map()

  // State
  private status: SimulationStatus = 'IDLE'
  private orderCounter: number = 0
  private customerPresetIndex: number = 0
  private abortController: AbortController | null = null
  private arrivalAbortController: AbortController | null = null
  private automaticArrivalsEnabled = false
  private statsIntervalId: ReturnType<typeof setInterval> | null = null
  private startTime: number = 0
  private totalWaitTimeAccumulator: number = 0
  private totalCompletedOrdersCount: number = 0

  constructor(props: SimulationEngineProps) {
    this.config = { ...props.config }
    this.eventBus = props.eventBus || new EventBus()
    this.timerService =
      props.timerService || new TimerService(props.config.speedMultiplier)

    // Handlers for Promise state changes
    const onPromiseStateChange = (
      orderNumber: number,
      type: 'cookPromise' | 'customerPromise',
      status: PromiseStatus
    ) => {
      this.eventBus.emit('PROMISE_STATE_CHANGED', {
        orderNumber,
        promiseType: type,
        status,
        timestamp: Date.now(),
      })
      this.emitStats()
    }

    // Dependency Injection of actors (Open/Closed & Liskov Substitution)
    this.orderTaker =
      props.orderTaker ||
      new OrderTaker({
        timerService: this.timerService,
        menuItems: DEFAULT_MENU_ITEMS,
        onPromiseStateChange,
      })

    this.cook =
      props.cook ||
      new Cook({
        timerService: this.timerService,
      })

    this.server =
      props.server ||
      new Server({
        timerService: this.timerService,
      })

    this.customerArrivalQueue =
      props.customerArrivalQueue || new Queue<ICustomer>()
    this.kitchenQueue = props.kitchenQueue || new Queue<IOrderTicket>()
  }

  public getStatus(): SimulationStatus {
    return this.status
  }

  public getConfig(): SimulationConfig {
    return { ...this.config }
  }

  public updateConfig(newConfig: Partial<SimulationConfig>): void {
    this.config = { ...this.config, ...newConfig }
    if (newConfig.speedMultiplier !== undefined) {
      this.timerService.setSpeedMultiplier(newConfig.speedMultiplier)
    }
  }

  /**
   * Starts the simulation.
   * Spawns new customers at a fixed interval (customerArrivalIntervalMs).
   * Runs the Order Taker loop and Kitchen loop.
   */
  public start(automaticArrivals = false): void {
    if (this.status === 'RUNNING') {
      this.setAutomaticArrivals(automaticArrivals)
      return
    }

    this.status = 'RUNNING'
    this.abortController = new AbortController()
    this.startTime = Date.now()
    this.timerService.setSpeedMultiplier(this.config.speedMultiplier)

    this.eventBus.emit('SIMULATION_STARTED', { timestamp: Date.now() })

    // Setup periodic stats emission for the UI
    this.statsIntervalId = setInterval(() => {
      if (this.status === 'RUNNING') {
        this.emitStats()
      }
    }, 250)

    this.setAutomaticArrivals(automaticArrivals)

    // 2. Start Order Taker Processing Loop
    this.tryProcessOrderTaker()

    // 3. Start Kitchen Cooking Loop
    this.tryProcessKitchenQueue()

    // 4. Handle optional max run time limit
    if (this.config.maxRunTimeSeconds && this.config.maxRunTimeSeconds > 0) {
      const maxMs = this.config.maxRunTimeSeconds * 1000
      this.timerService
        .delay(maxMs, this.abortController.signal)
        .then(() => {
          if (this.status === 'RUNNING') {
            this.stop('Max run time reached')
            this.status = 'COMPLETED'
            this.eventBus.emit('SIMULATION_COMPLETED', { timestamp: Date.now() })
          }
        })
        .catch(() => {
          // Aborted normally on manual stop
        })
    }
  }

  /**
   * Customer arrival loop: new customers arrive at a constant rate.
   * STRICT CONSTRAINT: Native Promise delay without async/await.
   */
  public setAutomaticArrivals(enabled: boolean): void {
    if (!enabled) {
      this.automaticArrivalsEnabled = false
      this.arrivalAbortController?.abort()
      this.arrivalAbortController = null
      return
    }
    if (this.status !== 'RUNNING' || this.automaticArrivalsEnabled) return
    this.automaticArrivalsEnabled = true
    this.arrivalAbortController = new AbortController()
    this.scheduleNextCustomerArrival()
  }

  private scheduleNextCustomerArrival(): void {
    const arrivalController = this.arrivalAbortController
    if (this.status !== 'RUNNING' || !this.automaticArrivalsEnabled || !arrivalController) return

    this.timerService
      .delay(this.config.customerArrivalIntervalMs, arrivalController.signal)
      .then(() => {
        if (this.status !== 'RUNNING' || !this.automaticArrivalsEnabled || arrivalController !== this.arrivalAbortController) return

        this.spawnCustomer()
        // Recursively schedule next arrival via native Promise
        this.scheduleNextCustomerArrival()
      })
      .catch((_err) => {
        // Cancelled / aborted
      })
  }

  /**
   * Spawns a customer and adds to the arrival queue (Order line).
   */
  public spawnCustomer(
    customerName?: string,
    paymentMethod?: ICustomer['paymentMethod'],
    selectedItems?: OrderItem[]
  ): ICustomer {
    const preset = CUSTOMER_PRESETS[this.customerPresetIndex % CUSTOMER_PRESETS.length]
    this.customerPresetIndex++
    const activeCustomers = [
      ...this.customerArrivalQueue.getItems(),
      ...this.servingLineCustomers,
      ...this.diningCustomers,
      ...(this.orderTaker.currentCustomer ? [this.orderTaker.currentCustomer] : []),
    ]
    const occupiedTableNumbers = new Set(activeCustomers.map((customer) => customer.name.match(/mesa\s*0?(\d+)/i)?.[1]).filter((value): value is string => Boolean(value)))
    let tableNumber = 1
    while (occupiedTableNumbers.has(String(tableNumber))) tableNumber++

    const customer = new Customer({
      id: `cust-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: customerName || `Mesa ${String(tableNumber).padStart(2, '0')} (Salão) · ${preset.name}`,
      paymentMethod: paymentMethod ?? 'Pix',
      selectedItems,
      avatar: preset.avatar,
      timerService: this.timerService,
      onStateChange: (c, state) => this.handleCustomerStateChange(c, state),
    })

    this.customerArrivalQueue.enqueue(customer)

    this.eventBus.emit('CUSTOMER_ARRIVED', {
      customer,
      waitingQueueSize: this.customerArrivalQueue.size(),
    })

    this.emitStats()

    // Prompt Order Taker to process if idle
    this.tryProcessOrderTaker()

    return customer
  }

  public releaseTable(tableNumber: number): boolean {
    const customers = this.diningCustomers.filter((item) => Number(item.name.match(/mesa\s*0?(\d+)/i)?.[1]) === tableNumber)
    if (!customers.length) return false
    customers.forEach((customer) => customer.leaveDiningNow())
    return true
  }

  /**
   * Order Taker loop: takes next customer from arrival queue.
   * STRICT CONSTRAINT: Native Promise chaining without async/await.
   */
  private tryProcessOrderTaker(): void {
    if (
      this.status !== 'RUNNING' ||
      this.orderTaker.isBusy ||
      this.customerArrivalQueue.isEmpty() ||
      !this.abortController
    ) {
      return
    }

    const nextCustomer = this.customerArrivalQueue.dequeue()
    if (!nextCustomer) return

    this.orderCounter++
    const orderNumber = this.orderCounter

    this.eventBus.emit('ORDER_STARTED', {
      customer: nextCustomer,
      orderTaker: this.orderTaker,
    })

    // Order Taker processes order ticket
    this.orderTaker
      .takeOrder(
        nextCustomer,
        orderNumber,
        this.config.orderTakerTimeMs,
        this.abortController.signal
      )
      .then((ticket) => {
        this.activeTickets.set(ticket.orderNumber, ticket)

        // Customer enters serving line waiting for order
        this.servingLineCustomers.push(nextCustomer)

        this.eventBus.emit('ORDER_TICKET_CREATED', {
          ticket,
          orderTaker: this.orderTaker,
        })

        // Enqueue ticket into kitchen queue
        this.kitchenQueue.enqueue(ticket)

        // Bind Server to listen to cookPromise!
        this.bindServerToTicket(ticket)

        // Try to trigger kitchen cooking if idle
        this.tryProcessKitchenQueue()

        // Check if there are more customers waiting in order line
        this.tryProcessOrderTaker()

        this.emitStats()
      })
      .catch((_err) => {
        // Cancelled or aborted
      })
  }

  /**
   * Binds the Server to wait on ticket.cookPromise!
   * STRICT CONSTRAINT: Native .then() chaining without async/await.
   */
  private bindServerToTicket(ticket: IOrderTicket): void {
    // Server listens on the cookPromise
    ticket.cookPromise
      .then((meal: Meal) => {
        if (this.status !== 'RUNNING' || !this.abortController) return

        this.eventBus.emit('COOK_FINISHED', {
          ticket,
          meal,
          cook: this.cook,
        })

        this.eventBus.emit('SERVER_DELIVERING', {
          ticket,
          server: this.server,
        })

        // Server delivers the meal to the pickup counter and resolves customerPromise
        return this.server
          .serveOrder(
            ticket,
            meal,
            this.config.serverDeliveryTimeMs,
            this.abortController.signal
          )
          .then(() => {
            this.eventBus.emit('ORDER_READY_FOR_PICKUP', {
              ticket,
              server: this.server,
              servingLineSize: this.servingLineCustomers.length,
            })
            this.emitStats()
          })
      })
      .catch((_err) => {
        // Cancelled or aborted
      })
  }

  /**
   * Kitchen cooking loop: Cook fulfills ticket at fixed interval.
   * STRICT CONSTRAINT: Native Promise chaining without async/await.
   */
  private tryProcessKitchenQueue(): void {
    if (
      this.status !== 'RUNNING' ||
      this.cook.isBusy ||
      this.kitchenQueue.isEmpty() ||
      !this.abortController
    ) {
      return
    }

    const nextTicket = this.kitchenQueue.dequeue()
    if (!nextTicket) return

    this.eventBus.emit('COOK_STARTED', {
      ticket: nextTicket,
      cook: this.cook,
    })

    this.cook
      .cookOrder(
        nextTicket,
        this.config.cookFulfillmentIntervalMs,
        this.abortController.signal
      )
      .then(() => {
        // Cook is now free! Process next ticket in kitchen queue
        this.tryProcessKitchenQueue()
        this.emitStats()
      })
      .catch((_err) => {
        // Cancelled or aborted
      })
  }

  /**
   * Reacts to Customer state changes as promises resolve.
   */
  private handleCustomerStateChange(
    customer: ICustomer,
    newState: CustomerState
  ): void {
    if (newState === 'PICKING_UP') {
      // Remove from serving line
      const index = this.servingLineCustomers.indexOf(customer)
      if (index !== -1) {
        this.servingLineCustomers.splice(index, 1)
      }

      if (customer.orderTicket) {
        customer.orderTicket.status = 'COMPLETED'
        customer.orderTicket.pickedUpAt = Date.now()
        customer.orderTicket.paidAt = customer.orderTicket.pickedUpAt

        // Track wait time
        const waitTime = Date.now() - customer.arrivedAt
        this.totalWaitTimeAccumulator += waitTime
        this.totalCompletedOrdersCount++

        this.eventBus.emit('CUSTOMER_PICKED_UP', {
          customer,
          ticket: customer.orderTicket,
        })
      }

      // Customer proceeds to dining
      customer
        .proceedToDining(this.config.diningTimeMs)
        .then(() => {
          // Handled in DINING and LEFT
        })
        .catch(() => {})
    } else if (newState === 'DINING') {
      this.diningCustomers.push(customer)
      this.eventBus.emit('CUSTOMER_DINING', { customer })
      this.emitStats()
    } else if (newState === 'LEFT') {
      const diningIdx = this.diningCustomers.indexOf(customer)
      if (diningIdx !== -1) {
        this.diningCustomers.splice(diningIdx, 1)
      }
      const tableNumber = customer.name.match(/mesa\s*0?(\d+)/i)?.[1]
      const hasOtherDiners = tableNumber && this.diningCustomers.some((item) => item.name.match(/mesa\s*0?(\d+)/i)?.[1] === tableNumber)
      const hasPendingOrders = tableNumber && [...this.activeTickets.values()].some((ticket) => ticket.customerName.match(/mesa\s*0?(\d+)/i)?.[1] === tableNumber && ticket.status !== 'COMPLETED')
      if (tableNumber && !hasOtherDiners && !hasPendingOrders) {
        const releasedAt = Date.now()
        this.activeTickets.forEach((ticket) => {
          if (ticket.customerName.match(/mesa\s*0?(\d+)/i)?.[1] === tableNumber && ticket.status === 'COMPLETED' && !ticket.tableReleasedAt) ticket.tableReleasedAt = releasedAt
        })
      } else if (customer.orderTicket) customer.orderTicket.tableReleasedAt = Date.now()
      this.completedCustomers.push(customer)
      this.eventBus.emit('CUSTOMER_LEFT', { customer })
      this.emitStats()
    }
  }

  /**
   * Stops simulation at any time (as required by User Story).
   * Cleanly cancels all pending timers and promises.
   */
  public stop(reason: string = 'User stopped simulation'): void {
    if (this.status !== 'RUNNING') return

    this.status = 'STOPPED'
    this.setAutomaticArrivals(false)
    if (this.abortController) {
      this.abortController.abort(new Error(reason))
      this.abortController = null
    }

    if (this.statsIntervalId) {
      clearInterval(this.statsIntervalId)
      this.statsIntervalId = null
    }

    // Cancel all active tickets
    this.activeTickets.forEach((ticket) => {
      ticket.cancel(reason)
    })

    // Cancel remaining customers
    this.customerArrivalQueue.getItems().forEach((c) => c.cancel(reason))
    this.servingLineCustomers.forEach((c) => c.cancel(reason))

    this.eventBus.emit('SIMULATION_STOPPED', {
      timestamp: Date.now(),
      reason,
    })

    this.emitStats()
  }

  /**
   * Resets simulation to initial state.
   */
  public reset(): void {
    if (this.status === 'RUNNING') {
      this.stop('Resetting')
    }

    this.status = 'IDLE'
    this.customerArrivalQueue.clear()
    this.kitchenQueue.clear()
    this.servingLineCustomers.length = 0
    this.diningCustomers.length = 0
    this.completedCustomers.length = 0
    this.activeTickets.clear()

    this.orderCounter = 0
    this.customerPresetIndex = 0
    this.startTime = 0
    this.totalWaitTimeAccumulator = 0
    this.totalCompletedOrdersCount = 0

    this.server.readyTicketForPickup = null
    this.server.currentTicket = null
    this.server.isBusy = false

    this.cook.currentTicket = null
    this.cook.isBusy = false

    this.orderTaker.currentCustomer = null
    this.orderTaker.currentOrderNumber = null
    this.orderTaker.isBusy = false

    this.eventBus.emit('SIMULATION_RESET', { timestamp: Date.now() })
    this.emitStats()
  }

  // --- Display Query Methods (Directly fulfilling User Stories) ---

  /** User Story: text box showing number of customers waiting to place orders */
  public getOrderLineCount(): number {
    return this.customerArrivalQueue.size()
  }

  /** User Story: text box showing order number currently being taken */
  public getCurrentOrderNumberBeingTaken(): number | null {
    return this.orderTaker.currentOrderNumber
  }

  /** User Story: text box showing order number that's being prepared */
  public getCookingOrderNumber(): number | null {
    return this.cook.currentTicket?.orderNumber ?? null
  }

  /** User Story: text box listing waiting orders in sequence + count */
  public getWaitingKitchenOrders(): IOrderTicket[] {
    return this.kitchenQueue.getItems()
  }

  /** User Story: text box showing order number currently available for pickup */
  public getPickupOrderNumber(): number | null {
    return this.server.readyTicketForPickup?.orderNumber ?? null
  }

  /** User Story: text box showing number of customers waiting in serving line */
  public getServingLineCount(): number {
    return this.servingLineCustomers.length
  }

  /** Retrieves computed statistics */
  public getStats(): SimulationStats {
    let totalRevenue = 0
    this.activeTickets.forEach((t) => {
      if (t.status === 'COMPLETED') {
        totalRevenue += t.totalPrice
      }
    })

    const avgWait =
      this.totalCompletedOrdersCount > 0
        ? Math.round(
            this.totalWaitTimeAccumulator / this.totalCompletedOrdersCount
          )
        : 0

    const elapsed = this.startTime > 0 ? Date.now() - this.startTime : 0

    return {
      totalCustomersArrived: this.customerPresetIndex,
      totalOrdersPlaced: this.orderCounter,
      totalOrdersPrepared: Array.from(this.activeTickets.values()).filter(
        (t) => t.cookPromiseStatus === 'FULFILLED'
      ).length,
      totalOrdersDelivered: this.totalCompletedOrdersCount,
      totalRevenue,
      averageWaitTimeMs: avgWait,
      elapsedTimeMs: elapsed,
      activeOrdersCount: Array.from(this.activeTickets.values()).filter(
        (t) => t.status !== 'COMPLETED' && t.status !== 'CANCELLED'
      ).length,
    }
  }

  public emitStats(): void {
    this.eventBus.emit('STATS_UPDATED', { stats: this.getStats() })
  }
}
