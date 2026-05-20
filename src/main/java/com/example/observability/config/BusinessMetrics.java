package com.example.observability.config;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;

@Component
public class BusinessMetrics {
    private final Counter loginSuccess;
    private final Counter loginFailure;
    private final Counter ordersCreated;
    private final Counter productsCreated;

    public BusinessMetrics(MeterRegistry registry) {
        loginSuccess = Counter.builder("sentinel.auth.login")
                .description("Auth login attempts")
                .tag("result", "success")
                .register(registry);
        loginFailure = Counter.builder("sentinel.auth.login")
                .description("Auth login attempts")
                .tag("result", "failure")
                .register(registry);
        ordersCreated = Counter.builder("sentinel.orders.created")
                .description("Orders created")
                .register(registry);
        productsCreated = Counter.builder("sentinel.products.created")
                .description("Products created")
                .register(registry);
    }

    public void recordLoginSuccess() {
        loginSuccess.increment();
    }

    public void recordLoginFailure() {
        loginFailure.increment();
    }

    public void recordOrderCreated() {
        ordersCreated.increment();
    }

    public void recordProductCreated() {
        productsCreated.increment();
    }
}
