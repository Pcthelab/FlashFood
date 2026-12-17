/**
 * ITimerService abstracts time handling for the simulation.
 * All timing is done strictly through native Promises and NOT async/await.
 */
export interface ITimerService {
  delay(ms: number, signal?: AbortSignal): Promise<void>
  getSpeedMultiplier(): number
  setSpeedMultiplier(speed: number): void
}

export class TimerService implements ITimerService {
  private speedMultiplier: number = 1

  constructor(speedMultiplier: number = 1) {
    this.speedMultiplier = Math.max(0.1, speedMultiplier)
  }

  public getSpeedMultiplier(): number {
    return this.speedMultiplier
  }

  public setSpeedMultiplier(speed: number): void {
    this.speedMultiplier = Math.max(0.1, speed)
  }

  /**
   * Generates a native Promise that resolves after `ms / speedMultiplier` milliseconds,
   * or rejects immediately if the AbortSignal is triggered.
   *
   * STRICT CONSTRAINT: Native Promise used, NO async/await.
   */
  public delay(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Simulation stopped: timer aborted', 'AbortError'))
        return
      }

      const effectiveMs = Math.max(0, Math.round(ms / this.speedMultiplier))
      let timerId: ReturnType<typeof setTimeout> | null = null

      const onAbort = () => {
        if (timerId !== null) {
          clearTimeout(timerId)
        }
        reject(new DOMException('Simulation stopped: timer aborted', 'AbortError'))
      }

      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true })
      }

      timerId = setTimeout(() => {
        if (signal) {
          signal.removeEventListener('abort', onAbort)
        }
        resolve()
      }, effectiveMs)
    })
  }
}
