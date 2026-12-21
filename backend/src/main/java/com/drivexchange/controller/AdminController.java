package com.drivexchange.controller;

import com.drivexchange.model.CarListing;
import com.drivexchange.model.Review;
import com.drivexchange.model.Transaction;
import com.drivexchange.model.User;
import com.drivexchange.model.enums.ListingStatus;
import com.drivexchange.model.enums.NotificationType;
import com.drivexchange.model.enums.ReviewStatus;
import com.drivexchange.repository.CarListingRepository;
import com.drivexchange.repository.ReviewRepository;
import com.drivexchange.repository.TransactionRepository;
import com.drivexchange.repository.UserRepository;
import com.drivexchange.service.ListingAlertService;
import com.drivexchange.service.NotificationService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final CarListingRepository carListingRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final ReviewRepository reviewRepository;
    private final NotificationService notificationService;
    private final ListingAlertService listingAlertService;

    public AdminController(
            CarListingRepository carListingRepository,
            UserRepository userRepository,
            TransactionRepository transactionRepository,
            ReviewRepository reviewRepository,
            NotificationService notificationService,
            ListingAlertService listingAlertService) {
        this.carListingRepository = carListingRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.reviewRepository = reviewRepository;
        this.notificationService = notificationService;
        this.listingAlertService = listingAlertService;
    }

    @GetMapping("/overview")
    public Map<String, Object> getOverview() {
        List<Transaction> allTx = transactionRepository.findAll();
        BigDecimal totalVolume = allTx.stream()
                .map(Transaction::getPaidAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return Map.of(
                "totalUsers", userRepository.count(),
                "totalListings", carListingRepository.count(),
                "pendingListings", carListingRepository.findByStatusOrderByCreatedAtDesc(ListingStatus.PENDING_APPROVAL).size(),
                "totalTransactions", allTx.size(),
                "totalRevenueCollected", totalVolume
        );
    }

    @GetMapping("/listings")
    public List<CarListing> getAllListings() {
        return carListingRepository.findAll();
    }

    @PatchMapping("/listings/{id}/approve")
    public CarListing approveListing(@PathVariable Long id) {
        CarListing car = carListingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Listing not found"));
        car.setStatus(ListingStatus.APPROVED);
        car.setRejectionReason(null);
        car.setUpdatedAt(Instant.now());
        CarListing saved = carListingRepository.save(car);

        notificationService.notifyUser(
                car.getSeller(),
                NotificationType.LISTING_STATUS,
                "Listing Approved",
                "Your listing " + car.getDisplayTitle() + " is now live on DriveXchange.",
                car.getId()
        );
        listingAlertService.checkAndNotifyMatchingBuyers(saved);
        return saved;
    }

    @PatchMapping("/listings/{id}/reject")
    public CarListing rejectListing(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        CarListing car = carListingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Listing not found"));
        String reason = (body != null && body.get("reason") != null)
                ? body.get("reason")
                : "Did not meet marketplace policy guidelines.";
        car.setStatus(ListingStatus.REJECTED);
        car.setRejectionReason(reason);
        car.setUpdatedAt(Instant.now());
        CarListing saved = carListingRepository.save(car);

        notificationService.notifyUser(
                car.getSeller(),
                NotificationType.LISTING_STATUS,
                "Listing Rejected",
                "Your listing " + car.getDisplayTitle() + " was rejected: " + reason,
                car.getId()
        );
        return saved;
    }

    @GetMapping("/users")
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @PatchMapping("/users/{id}/toggle-active")
    public User toggleUserActive(@PathVariable Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.setActive(!user.isActive());
        return userRepository.save(user);
    }

    @GetMapping("/transactions")
    public List<Transaction> getAllTransactions() {
        return transactionRepository.findAllByOrderByCreatedAtDesc();
    }

    @GetMapping("/reviews")
    public List<Review> getAllReviews() {
        return reviewRepository.findAllByOrderByCreatedAtDesc();
    }

    @PatchMapping("/reviews/{id}/moderate")
    public Review moderateReview(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Review not found"));
        ReviewStatus status = ReviewStatus.valueOf(body.getOrDefault("status", "APPROVED").toUpperCase());
        review.setStatus(status);
        return reviewRepository.save(review);
    }
}
