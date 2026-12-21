package com.drivexchange.controller;

import com.drivexchange.dto.ProfileUpdateRequest;
import com.drivexchange.model.SavedSearchAlert;
import com.drivexchange.model.User;
import com.drivexchange.repository.SavedSearchAlertRepository;
import com.drivexchange.repository.UserRepository;
import com.drivexchange.service.CurrentUserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final CurrentUserService currentUserService;
    private final UserRepository userRepository;
    private final SavedSearchAlertRepository alertRepository;

    public UserController(
            CurrentUserService currentUserService,
            UserRepository userRepository,
            SavedSearchAlertRepository alertRepository) {
        this.currentUserService = currentUserService;
        this.userRepository = userRepository;
        this.alertRepository = alertRepository;
    }

    @GetMapping("/me")
    public User getProfile() {
        return currentUserService.requireCurrentUser();
    }

    @PutMapping("/me")
    public User updateProfile(@RequestBody ProfileUpdateRequest req) {
        User user = currentUserService.requireCurrentUser();
        if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
        if (req.phone() != null) user.setPhone(req.phone().trim());
        if (req.location() != null) user.setLocation(req.location().trim());
        if (req.preferredPaymentGateway() != null) user.setPreferredPaymentGateway(req.preferredPaymentGateway());
        if (req.vehiclePreferences() != null) user.setVehiclePreferences(req.vehiclePreferences().trim());
        return userRepository.save(user);
    }

    @GetMapping("/alerts")
    public List<SavedSearchAlert> getMyAlerts() {
        User user = currentUserService.requireCurrentUser();
        return alertRepository.findByBuyerIdOrderByCreatedAtDesc(user.getId());
    }

    @PostMapping("/alerts")
    public SavedSearchAlert createAlert(@RequestBody Map<String, Object> body) {
        User user = currentUserService.requireCurrentUser();
        SavedSearchAlert alert = new SavedSearchAlert();
        alert.setBuyer(user);
        alert.setMake(body.get("make") != null ? body.get("make").toString() : null);
        alert.setModel(body.get("model") != null ? body.get("model").toString() : null);
        if (body.get("maxPrice") != null && !body.get("maxPrice").toString().isBlank()) {
            alert.setMaxPrice(new BigDecimal(body.get("maxPrice").toString()));
        }
        if (body.get("minYear") != null && !body.get("minYear").toString().isBlank()) {
            alert.setMinYear(Integer.parseInt(body.get("minYear").toString()));
        }
        return alertRepository.save(alert);
    }

    @DeleteMapping("/alerts/{id}")
    public ResponseEntity<Void> deleteAlert(@PathVariable Long id) {
        User user = currentUserService.requireCurrentUser();
        SavedSearchAlert alert = alertRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Alert not found"));
        if (!alert.getBuyer().getId().equals(user.getId())) {
            throw new IllegalStateException("Cannot delete another user's alert");
        }
        alertRepository.delete(alert);
        return ResponseEntity.noContent().build();
    }
}
