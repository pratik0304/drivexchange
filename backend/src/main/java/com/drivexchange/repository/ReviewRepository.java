package com.drivexchange.repository;

import com.drivexchange.model.Review;
import com.drivexchange.model.enums.ReviewStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findBySellerIdAndStatusOrderByCreatedAtDesc(Long sellerId, ReviewStatus status);
    List<Review> findAllByOrderByCreatedAtDesc();
    boolean existsByTransactionIdAndBuyerId(Long transactionId, Long buyerId);
}
