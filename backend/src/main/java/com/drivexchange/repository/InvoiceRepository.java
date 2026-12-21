package com.drivexchange.repository;

import com.drivexchange.model.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    Optional<Invoice> findByTransactionId(Long transactionId);

    @Query("SELECT i FROM Invoice i WHERE i.transaction.buyer.id = :userId OR i.transaction.seller.id = :userId ORDER BY i.issuedAt DESC")
    List<Invoice> findByParticipant(@Param("userId") Long userId);
}
