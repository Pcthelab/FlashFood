package com.flashfood.domain.service;

import com.flashfood.domain.config.DefaultPresets;
import com.flashfood.domain.config.SimulationConfig;
import com.flashfood.domain.config.SimulationStats;
import com.flashfood.domain.config.SimulationStatus;
import com.flashfood.domain.model.*;
import com.flashfood.domain.ports.*;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

/**
 * SimulationEngine coordinates the take-away restaurant.
 * Adheres strictly to SOLID principles (DIP, SRP, OCP, LSP, ISP).
 *
 * All asynchronous coordination uses native Java CompletableFuture.
 */
public class SimulationEngine {
    private volatile SimulationConfig config;
    private final ISimulationEventPublisher publisher;
    private final ITimerService timerService;

    // Actors (Injected abstractions)
    private final IOrderTaker orderTaker;
    private final ICook cook;
    private final IServer server;

    // Queues
    private final IQueue<ICustomer> arrivalQueue;
    private final IQueue<OrderTicket> kitchenQueue;

    // Active tracking collections
    private final List<ICustomer> servingLineCustomers = Collections.synchronizedList(new ArrayList<>());
    private final List<ICustomer> diningCustomers = Collections.synchronizedList(new ArrayList<>());
    private final List<ICustomer> completedCustomers = Collections.synchronizedList(new ArrayList<>());
    private final ConcurrentHashMap<Integer, OrderTicket> activeTickets = new ConcurrentHashMap<>();

    // State & Counters
    private volatile SimulationStatus status = SimulationStatus.IDLE;
    private final AtomicInteger orderCounter = new AtomicInteger(0);
    private final AtomicInteger customerIndex = new AtomicInteger(0);
    private volatile long startTime = 0;
    private volatile boolean automaticArrivalsEnabled;
    private volatile long arrivalGeneration;
    private final AtomicLong totalWaitTimeAccumulator = new AtomicLong(0);
    private final AtomicInteger totalCompletedCount = new AtomicInteger(0);

    public SimulationEngine(
            SimulationConfig config,
            ISimulationEventPublisher publisher,
            ITimerService timerService,
            IOrderTaker orderTaker,
            ICook cook,
            IServer server,
            IQueue<ICustomer> arrivalQueue,
            IQueue<OrderTicket> kitchenQueue
    ) {
        this.config = config != null ? config : SimulationConfig.defaultConfig();
        this.publisher = publisher;
        this.timerService = timerService != null ? timerService : new CompletableFutureTimerService(this.config.speedMultiplier());

        // Default actors if not injected
        this.orderTaker = orderTaker != null ? orderTaker : new OrderTaker(
                "taker-1",
                "Alex (Order Taker)",
                "🧑‍💼",
                this.timerService,
                DefaultPresets.MENU_ITEMS,
                this::handlePromiseStateChanged
        );

        this.cook = cook != null ? cook : new Cook(
                "cook-1",
                "Chef Gordon",
                "👨‍🍳",
                this.timerService
        );

        this.server = server != null ? server : new Server(
                "server-1",
                "Sam (Server)",
                "🧑‍🍳",
                this.timerService
        );

        this.arrivalQueue = arrivalQueue != null ? arrivalQueue : new FifoQueue<>();
        this.kitchenQueue = kitchenQueue != null ? kitchenQueue : new FifoQueue<>();
    }

    public synchronized void start() {
        start(false);
    }

    public synchronized void start(boolean automaticArrivals) {
        if (this.status == SimulationStatus.RUNNING) return;

        this.status = SimulationStatus.RUNNING;
        this.startTime = System.currentTimeMillis();
        this.timerService.setSpeedMultiplier(this.config.speedMultiplier());

        if (publisher != null) {
            publisher.onSimulationStarted(this.startTime);
        }

        this.automaticArrivalsEnabled = automaticArrivals;
        long generation = ++arrivalGeneration;
        if (automaticArrivals) scheduleNextCustomerArrival(generation);

        // 2. Start Order Taker Processing
        tryProcessOrderTaker();

        // 3. Start Kitchen Cooking
        tryProcessKitchenQueue();

        // 4. Handle optional max run time limit
        if (config.maxRunTimeSeconds() != null && config.maxRunTimeSeconds() > 0) {
            long maxMs = config.maxRunTimeSeconds() * 1000L;
            timerService.delay(maxMs).thenAccept(v -> {
                if (this.status == SimulationStatus.RUNNING) {
                    stop("Max run time reached");
                    this.status = SimulationStatus.COMPLETED;
                    if (publisher != null) {
                        publisher.onSimulationCompleted(System.currentTimeMillis());
                    }
                }
            });
        }
    }

