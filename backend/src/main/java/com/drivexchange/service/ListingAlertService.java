package com.drivexchange.service;

import com.drivexchange.model.CarListing;
import com.drivexchange.model.SavedSearchAlert;
import com.drivexchange.model.enums.NotificationType;
import com.drivexchange.repository.SavedSearchAlertRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ListingAlertService {

    private final SavedSearchAlertRepository alertRepository;
    private final NotificationService notificationService;

    public ListingAlertService(SavedSearchAlertRepository alertRepository, NotificationService notificationService) {
        this.alertRepository = alertRepository;
        this.notificationService = notificationService;
    }

    public void checkAndNotifyMatchingBuyers(CarListing listing) {
        List<SavedSearchAlert> activeAlerts = alertRepository.findByActiveTrue();
        for (SavedSearchAlert alert : activeAlerts) {
            if (alert.getBuyer().getId().equals(listing.getSeller().getId())) {
                continue;
            }
            if (matches(alert, listing)) {
                notificationService.notifyUser(
                        alert.getBuyer(),
                        NotificationType.NEW_LISTING_ALERT,
                        "New Matching Car: " + listing.getDisplayTitle(),
                        String.format("A %s listed at ₹%s matches your saved search alert.",
                                listing.getDisplayTitle(), listing.getPrice().toPlainString()),
                        listing.getId()
                );
            }
        }
    }

    private boolean matches(SavedSearchAlert alert, CarListing car) {
        if (alert.getMake() != null && !alert.getMake().isBlank()
                && !car.getMake().toLowerCase().contains(alert.getMake().trim().toLowerCase())) {
            return false;
        }
        if (alert.getModel() != null && !alert.getModel().isBlank()
                && !car.getModel().toLowerCase().contains(alert.getModel().trim().toLowerCase())) {
            return false;
        }
        if (alert.getMaxPrice() != null && car.getPrice().compareTo(alert.getMaxPrice()) > 0) {
            return false;
        }
        if (alert.getMinYear() != null && car.getManufactureYear() < alert.getMinYear()) {
            return false;
        }
        return true;
    }
}
