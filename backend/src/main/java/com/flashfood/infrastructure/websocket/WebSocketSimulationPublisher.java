package com.flashfood.infrastructure.websocket;

import com.flashfood.domain.model.PromiseStatus;
import com.flashfood.domain.ports.ISimulationEventPublisher;
import com.flashfood.infrastructure.dto.SimulationEventDto;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@ConditionalOnProperty(name = "flashfood.simulation.enabled", havingValue = "true")
public class WebSocketSimulationPublisher implements ISimulationEventPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public WebSocketSimulationPublisher(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    private void broadcast(String type, Object payload) {
        SimulationEventDto event = new SimulationEventDto(type, System.currentTimeMillis(), payload);
        messagingTemplate.convertAndSend("/topic/simulation", event);
    }

    @Override
    public void onSimulationStarted(long timestamp) {
        broadcast("SIMULATION_STARTED", Map.of("timestamp", timestamp));
    }

    @Override
    public void onSimulationStopped(long timestamp, String reason) {
        broadcast("SIMULATION_STOPPED", Map.of("timestamp", timestamp, "reason", reason != null ? reason : ""));
    }

    @Override
    public void onSimulationCompleted(long timestamp) {
        broadcast("SIMULATION_COMPLETED", Map.of("timestamp", timestamp));
    }

    @Override
    public void onSimulationReset(long timestamp) {
        broadcast("SIMULATION_RESET", Map.of("timestamp", timestamp));
    }

    @Override
    public void onCustomerArrived(String customerId, String customerName, String avatar, int queueSize) {
        broadcast("CUSTOMER_ARRIVED", Map.of(
                "customerId", customerId,
                "customerName", customerName,
                "avatar", avatar,
                "queueSize", queueSize
        ));
    }

    @Override
    public void onOrderStarted(String customerName, String takerName) {
        broadcast("ORDER_STARTED", Map.of("customerName", customerName, "takerName", takerName));
    }

    @Override
    public void onOrderTicketCreated(int orderNumber, String customerName, List<String> itemNames, double totalPrice) {
        broadcast("ORDER_TICKET_CREATED", Map.of(
                "orderNumber", orderNumber,
                "customerName", customerName,
                "itemNames", itemNames,
                "totalPrice", totalPrice
        ));
    }

    @Override
    public void onCookStarted(int orderNumber, String cookName) {
        broadcast("COOK_STARTED", Map.of("orderNumber", orderNumber, "cookName", cookName));
    }

    @Override
    public void onCookFinished(int orderNumber, String mealSummary, String cookName) {
        broadcast("COOK_FINISHED", Map.of("orderNumber", orderNumber, "mealSummary", mealSummary, "cookName", cookName));
    }

    @Override
    public void onServerDelivering(int orderNumber, String serverName) {
        broadcast("SERVER_DELIVERING", Map.of("orderNumber", orderNumber, "serverName", serverName));
    }

    @Override
    public void onOrderReadyForPickup(int orderNumber, String serverName, int servingLineSize) {
        broadcast("ORDER_READY_FOR_PICKUP", Map.of(
                "orderNumber", orderNumber,
                "serverName", serverName,
                "servingLineSize", servingLineSize
        ));
    }

    @Override
    public void onCustomerPickedUp(String customerName, int orderNumber) {
        broadcast("CUSTOMER_PICKED_UP", Map.of("customerName", customerName, "orderNumber", orderNumber));
    }

    @Override
    public void onCustomerDining(String customerName) {
        broadcast("CUSTOMER_DINING", Map.of("customerName", customerName));
    }

    @Override
    public void onCustomerLeft(String customerName) {
        broadcast("CUSTOMER_LEFT", Map.of("customerName", customerName));
    }

    @Override
    public void onPromiseStateChanged(int orderNumber, String promiseType, PromiseStatus status, long timestamp) {
        broadcast("PROMISE_STATE_CHANGED", Map.of(
                "orderNumber", orderNumber,
                "promiseType", promiseType,
                "status", status.name(),
                "timestamp", timestamp
        ));
    }

    @Override
    public void onStatsUpdated(Object statsSnapshot) {
        broadcast("STATS_UPDATED", statsSnapshot);
    }
}
