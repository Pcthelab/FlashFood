import type { IOrderTicket, Meal, OrderItem } from './order.types'

export type CustomerState =
  | 'IN_ARRIVAL_LINE'
  | 'ORDERING'
  | 'IN_SERVING_LINE'
  | 'PICKING_UP'
  | 'DINING'
  | 'LEFT'
  | 'CANCELLED'

export interface ICustomer {
  id: string
  name: string
  paymentMethod?: 'Pix' | 'Cartão de Crédito' | 'Débito' | 'iFood Online'
  selectedItems?: OrderItem[]
  avatar: string
  state: CustomerState
  orderNumber?: number
  orderCreatedAt?: number
  orderTicket?: IOrderTicket
  arrivedAt: number
  orderedAt?: number
  pickedUpAt?: number
  diningUntil?: number

  // Customer reacts when their customerPromise resolves (using native Promises)
  waitForOrder: (customerPromise: Promise<IOrderTicket>) => Promise<IOrderTicket | null>
  proceedToDining: (diningDurationMs: number) => Promise<void>
  cancel: (reason: string) => void
  leaveDiningNow: () => void
}

export interface IOrderTaker {
  id: string
  name: string
  avatar: string
  isBusy: boolean
  currentCustomer: ICustomer | null
  currentOrderNumber: number | null
  takeOrder: (
    customer: ICustomer,
    orderNumber: number,
    durationMs: number,
    signal?: AbortSignal
  ) => Promise<IOrderTicket>
}

export interface ICook {
  id: string
  name: string
  avatar: string
  isBusy: boolean
  currentTicket: IOrderTicket | null
  cookOrder: (
    ticket: IOrderTicket,
    cookTimeMs: number,
    signal?: AbortSignal
  ) => Promise<Meal>
}

export interface IServer {
  id: string
  name: string
  avatar: string
  isBusy: boolean
  currentTicket: IOrderTicket | null
  readyTicketForPickup: IOrderTicket | null
  serveOrder: (
    ticket: IOrderTicket,
    meal: Meal,
    deliveryTimeMs: number,
    signal?: AbortSignal
  ) => Promise<void>
}

export interface IQueue<T> {
  enqueue: (item: T) => void
  dequeue: () => T | undefined
  peek: () => T | undefined
  size: () => number
  isEmpty: () => boolean
  getItems: () => T[]
  clear: () => void
}
