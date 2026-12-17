import { useSyncExternalStore } from 'react'

let currentTime = 0
let timer: number | undefined
const subscribers = new Set<() => void>()

const subscribe = (listener: () => void) => {
  subscribers.add(listener)
  if (subscribers.size === 1) {
    currentTime = Date.now()
    timer = window.setInterval(() => {
      currentTime = Date.now()
      subscribers.forEach((notify) => notify())
    }, 1000)
  }

  return () => {
    subscribers.delete(listener)
    if (subscribers.size === 0 && timer !== undefined) {
      window.clearInterval(timer)
      timer = undefined
    }
  }
}

const getSnapshot = () => currentTime
const getServerSnapshot = () => 0

export const useClock = () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
