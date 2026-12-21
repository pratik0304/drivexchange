package com.drivexchange.repository;

import com.drivexchange.model.CarListing;
import com.drivexchange.model.enums.ListingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;

public interface CarListingRepository extends JpaRepository<CarListing, Long> {
    List<CarListing> findBySellerIdOrderByCreatedAtDesc(Long sellerId);
    List<CarListing> findByStatusOrderByCreatedAtDesc(ListingStatus status);

    @Query("""
        SELECT c FROM CarListing c
        WHERE c.status = :status
          AND (:make IS NULL OR LOWER(c.make) LIKE LOWER(CONCAT('%', :make, '%')))
          AND (:model IS NULL OR LOWER(c.model) LIKE LOWER(CONCAT('%', :model, '%')))
          AND (:minPrice IS NULL OR c.price >= :minPrice)
          AND (:maxPrice IS NULL OR c.price <= :maxPrice)
          AND (:minYear IS NULL OR c.manufactureYear >= :minYear)
          AND (:maxMileage IS NULL OR c.mileage <= :maxMileage)
          AND (:query IS NULL OR LOWER(c.make) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(c.model) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(c.description) LIKE LOWER(CONCAT('%', :query, '%')))
        ORDER BY c.createdAt DESC
    """)
    List<CarListing> searchApproved(
            @Param("status") ListingStatus status,
            @Param("make") String make,
            @Param("model") String model,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("minYear") Integer minYear,
            @Param("maxMileage") Integer maxMileage,
            @Param("query") String query
    );
}
