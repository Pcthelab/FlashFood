package com.flashfood.dto.simulation;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record SimulationSessionResponse(
        UUID id,
        String status,
        long customerArrivalIntervalMs,
        long cookFulfillmentIntervalMs,
        long orderTakerTimeMs,
        long serverDeliveryTimeMs,
        BigDecimal speedMultiplier,
        Instant startedAt,
        Instant endedAt,
        int totalOrders,
        BigDecimal totalRevenue,
        long avgWaitTimeMs
) {}
