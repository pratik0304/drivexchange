package com.drivexchange.repository;

import com.drivexchange.model.SavedSearchAlert;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SavedSearchAlertRepository extends JpaRepository<SavedSearchAlert, Long> {
    List<SavedSearchAlert> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);
    List<SavedSearchAlert> findByActiveTrue();
}
