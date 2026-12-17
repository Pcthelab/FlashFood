import type { IQueue } from '../types/actor.types'

/**
 * Generic FIFO Queue adhering to the IQueue interface (Liskov Substitution & Interface Segregation).
 */
export class Queue<T> implements IQueue<T> {
  private items: T[] = []

  public enqueue(item: T): void {
    this.items.push(item)
  }

  public dequeue(): T | undefined {
    return this.items.shift()
  }

  public peek(): T | undefined {
    return this.items[0]
  }

  public size(): number {
    return this.items.length
  }

  public isEmpty(): boolean {
    return this.items.length === 0
  }

  public getItems(): T[] {
    return [...this.items]
  }

  public clear(): void {
    this.items = []
  }
}
