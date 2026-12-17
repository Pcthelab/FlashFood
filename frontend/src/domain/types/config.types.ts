export interface SimulationConfig {
  /** Time between new customers arriving in the order line (ms) */
  customerArrivalIntervalMs: number
  /** Time it takes for the cook to fulfill an order ticket (ms) */
  cookFulfillmentIntervalMs: number
  /** Bonus: Time for order taker to create order ticket (ms) */
  orderTakerTimeMs: number
  /** Bonus: Time for server to deliver order to pickup counter (ms) */
  serverDeliveryTimeMs: number
  /** Time customers spend eating at the dining table (ms) */
  diningTimeMs: number
  /** Bonus: Total simulation run time in seconds (0 or null = infinite) */
  maxRunTimeSeconds: number | null
  /** Speed multiplier for simulation (1x, 2x, 5x, 10x) */
  speedMultiplier: number
}

export interface SimulationStats {
  totalCustomersArrived: number
  totalOrdersPlaced: number
  totalOrdersPrepared: number
  totalOrdersDelivered: number
  totalRevenue: number
  averageWaitTimeMs: number
  elapsedTimeMs: number
  activeOrdersCount: number
}

export type SimulationStatus = 'IDLE' | 'RUNNING' | 'PAUSED' | 'STOPPED' | 'COMPLETED'
