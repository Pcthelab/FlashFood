import type { ICustomer, ICook, IOrderTaker, IServer } from './actor.types'
import type { IOrderTicket, Meal } from './order.types'
import type { SimulationStats } from './config.types'

export type SimulationEventType =
  | 'SIMULATION_STARTED'
  | 'SIMULATION_STOPPED'
  | 'SIMULATION_PAUSED'
  | 'SIMULATION_RESUMED'
  | 'SIMULATION_COMPLETED'
  | 'SIMULATION_RESET'
  | 'CUSTOMER_ARRIVED'
  | 'ORDER_STARTED'
  | 'ORDER_TICKET_CREATED'
  | 'COOK_STARTED'
  | 'COOK_FINISHED'
  | 'SERVER_DELIVERING'
  | 'ORDER_READY_FOR_PICKUP'
  | 'CUSTOMER_PICKED_UP'
  | 'CUSTOMER_DINING'
  | 'CUSTOMER_LEFT'
  | 'PROMISE_STATE_CHANGED'
  | 'STATS_UPDATED'

export interface SimulationEventPayloads {
  SIMULATION_STARTED: { timestamp: number }
  SIMULATION_STOPPED: { timestamp: number; reason?: string }
  SIMULATION_PAUSED: { timestamp: number }
  SIMULATION_RESUMED: { timestamp: number }
  SIMULATION_COMPLETED: { timestamp: number }
  SIMULATION_RESET: { timestamp: number }

  CUSTOMER_ARRIVED: { customer: ICustomer; waitingQueueSize: number }
  ORDER_STARTED: { customer: ICustomer; orderTaker: IOrderTaker }
  ORDER_TICKET_CREATED: { ticket: IOrderTicket; orderTaker: IOrderTaker }
  COOK_STARTED: { ticket: IOrderTicket; cook: ICook }
  COOK_FINISHED: { ticket: IOrderTicket; meal: Meal; cook: ICook }
  SERVER_DELIVERING: { ticket: IOrderTicket; server: IServer }
  ORDER_READY_FOR_PICKUP: { ticket: IOrderTicket; server: IServer; servingLineSize: number }
  CUSTOMER_PICKED_UP: { customer: ICustomer; ticket: IOrderTicket }
  CUSTOMER_DINING: { customer: ICustomer }
  CUSTOMER_LEFT: { customer: ICustomer }

  PROMISE_STATE_CHANGED: {
    orderNumber: number
    promiseType: 'cookPromise' | 'customerPromise'
    status: 'PENDING' | 'FULFILLED' | 'REJECTED'
    timestamp: number
  }

  STATS_UPDATED: { stats: SimulationStats }
}

export type EventCallback<T extends SimulationEventType> = (
  payload: SimulationEventPayloads[T]
) => void

export interface IEventBus {
  on<T extends SimulationEventType>(event: T, callback: EventCallback<T>): () => void
  emit<T extends SimulationEventType>(event: T, payload: SimulationEventPayloads[T]): void
  clear(): void
}
