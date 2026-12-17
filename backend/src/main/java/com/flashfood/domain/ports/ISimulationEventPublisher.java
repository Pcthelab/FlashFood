package com.flashfood.domain.ports;

import com.flashfood.domain.model.PromiseStatus;
import java.util.List;

/**
 * Observer Pattern / Dependency Inversion (DIP):
 * Allows the Simulation Engine to broadcast events without coupling to Spring, WebSocket, or UI.
 */
public interface ISimulationEventPublisher {
    void onSimulationStarted(long timestamp);
    void onSimulationStopped(long timestamp, String reason);
    void onSimulationCompleted(long timestamp);
    void onSimulationReset(long timestamp);

    void onCustomerArrived(String customerId, String customerName, String avatar, int queueSize);
    void onOrderStarted(String customerName, String takerName);
    void onOrderTicketCreated(int orderNumber, String customerName, List<String> itemNames, double totalPrice);
    void onCookStarted(int orderNumber, String cookName);
    void onCookFinished(int orderNumber, String mealSummary, String cookName);
    void onServerDelivering(int orderNumber, String serverName);
    void onOrderReadyForPickup(int orderNumber, String serverName, int servingLineSize);
    void onCustomerPickedUp(String customerName, int orderNumber);
    void onCustomerDining(String customerName);
    void onCustomerLeft(String customerName);

    void onPromiseStateChanged(int orderNumber, String promiseType, PromiseStatus status, long timestamp);
    void onStatsUpdated(Object statsSnapshot);
}
