package com.drivexchange.model;

import com.drivexchange.model.enums.PaymentGateway;
import com.drivexchange.model.enums.Role;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @JsonIgnore
    @Column(nullable = false)
    private String passwordHash;

    private String phone;
    private String location;

    @Enumerated(EnumType.STRING)
    private PaymentGateway preferredPaymentGateway = PaymentGateway.RAZORPAY;

    @Column(length = 500)
    private String vehiclePreferences;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.BUYER;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public PaymentGateway getPreferredPaymentGateway() { return preferredPaymentGateway; }
    public void setPreferredPaymentGateway(PaymentGateway preferredPaymentGateway) { this.preferredPaymentGateway = preferredPaymentGateway; }

    public String getVehiclePreferences() { return vehiclePreferences; }
    public void setVehiclePreferences(String vehiclePreferences) { this.vehiclePreferences = vehiclePreferences; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
