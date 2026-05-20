package com.example.observability.service;

import com.example.observability.dto.CustomerDtos;
import com.example.observability.entity.Customer;
import com.example.observability.exception.ApiException;
import com.example.observability.repository.CustomerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class CustomerService {
    private static final Logger log = LoggerFactory.getLogger(CustomerService.class);
    private final CustomerRepository repository;
    private final TraceSupport trace;

    public CustomerService(CustomerRepository repository, TraceSupport trace) {
        this.repository = repository;
        this.trace = trace;
    }

    public Page<CustomerDtos.CustomerResponse> list(String search, Pageable pageable) {
        return trace.span("customer.database.list", () -> {
            Page<Customer> page = search == null || search.isBlank()
                    ? repository.findAll(pageable)
                    : repository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(search, search, pageable);
            return page.map(this::toResponse);
        });
    }

    public CustomerDtos.CustomerResponse create(CustomerDtos.CustomerRequest request) {
        Customer customer = new Customer();
        customer.setName(request.name());
        customer.setEmail(request.email());
        Customer saved = trace.span("customer.database.create", () -> repository.save(customer));
        log.info("customer_created id={} email={}", saved.getId(), saved.getEmail());
        return toResponse(saved);
    }

    public CustomerDtos.CustomerResponse update(Long id, CustomerDtos.CustomerRequest request) {
        Customer customer = find(id);
        trace.span("customer.business.update-fields", () -> {
            customer.setName(request.name());
            customer.setEmail(request.email());
        });
        return toResponse(trace.span("customer.database.update", () -> repository.save(customer)));
    }

    public void delete(Long id) {
        Customer customer = find(id);
        trace.span("customer.database.delete", () -> repository.delete(customer));
        log.info("customer_deleted id={}", id);
    }

    private Customer find(Long id) {
        return trace.span("customer.database.find", () -> repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found")));
    }

    private CustomerDtos.CustomerResponse toResponse(Customer customer) {
        return new CustomerDtos.CustomerResponse(customer.getId(), customer.getName(), customer.getEmail());
    }
}
