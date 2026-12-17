package com.flashfood.infrastructure.dto;

import com.flashfood.domain.config.SimulationConfig;
import com.flashfood.domain.config.SimulationStats;
import com.flashfood.domain.config.SimulationStatus;

import java.util.List;

public record SimulationSnapshotDto(
        SimulationStatus status,
        SimulationConfig config,
        SimulationStats stats,
        int orderLineCount,
        Integer currentOrderNumberBeingTaken,
        Integer cookingOrderNumber,
        List<OrderTicketSummaryDto> waitingKitchenOrders,
        Integer pickupOrderNumber,
        int servingLineCount,
        List<CustomerSummaryDto> arrivalQueue,
        List<CustomerSummaryDto> servingLineCustomers,
        List<CustomerSummaryDto> diningCustomers,
        List<OrderTicketSummaryDto> activeTickets,
        ActorSummaryDto orderTaker,
        ActorSummaryDto cook,
        ActorSummaryDto server
) {
    public record CustomerSummaryDto(
            String id,
            String name,
            String avatar,
            String state,
            Integer orderNumber
    ) {}

    public record OrderTicketSummaryDto(
            int orderNumber,
            String customerName,
            String customerAvatar,
            List<String> items,
            double totalPrice,
            String status,
            String cookPromiseStatus,
            String customerPromiseStatus,
            long createdAt
    ) {}

    public record ActorSummaryDto(
            String id,
            String name,
            String avatar,
            boolean isBusy
    ) {}
}
