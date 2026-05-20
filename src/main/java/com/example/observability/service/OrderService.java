package com.example.observability.service;

import com.example.observability.config.BusinessMetrics;
import com.example.observability.dto.OrderDtos;
import com.example.observability.entity.CustomerOrder;
import com.example.observability.exception.ApiException;
import com.example.observability.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private final OrderRepository repository;
    private final TraceSupport trace;
    private final BusinessMetrics metrics;

    public OrderService(OrderRepository repository, TraceSupport trace, BusinessMetrics metrics) {
        this.repository = repository;
        this.trace = trace;
        this.metrics = metrics;
    }

    public Page<OrderDtos.OrderResponse> list(String search, Pageable pageable) {
        return trace.span("order.database.list", () -> {
            Page<CustomerOrder> page = search == null || search.isBlank()
                    ? repository.findAll(pageable)
                    : repository.findByStatusContainingIgnoreCaseOrCustomerNameContainingIgnoreCase(search, search, pageable);
            return page.map(this::toResponse);
        });
    }

    public OrderDtos.OrderResponse create(OrderDtos.OrderRequest request) {
        CustomerOrder order = new CustomerOrder();
        trace.span("order.business.assign-fields", () -> {
            order.setCustomerName(request.customerName());
            order.setTotalAmount(request.totalAmount());
            order.setStatus(request.status());
        });
        CustomerOrder saved = trace.span("order.database.create", () -> repository.save(order));
        metrics.recordOrderCreated();
        log.info("order_created id={} status={} amount={}", saved.getId(), saved.getStatus(), saved.getTotalAmount());
        return toResponse(saved);
    }

    public OrderDtos.OrderResponse update(Long id, OrderDtos.OrderRequest request) {
        CustomerOrder order = find(id);
        order.setCustomerName(request.customerName());
        order.setTotalAmount(request.totalAmount());
        order.setStatus(request.status());
        return toResponse(trace.span("order.database.update", () -> repository.save(order)));
    }

    public void delete(Long id) {
        CustomerOrder order = find(id);
        trace.span("order.database.delete", () -> repository.delete(order));
        log.info("order_deleted id={}", id);
    }

    private CustomerOrder find(Long id) {
        return trace.span("order.database.find", () -> repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found")));
    }

    private OrderDtos.OrderResponse toResponse(CustomerOrder order) {
        return new OrderDtos.OrderResponse(order.getId(), order.getCustomerName(), order.getTotalAmount(), order.getStatus());
    }
}