    private void scheduleNextCustomerArrival(long generation) {
        if (this.status != SimulationStatus.RUNNING || !automaticArrivalsEnabled || generation != arrivalGeneration) return;

        timerService.delay(config.customerArrivalIntervalMs())
                .thenAccept(v -> {
                    if (this.status != SimulationStatus.RUNNING || !automaticArrivalsEnabled || generation != arrivalGeneration) return;

                    spawnCustomer();
                    // Recursively schedule next arrival via native CompletableFuture
                    scheduleNextCustomerArrival(generation);
                });
    }

    public synchronized ICustomer spawnCustomer() {
        return spawnCustomer(null, null);
    }

    public synchronized ICustomer spawnCustomer(String customerName) {
        return spawnCustomer(customerName, null);
    }

    public synchronized ICustomer spawnCustomer(String customerName, String paymentMethod) {
        int idx = customerIndex.getAndIncrement();
        DefaultPresets.CustomerPreset preset = DefaultPresets.CUSTOMER_PRESETS.get(idx % DefaultPresets.CUSTOMER_PRESETS.size());
        java.util.Set<Integer> occupiedTables = new java.util.HashSet<>();
        java.util.List<ICustomer> activeCustomers = new java.util.ArrayList<>(arrivalQueue.getItems());
        activeCustomers.addAll(servingLineCustomers);
        activeCustomers.addAll(diningCustomers);
        if (orderTaker.getCurrentCustomer() != null) activeCustomers.add(orderTaker.getCurrentCustomer());
        activeCustomers.stream().map(c -> tableNumberOf(c.getName())).filter(n -> n > 0).forEach(occupiedTables::add);
        int tableNumber = 1;
        while (occupiedTables.contains(tableNumber)) tableNumber++;
        String tableName = "Mesa " + String.format("%02d", tableNumber) + " (Salão) · " + preset.name();

        ICustomer customer = new Customer(
                "cust-" + System.currentTimeMillis() + "-" + idx,
                customerName != null && !customerName.isBlank() ? customerName : tableName,
                preset.avatar(),
                paymentMethod,
                this.timerService,
                this::handleCustomerStateChange
        );

        arrivalQueue.enqueue(customer);

        if (publisher != null) {
            publisher.onCustomerArrived(customer.getId(), customer.getName(), customer.getAvatar(), arrivalQueue.size());
            publisher.onStatsUpdated(getStats());
        }

        tryProcessOrderTaker();
        return customer;
    }

    public synchronized boolean releaseTable(int tableNumber) {
        java.util.List<ICustomer> customers = diningCustomers.stream()
                .filter(c -> tableNumberOf(c.getName()) == tableNumber)
                .toList();
        if (customers.isEmpty()) return false;
        customers.forEach(ICustomer::leaveDiningNow);
        return true;
    }

    private int tableNumberOf(String name) {
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("(?i)mesa\\s*0?(\\d+)").matcher(name);
        return matcher.find() ? Integer.parseInt(matcher.group(1)) : -1;
    }

    private synchronized void tryProcessOrderTaker() {
        if (this.status != SimulationStatus.RUNNING || orderTaker.isBusy() || arrivalQueue.isEmpty()) {
            return;
        }

        ICustomer customer = arrivalQueue.dequeue();
        if (customer == null) return;

        int orderNumber = orderCounter.incrementAndGet();

        if (publisher != null) {
            publisher.onOrderStarted(customer.getName(), orderTaker.getName());
        }

        orderTaker.takeOrder(customer, orderNumber, config.orderTakerTimeMs())
                .thenAccept(ticket -> {
                    if (ticket == null || this.status != SimulationStatus.RUNNING) return;

                    activeTickets.put(ticket.getOrderNumber(), ticket);
                    servingLineCustomers.add(customer);

                    if (publisher != null) {
                        List<String> itemNames = ticket.getItems().stream().map(OrderItem::name).toList();
                        publisher.onOrderTicketCreated(ticket.getOrderNumber(), ticket.getCustomerName(), itemNames, ticket.getTotalPrice());
                    }

                    kitchenQueue.enqueue(ticket);
                    bindServerToTicket(ticket);
                    tryProcessKitchenQueue();
                    tryProcessOrderTaker();

                    if (publisher != null) {
                        publisher.onStatsUpdated(getStats());
                    }
                });
    }

