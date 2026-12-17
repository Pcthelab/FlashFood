import { describe, it, expect, vi } from 'vitest'
import { OrderTicket } from '../domain/models/OrderTicket'
import { Customer } from '../domain/models/Customer'
import { Cook } from '../domain/models/Cook'
import { Server } from '../domain/models/Server'
import { TimerService } from '../domain/services/TimerService'
import { DEFAULT_MENU_ITEMS } from '../domain/constants/menu'

describe('Native Promise Workflow (No async/await in domain)', () => {
  it('instantiates an OrderTicket with two independent native Promises in PENDING state', () => {
    const timer = new TimerService(100)
    const customer = new Customer({
      id: 'c1',
      name: 'Alice',
      avatar: '👩',
      timerService: timer,
    })

    const ticket = new OrderTicket({
      orderNumber: 1,
      customer,
      items: [DEFAULT_MENU_ITEMS[0]],
    })

    expect(ticket.cookPromise).toBeInstanceOf(Promise)
    expect(ticket.customerPromise).toBeInstanceOf(Promise)
    expect(ticket.cookPromiseStatus).toBe('PENDING')
    expect(ticket.customerPromiseStatus).toBe('PENDING')
  })

  it('coordinates Cook and Server solely through native Promise chains (.then)', () => {
    const timer = new TimerService(100) // 100x speed
    const cook = new Cook({ timerService: timer })
    const server = new Server({ timerService: timer })
    const customer = new Customer({
      id: 'c1',
      name: 'Bob',
      avatar: '👨',
      timerService: timer,
    })

    const ticket = new OrderTicket({
      orderNumber: 42,
      customer,
      items: [DEFAULT_MENU_ITEMS[0]],
    })

    const onCustomerPickedUp = vi.fn()

    // 1. Customer waits on their customerPromise
    customer.waitForOrder(ticket.customerPromise).then((servedTicket) => {
      if (servedTicket) {
        onCustomerPickedUp(servedTicket.orderNumber)
      }
    })

    // 2. Server binds to the ticket's cookPromise
    const serverPromise = server.listenAndServe(ticket, 10)

    // 3. Cook prepares the order
    const cookPromise = cook.cookOrder(ticket, 10)

    // Return the combined promise chain to Vitest
    return Promise.all([cookPromise, serverPromise]).then(() => {
      expect(ticket.cookPromiseStatus).toBe('FULFILLED')
      expect(ticket.customerPromiseStatus).toBe('FULFILLED')
      expect(customer.state).toBe('PICKING_UP')
      expect(onCustomerPickedUp).toHaveBeenCalledWith(42)
    })
  })

  it('cancels pending promises cleanly when abort signal is triggered', () => {
    const timer = new TimerService(1)
    const customer = new Customer({
      id: 'c2',
      name: 'Charlie',
      avatar: '🧔',
      timerService: timer,
    })

    const ticket = new OrderTicket({
      orderNumber: 99,
      customer,
      items: [DEFAULT_MENU_ITEMS[0]],
    })

    ticket.cancel('User stopped simulation')

    expect(ticket.cookPromiseStatus).toBe('REJECTED')
    expect(ticket.customerPromiseStatus).toBe('REJECTED')
    expect(ticket.status).toBe('CANCELLED')

    return ticket.cookPromise.catch((err) => {
      expect(err.message).toBe('User stopped simulation')
    })
  })
})
