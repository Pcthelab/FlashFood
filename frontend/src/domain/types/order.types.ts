export interface OrderItem {
  id: string
  name: string
  emoji: string
  price: number
}

export type OrderStatus =
  | 'WAITING_COOK'
  | 'COOKING'
  | 'WAITING_SERVER'
  | 'DELIVERING'
  | 'READY_FOR_PICKUP'
  | 'COMPLETED'
  | 'CANCELLED'

export type PromiseStatus = 'PENDING' | 'FULFILLED' | 'REJECTED'
export type PaymentMethod = 'Pix' | 'Cartão de Crédito' | 'Débito' | 'iFood Online'

export interface Meal {
  orderNumber: number
  items: OrderItem[]
  preparedBy: string
  preparedAt: number
}

/**
 * Interface Segregation: Cook only needs what's necessary to cook
 */
export interface ICookableTicket {
  orderNumber: number
  items: OrderItem[]
  status: OrderStatus
  resolveCook: (meal: Meal) => void
  rejectCook: (reason?: unknown) => void
}

/**
 * Interface Segregation: Server only needs what's necessary to deliver
 */
export interface IServableTicket {
  orderNumber: number
  customerName: string
  status: OrderStatus
  resolveCustomer: (ticket: IOrderTicket) => void
  rejectCustomer: (reason?: unknown) => void
}

export interface IOrderTicket extends ICookableTicket, IServableTicket {
  orderNumber: number
  customerId: string
  customerName: string
  customerAvatar: string
  items: OrderItem[]
  totalPrice: number
  status: OrderStatus
  createdAt: number
  startedCookingAt?: number
  completedCookingAt?: number
  deliveredAt?: number
  pickedUpAt?: number
  paidAt?: number
  tableReleasedAt?: number
  responsibleCook?: string
  paymentMethod?: PaymentMethod

  // The two distinct promises as required by the spec:
  // 1. cookPromise: The Server waits on while the Cook prepares the order
  cookPromise: Promise<Meal>
  // 2. customerPromise: The Customer waits on while in the serving line
  customerPromise: Promise<IOrderTicket>

  cookPromiseStatus: PromiseStatus
  customerPromiseStatus: PromiseStatus

  resolveCook: (meal: Meal) => void
  rejectCook: (reason?: unknown) => void
  resolveCustomer: (ticket: IOrderTicket) => void
  rejectCustomer: (reason?: unknown) => void

  cancel: (reason: string) => void
}
