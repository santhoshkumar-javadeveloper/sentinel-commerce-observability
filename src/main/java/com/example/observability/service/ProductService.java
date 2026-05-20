package com.example.observability.service;

import com.example.observability.config.BusinessMetrics;
import com.example.observability.dto.ProductDtos;
import com.example.observability.entity.Product;
import com.example.observability.exception.ApiException;
import com.example.observability.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class ProductService {
    private static final Logger log = LoggerFactory.getLogger(ProductService.class);
    private final ProductRepository repository;
    private final TraceSupport trace;
    private final BusinessMetrics metrics;

    public ProductService(ProductRepository repository, TraceSupport trace, BusinessMetrics metrics) {
        this.repository = repository;
        this.trace = trace;
        this.metrics = metrics;
    }

    public Page<ProductDtos.ProductResponse> list(String name, Pageable pageable) {
        return trace.span("product.database.list", () -> {
            Page<Product> page = name == null || name.isBlank()
                    ? repository.findAll(pageable)
                    : repository.findByNameContainingIgnoreCase(name, pageable);
            return page.map(this::toResponse);
        });
    }

    public ProductDtos.ProductResponse create(ProductDtos.ProductRequest request) {
        trace.span("product.validation", () -> {
            if (request.quantity() == 0) {
                log.warn("product_created_with_zero_stock name={}", request.name());
            }
        });
        Product product = new Product();
        product.setName(request.name());
        product.setPrice(request.price());
        product.setQuantity(request.quantity());
        Product saved = trace.span("product.database.create", () -> repository.save(product));
        metrics.recordProductCreated();
        log.info("product_created id={} name={}", saved.getId(), saved.getName());
        return toResponse(saved);
    }

    public ProductDtos.ProductResponse update(Long id, ProductDtos.ProductRequest request) {
        Product product = find(id);
        trace.span("product.business.update-fields", () -> {
            product.setName(request.name());
            product.setPrice(request.price());
            product.setQuantity(request.quantity());
        });
        return toResponse(trace.span("product.database.update", () -> repository.save(product)));
    }

    public void delete(Long id) {
        Product product = find(id);
        trace.span("product.database.delete", () -> repository.delete(product));
        log.info("product_deleted id={}", id);
    }

    private Product find(Long id) {
        return trace.span("product.database.find", () -> repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found")));
    }

    private ProductDtos.ProductResponse toResponse(Product product) {
        return new ProductDtos.ProductResponse(product.getId(), product.getName(), product.getPrice(), product.getQuantity());
    }
}
