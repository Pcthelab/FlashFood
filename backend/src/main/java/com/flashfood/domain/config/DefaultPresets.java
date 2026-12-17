package com.flashfood.domain.config;

import com.flashfood.domain.model.OrderItem;

import java.util.List;

public class DefaultPresets {
    public static final List<OrderItem> MENU_ITEMS = List.of(
            new OrderItem("item-1", "Smash Burger Clássico", "BRG", 28.90),
            new OrderItem("item-2", "Duplo Bacon Cheddar", "DBL", 36.90),
            new OrderItem("item-3", "Batata Rústica", "BAT", 18.50),
            new OrderItem("item-4", "Fritas Cheddar & Bacon", "FRC", 24.00),
            new OrderItem("item-5", "Nuggets Crocantes (8 un)", "NUG", 22.00),
            new OrderItem("item-6", "Milkshake de Morango 400ml", "MLK", 19.90),
            new OrderItem("item-7", "Refrigerante Lata 350ml", "REF", 7.50),
            new OrderItem("item-8", "Sundae de Caramelo", "SND", 14.90)
    );

    public record CustomerPreset(String name, String avatar) {}

    public static final List<CustomerPreset> CUSTOMER_PRESETS = List.of(
            new CustomerPreset("Alice", "AL"),
            new CustomerPreset("Bruno", "BR"),
            new CustomerPreset("Carlos", "CA"),
            new CustomerPreset("Diana", "DI"),
            new CustomerPreset("Eduardo", "ED"),
            new CustomerPreset("Fernanda", "FE"),
            new CustomerPreset("Gabriel", "GA"),
            new CustomerPreset("Helena", "HE"),
            new CustomerPreset("Igor", "IG"),
            new CustomerPreset("Julia", "JU"),
            new CustomerPreset("Lucas", "LU"),
            new CustomerPreset("Mariana", "MA")
    );
}
