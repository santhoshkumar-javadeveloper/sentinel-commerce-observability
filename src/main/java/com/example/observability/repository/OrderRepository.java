package com.example.observability.repository;

import com.example.observability.entity.CustomerOrder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {
    Page<CustomerOrder> findByStatusContainingIgnoreCaseOrCustomerNameContainingIgnoreCase(String status, String customerName, Pageable pageable);
}
