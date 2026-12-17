import type {
  EventCallback,
  IEventBus,
  SimulationEventPayloads,
  SimulationEventType,
} from '../types/events.types'

/**
 * EventBus implements the Observer pattern, decoupling Domain Actors
 * from the Presentation Layer (SOLID SRP & DIP).
 */
export class EventBus implements IEventBus {
  private listeners: Map<SimulationEventType, Set<EventCallback<any>>> = new Map()

  public on<T extends SimulationEventType>(
    event: T,
    callback: EventCallback<T>
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }

    const set = this.listeners.get(event)!
    set.add(callback)

    // Return unsubscribe function
    return () => {
      set.delete(callback)
      if (set.size === 0) {
        this.listeners.delete(event)
      }
    }
  }

  public emit<T extends SimulationEventType>(
    event: T,
    payload: SimulationEventPayloads[T]
  ): void {
    const set = this.listeners.get(event)
    if (!set) return

    set.forEach((callback) => {
      try {
        callback(payload)
      } catch (err) {
        console.error(`Error in event listener for ${event}:`, err)
      }
    })
  }

  public clear(): void {
    this.listeners.clear()
  }
}
