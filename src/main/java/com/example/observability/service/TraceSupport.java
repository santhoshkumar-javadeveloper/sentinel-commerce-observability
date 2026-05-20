package com.example.observability.service;

import io.micrometer.observation.Observation;
import io.micrometer.observation.ObservationRegistry;
import org.springframework.stereotype.Component;

import java.util.function.Supplier;

@Component
public class TraceSupport {
    private final ObservationRegistry registry;

    public TraceSupport(ObservationRegistry registry) {
        this.registry = registry;
    }

    public <T> T span(String name, Supplier<T> supplier) {
        return Observation.createNotStarted(name, registry).observe(supplier);
    }

    public void span(String name, Runnable runnable) {
        Observation.createNotStarted(name, registry).observe(runnable);
    }
}
