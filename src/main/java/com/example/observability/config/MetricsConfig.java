package com.example.observability.config;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.atomic.AtomicInteger;

@Configuration
public class MetricsConfig {
    @Bean
    AtomicInteger activeRequests(MeterRegistry registry) {
        AtomicInteger active = new AtomicInteger();
        Gauge.builder("sentinel_active_requests", active, AtomicInteger::get)
                .description("Currently active application HTTP requests")
                .register(registry);
        return active;
    }

    @Bean
    Filter activeRequestsFilter(AtomicInteger activeRequests) {
        return (ServletRequest request, ServletResponse response, FilterChain chain) -> {
            activeRequests.incrementAndGet();
            try {
                chain.doFilter(request, response);
            } finally {
                activeRequests.decrementAndGet();
            }
        };
    }
}
