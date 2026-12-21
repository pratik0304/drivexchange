package com.drivexchange.repository;

import com.drivexchange.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findByBuyerIdOrSellerIdOrderByCreatedAtDesc(Long buyerId, Long sellerId);
    List<Transaction> findAllByOrderByCreatedAtDesc();
    boolean existsByCarListingId(Long carId);
}
