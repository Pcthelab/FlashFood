package com.flashfood.domain.model;

/**
 * Java 21 Record representing a menu item.
 */
public record OrderItem(
    String id,
    String name,
    String emoji,
    double price
) {}
