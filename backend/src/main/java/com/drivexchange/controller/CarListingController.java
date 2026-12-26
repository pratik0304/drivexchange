package com.drivexchange.controller;

import com.drivexchange.dto.CarListingRequest;
import com.drivexchange.model.CarListing;
import com.drivexchange.model.User;
import com.drivexchange.model.enums.ListingStatus;
import com.drivexchange.model.enums.Role;
import com.drivexchange.repository.CarListingRepository;
import com.drivexchange.repository.SellerMessageRepository;
import com.drivexchange.repository.TransactionRepository;
import com.drivexchange.repository.UserRepository;
import com.drivexchange.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/cars")
public class CarListingController {

    private final CarListingRepository carListingRepository;
    private final TransactionRepository transactionRepository;
    private final SellerMessageRepository sellerMessageRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final Path uploadRoot;

    public CarListingController(
            CarListingRepository carListingRepository,
            TransactionRepository transactionRepository,
            SellerMessageRepository sellerMessageRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            @Value("${drivexchange.upload-dir}") String uploadDir) {
        this.carListingRepository = carListingRepository;
        this.transactionRepository = transactionRepository;
        this.sellerMessageRepository = sellerMessageRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @GetMapping
    public List<CarListing> searchCars(
            @RequestParam(required = false) String make,
            @RequestParam(required = false) String model,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer minYear,
            @RequestParam(required = false) Integer maxMileage,
            @RequestParam(required = false) String query) {
        return carListingRepository.searchApproved(
                ListingStatus.APPROVED,
                blankToNull(make),
                blankToNull(model),
                minPrice,
                maxPrice,
                minYear,
                maxMileage,
                blankToNull(query)
        );
    }

    @GetMapping("/{id}")
    public CarListing getCar(@PathVariable Long id, Authentication auth) {
        CarListing car = carListingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Car listing not found"));
        if (car.getStatus() == ListingStatus.PENDING_APPROVAL || car.getStatus() == ListingStatus.REJECTED) {
            if (auth == null || !auth.isAuthenticated()) {
                throw new AccessDeniedException("Listing is not publicly available");
            }
            User viewer = requireUser(auth);
            if (!car.getSeller().getId().equals(viewer.getId()) && viewer.getRole() != Role.ADMIN) {
                throw new AccessDeniedException("Listing is not publicly available");
            }
        }
        return car;
    }

    @GetMapping("/mine")
    public List<CarListing> getMyListings(Authentication auth) {
        User user = requireUser(auth);
        return carListingRepository.findBySellerIdOrderByCreatedAtDesc(user.getId());
    }

    @PostMapping
    public CarListing createListing(@Valid @RequestBody CarListingRequest req, Authentication auth) {
        User seller = requireUser(auth);
        if (seller.getRole() == Role.BUYER) {
            throw new AccessDeniedException("Only sellers or admins can create vehicle listings");
        }
        CarListing car = new CarListing();
        car.setSeller(seller);
        applyFields(car, req);

        // Admins' listings are approved immediately; seller listings go to Admin review
        if (seller.getRole() == Role.ADMIN) {
            car.setStatus(ListingStatus.APPROVED);
        } else {
            car.setStatus(ListingStatus.PENDING_APPROVAL);
        }

        CarListing saved = carListingRepository.save(car);
        if (saved.getStatus() == ListingStatus.APPROVED) {
            notificationService.checkAndNotifyMatchingBuyers(saved);
        }
        return saved;
    }

    @PutMapping("/{id}")
    public CarListing updateListing(@PathVariable Long id, @Valid @RequestBody CarListingRequest req, Authentication auth) {
        User user = requireUser(auth);
        CarListing car = carListingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Car listing not found"));
        if (!car.getSeller().getId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new IllegalStateException("Not authorized to edit this listing");
        }
        if (car.getStatus() == ListingStatus.SOLD) {
            throw new IllegalStateException("Cannot edit a sold vehicle listing");
        }
        applyFields(car, req);
        if (car.getStatus() == ListingStatus.REJECTED && user.getRole() != Role.ADMIN) {
            car.setStatus(ListingStatus.PENDING_APPROVAL);
            car.setRejectionReason(null);
        }
        car.setUpdatedAt(Instant.now());
        return carListingRepository.save(car);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> deleteListing(@PathVariable Long id, Authentication auth) {
        User user = requireUser(auth);
        CarListing car = carListingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Car listing not found"));
        if (!car.getSeller().getId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new IllegalStateException("Not authorized to delete this listing");
        }
        if (car.getStatus() == ListingStatus.SOLD || transactionRepository.existsByCarListingId(id)) {
            throw new IllegalStateException("Cannot delete a vehicle with existing transactions");
        }
        sellerMessageRepository.deleteByCarListingId(id);
        carListingRepository.delete(car);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/upload-photo")
    public Map<String, String> uploadPhoto(@RequestParam("file") MultipartFile file, Authentication auth) throws IOException {
        requireUser(auth);
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }
        Files.createDirectories(uploadRoot);
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "car.jpg";
        String ext = original.contains(".") ? original.substring(original.lastIndexOf(".")) : ".jpg";
        String filename = UUID.randomUUID() + ext;
        Path dest = uploadRoot.resolve(filename);
        file.transferTo(dest);
        return Map.of("url", "/uploads/" + filename);
    }

    private void applyFields(CarListing car, CarListingRequest req) {
        car.setMake(req.make().trim());
        car.setModel(req.model().trim());
        car.setManufactureYear(req.manufactureYear());
        car.setPrice(req.price());
        car.setMileage(req.mileage());
        car.setFuelType(req.fuelType());
        car.setTransmission(req.transmission());
        car.setColor(req.color());
        car.setLocation(req.location());
        car.setDescription(req.description());
        car.setFeatures(req.features());
        car.setPhotoUrls(req.photoUrls());
    }

    private User requireUser(Authentication auth) {
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found"));
    }

    private String blankToNull(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}
