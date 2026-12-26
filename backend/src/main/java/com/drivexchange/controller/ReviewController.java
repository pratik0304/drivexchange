package com.drivexchange.controller;

import com.drivexchange.dto.ReviewRequest;
import com.drivexchange.model.Review;
import com.drivexchange.model.Transaction;
import com.drivexchange.model.User;
import com.drivexchange.model.enums.ReviewStatus;
import com.drivexchange.model.enums.TransactionStatus;
import com.drivexchange.repository.ReviewRepository;
import com.drivexchange.repository.TransactionRepository;
import com.drivexchange.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewRepository reviewRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public ReviewController(
            ReviewRepository reviewRepository,
            TransactionRepository transactionRepository,
            UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/seller/{sellerId}")
    public Map<String, Object> getSellerReviews(@PathVariable Long sellerId) {
        List<Review> reviews = reviewRepository.findBySellerIdAndStatusOrderByCreatedAtDesc(sellerId, ReviewStatus.APPROVED);
        double avgRating = reviews.stream().mapToInt(Review::getRating).average().orElse(0.0);
        return Map.of(
                "reviews", reviews,
                "averageRating", Math.round(avgRating * 10.0) / 10.0,
                "totalReviews", reviews.size()
        );
    }

    @PostMapping
    public Review createReview(@Valid @RequestBody ReviewRequest req, Authentication auth) {
        User buyer = userRepository.findByEmail(auth.getName()).orElseThrow();
        Transaction tx = transactionRepository.findById(req.transactionId())
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found"));

        if (!tx.getBuyer().getId().equals(buyer.getId())) {
            throw new IllegalStateException("Only the buyer of this vehicle can submit a review");
        }
        if (tx.getStatus() == TransactionStatus.FAILED) {
            throw new IllegalStateException("Cannot review a failed transaction");
        }
        if (reviewRepository.existsByTransactionIdAndBuyerId(tx.getId(), buyer.getId())) {
            throw new IllegalStateException("You have already reviewed this transaction");
        }

        Review review = new Review();
        review.setTransaction(tx);
        review.setSeller(tx.getSeller());
        review.setBuyer(buyer);
        review.setRating(req.rating());
        review.setCarConditionRating(req.carConditionRating());
        review.setCommunicationRating(req.communicationRating());
        review.setComment(req.comment());
        review.setStatus(ReviewStatus.APPROVED);
        return reviewRepository.save(review);
    }
}
