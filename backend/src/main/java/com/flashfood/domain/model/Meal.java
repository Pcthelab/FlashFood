package com.flashfood.domain.model;

import java.util.List;

/**
 * Java 21 Record representing the completed meal produced by the Cook.
 */
public record Meal(
    int orderNumber,
    List<OrderItem> items,
    String preparedBy,
    long preparedAt
) {}
