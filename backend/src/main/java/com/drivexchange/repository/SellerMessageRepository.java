package com.drivexchange.repository;

import com.drivexchange.model.SellerMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface SellerMessageRepository extends JpaRepository<SellerMessage, Long> {
    List<SellerMessage> findByCarListingIdOrderByCreatedAtAsc(Long carId);

    @Query("SELECT m FROM SellerMessage m WHERE m.sender.id = :userId OR m.recipient.id = :userId ORDER BY m.createdAt DESC")
    List<SellerMessage> findUserMessages(@Param("userId") Long userId);

    void deleteByCarListingId(Long carId);
}
