package com.flashfood.domain.model;

public enum OrderStatus {
    WAITING_COOK,
    COOKING,
    WAITING_SERVER,
    DELIVERING,
    READY_FOR_PICKUP,
    COMPLETED,
    CANCELLED
}