    private void bindServerToTicket(OrderTicket ticket) {
        // Server explicitly listens to ticket.getCookFuture() using native CompletableFuture
        ticket.getCookFuture().thenAccept(meal -> {
            if (this.status != SimulationStatus.RUNNING) return;

            if (publisher != null) {
                publisher.onCookFinished(ticket.getOrderNumber(), "Meal prepared", cook.getName());
                publisher.onServerDelivering(ticket.getOrderNumber(), server.getName());
            }

            // Server delivers to pickup counter and resolves customerFuture
            server.serveOrder(ticket, meal, config.serverDeliveryTimeMs()).thenAccept(v -> {
                if (publisher != null) {
                    publisher.onOrderReadyForPickup(ticket.getOrderNumber(), server.getName(), servingLineCustomers.size());
                    publisher.onStatsUpdated(getStats());
                }
            });
        });
    }

    private synchronized void tryProcessKitchenQueue() {
        if (this.status != SimulationStatus.RUNNING || cook.isBusy() || kitchenQueue.isEmpty()) {
            return;
        }

        OrderTicket ticket = kitchenQueue.dequeue();
        if (ticket == null) return;

        if (publisher != null) {
            publisher.onCookStarted(ticket.getOrderNumber(), cook.getName());
        }

        cook.cookOrder(ticket, config.cookFulfillmentIntervalMs())
                .thenAccept(meal -> {
                    tryProcessKitchenQueue();
                    if (publisher != null) {
                        publisher.onStatsUpdated(getStats());
                    }
                });
    }

    private void handleCustomerStateChange(ICustomer customer, CustomerState newState) {
        if (newState == CustomerState.PICKING_UP) {
            servingLineCustomers.remove(customer);

            if (customer.getOrderTicket() != null) {
                OrderTicket ticket = customer.getOrderTicket();
                ticket.setStatus(OrderStatus.COMPLETED);
                ticket.setPickedUpAt(System.currentTimeMillis());
                ticket.setPaidAt(ticket.getPickedUpAt());

                long waitTime = System.currentTimeMillis() - customer.getArrivedAt();
                totalWaitTimeAccumulator.addAndGet(waitTime);
                totalCompletedCount.incrementAndGet();

                if (publisher != null) {
                    publisher.onCustomerPickedUp(customer.getName(), ticket.getOrderNumber());
                }
            }

            customer.proceedToDining(config.diningTimeMs());
        } else if (newState == CustomerState.DINING) {
            diningCustomers.add(customer);
            if (publisher != null) {
                publisher.onCustomerDining(customer.getName());
                publisher.onStatsUpdated(getStats());
            }
        } else if (newState == CustomerState.LEFT) {
            diningCustomers.remove(customer);
            completedCustomers.add(customer);
            int tableNumber = tableNumberOf(customer.getName());
            boolean hasOtherDiners = tableNumber > 0 && diningCustomers.stream().anyMatch(c -> tableNumberOf(c.getName()) == tableNumber);
            boolean hasPendingOrders = tableNumber > 0 && activeTickets.values().stream()
                    .anyMatch(ticket -> tableNumberOf(ticket.getCustomerName()) == tableNumber && ticket.getStatus() != OrderStatus.COMPLETED);
            if (tableNumber > 0 && !hasOtherDiners && !hasPendingOrders) {
                long releasedAt = System.currentTimeMillis();
                activeTickets.values().stream()
                        .filter(ticket -> ticket.getStatus() == OrderStatus.COMPLETED && ticket.getTableReleasedAt() == null && tableNumberOf(ticket.getCustomerName()) == tableNumber)
                        .forEach(ticket -> ticket.setTableReleasedAt(releasedAt));
            } else if (customer.getOrderTicket() != null) {
                customer.getOrderTicket().setTableReleasedAt(System.currentTimeMillis());
            }
            if (publisher != null) {
                publisher.onCustomerLeft(customer.getName());
                publisher.onStatsUpdated(getStats());
            }
        }
    }

    private void handlePromiseStateChanged(OrderTicket ticket) {
        if (publisher != null) {
            publisher.onPromiseStateChanged(ticket.getOrderNumber(), "cookPromise", ticket.getCookPromiseStatus(), System.currentTimeMillis());
            publisher.onPromiseStateChanged(ticket.getOrderNumber(), "customerPromise", ticket.getCustomerPromiseStatus(), System.currentTimeMillis());
            publisher.onStatsUpdated(getStats());
        }
    }

