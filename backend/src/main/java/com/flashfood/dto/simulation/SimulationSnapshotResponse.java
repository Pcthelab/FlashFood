package com.flashfood.dto.simulation;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record SimulationSnapshotResponse(
        UUID sessionId,
        String status,
        int orderLineCount,
        Integer currentOrderNumberBeingTaken,
        Integer cookingOrderNumber,
        List<OrderTicketDto> waitingKitchenOrders,
        Integer pickupOrderNumber,
        int servingLineCount,
        List<CustomerDto> arrivalQueue,
        List<CustomerDto> servingLineCustomers,
        List<CustomerDto> diningCustomers,
        List<OrderTicketDto> activeTickets,
        ActorDto orderTaker,
        ActorDto cook,
        ActorDto server,
        StatsDto stats
) {
    public record CustomerDto(
            String id,
            String name,
            String state,
            Integer orderNumber
    ) {}

    public record OrderTicketDto(
            int orderNumber,
            String customerName,
            List<OrderItemDto> items,
            BigDecimal totalPrice,
            String status,
            String cookPromiseStatus,
            String customerPromiseStatus,
            long createdAt,
            Long startedCookingAt,
            Long completedCookingAt,
            Long pickedUpAt,
            Long paidAt,
            Long tableReleasedAt,
            String responsibleCook,
            String paymentMethod
    ) {}

    public record OrderItemDto(String name, double price) {}

    public record ActorDto(
            String id,
            String name,
            boolean isBusy
    ) {}

    public record StatsDto(
            int totalCustomersArrived,
            int totalOrdersPlaced,
            int totalOrdersPrepared,
            int totalOrdersDelivered,
            BigDecimal totalRevenue,
            long averageWaitTimeMs,
            long elapsedTimeMs,
            int activeOrdersCount
    ) {}
}