    public synchronized void stop(String reason) {
        if (this.status != SimulationStatus.RUNNING) return;

        this.status = SimulationStatus.STOPPED;
        this.automaticArrivalsEnabled = false;
        this.arrivalGeneration++;

        activeTickets.values().forEach(t -> t.cancel(reason));
        arrivalQueue.getItems().forEach(c -> c.cancel(reason));
        servingLineCustomers.forEach(c -> c.cancel(reason));

        if (publisher != null) {
            publisher.onSimulationStopped(System.currentTimeMillis(), reason);
            publisher.onStatsUpdated(getStats());
        }
    }

    public synchronized void reset() {
        if (this.status == SimulationStatus.RUNNING) {
            stop("Resetting");
        }

        this.status = SimulationStatus.IDLE;
        this.arrivalQueue.clear();
        this.kitchenQueue.clear();
        this.servingLineCustomers.clear();
        this.diningCustomers.clear();
        this.completedCustomers.clear();
        this.activeTickets.clear();

        this.orderCounter.set(0);
        this.customerIndex.set(0);
        this.startTime = 0;
        this.totalWaitTimeAccumulator.set(0);
        this.totalCompletedCount.set(0);

        this.orderTaker.reset();
        this.cook.reset();
        this.server.reset();

        if (publisher != null) {
            publisher.onSimulationReset(System.currentTimeMillis());
            publisher.onStatsUpdated(getStats());
        }
    }

    // --- Query Methods for User Stories ---

    public int getOrderLineCount() {
        return arrivalQueue.size();
    }

    public Integer getCurrentOrderNumberBeingTaken() {
        return orderTaker.getCurrentOrderNumber();
    }

    public Integer getCookingOrderNumber() {
        OrderTicket ticket = cook.getCurrentTicket();
        return ticket != null ? ticket.getOrderNumber() : null;
    }

    public List<OrderTicket> getWaitingKitchenOrders() {
        return kitchenQueue.getItems();
    }

    public Integer getPickupOrderNumber() {
        OrderTicket ticket = server.getReadyTicketForPickup();
        return ticket != null ? ticket.getOrderNumber() : null;
    }

    public int getServingLineCount() {
        return servingLineCustomers.size();
    }

    public SimulationStats getStats() {
        double revenue = activeTickets.values().stream()
                .filter(t -> t.getStatus() == OrderStatus.COMPLETED)
                .mapToDouble(OrderTicket::getTotalPrice)
                .sum();

        int completed = totalCompletedCount.get();
        long avgWait = completed > 0 ? (totalWaitTimeAccumulator.get() / completed) : 0;
        long elapsed = startTime > 0 ? (System.currentTimeMillis() - startTime) : 0;

        int preparedCount = (int) activeTickets.values().stream()
                .filter(t -> t.getCookPromiseStatus() == PromiseStatus.FULFILLED)
                .count();

        int activeOrders = (int) activeTickets.values().stream()
                .filter(t -> t.getStatus() != OrderStatus.COMPLETED && t.getStatus() != OrderStatus.CANCELLED)
                .count();

        return new SimulationStats(
                customerIndex.get(),
                orderCounter.get(),
                preparedCount,
                completed,
                revenue,
                avgWait,
                elapsed,
                activeOrders
        );
    }

    public SimulationStatus getStatus() {
        return status;
    }

    public SimulationConfig getConfig() {
        return config;
    }

    public void updateConfig(SimulationConfig newConfig) {
        this.config = newConfig;
        if (this.timerService != null) {
            this.timerService.setSpeedMultiplier(newConfig.speedMultiplier());
        }
    }

    public IOrderTaker getOrderTaker() {
        return orderTaker;
    }

    public ICook getCook() {
        return cook;
    }

    public IServer getServer() {
        return server;
    }

    public List<ICustomer> getArrivalQueue() {
        return arrivalQueue.getItems();
    }

    public List<ICustomer> getServingLineCustomers() {
        return new ArrayList<>(servingLineCustomers);
    }

    public List<ICustomer> getDiningCustomers() {
        return new ArrayList<>(diningCustomers);
    }

    public List<OrderTicket> getActiveTickets() {
        return new ArrayList<>(activeTickets.values());
    }
}
