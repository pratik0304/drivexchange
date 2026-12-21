package com.drivexchange.config;

import com.drivexchange.model.*;
import com.drivexchange.model.enums.*;
import com.drivexchange.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedDatabase(
            UserRepository userRepo,
            CarListingRepository carRepo,
            SavedSearchAlertRepository alertRepo,
            PasswordEncoder passwordEncoder) {
        return args -> {
            if (userRepo.count() > 0) {
                return;
            }

            User admin = new User();
            admin.setFullName("Alex Mercer (Admin)");
            admin.setEmail("admin@drivexchange.com");
            admin.setPasswordHash(passwordEncoder.encode("admin123"));
            admin.setPhone("+91-98765-01000");
            admin.setLocation("Bengaluru, KA");
            admin.setRole(Role.ADMIN);
            admin = userRepo.save(admin);

            User seller1 = new User();
            seller1.setFullName("Jordan Vance");
            seller1.setEmail("seller@drivexchange.com");
            seller1.setPasswordHash(passwordEncoder.encode("seller123"));
            seller1.setPhone("+91-98765-01420");
            seller1.setLocation("Mumbai, MH");
            seller1.setPreferredPaymentGateway(PaymentGateway.RAZORPAY);
            seller1.setRole(Role.SELLER);
            seller1 = userRepo.save(seller1);

            User buyer1 = new User();
            buyer1.setFullName("Maya Lin");
            buyer1.setEmail("buyer@drivexchange.com");
            buyer1.setPasswordHash(passwordEncoder.encode("buyer123"));
            buyer1.setPhone("+91-98765-01990");
            buyer1.setLocation("Pune, MH");
            buyer1.setPreferredPaymentGateway(PaymentGateway.RAZORPAY);
            buyer1.setVehiclePreferences("Electric or Hybrid SUVs under ₹45,00,000");
            buyer1.setRole(Role.BUYER);
            buyer1 = userRepo.save(buyer1);

            CarListing c1 = buildCar(seller1, "Tesla", "Model 3 Long Range", 2023, "3890000", 14200,
                    "Electric", "Automatic", "Midnight Silver", "Mumbai, MH",
                    "Dual-motor AWD Model 3 with Autopilot, glass panoramic roof, and full service history.",
                    List.of("Autopilot", "Panoramic Roof", "Heated Seats", "Wireless Charging", "360 Cameras"),
                    List.of("https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c2 = buildCar(seller1, "Porsche", "911 Carrera", 2021, "9850000", 18400,
                    "Petrol", "PDK Automatic", "Guards Red", "Delhi, NCR",
                    "Clean title, garage-kept 911 Carrera with Sport Chrono package and Porsche Active Suspension.",
                    List.of("Sport Chrono", "Leather Interior", "BOSE Audio", "Apple CarPlay", "LED Matrix Headlights"),
                    List.of("https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c3 = buildCar(seller1, "BMW", "M340i xDrive", 2022, "4720000", 21500,
                    "Petrol", "8-Speed Automatic", "Alpine White", "Bengaluru, KA",
                    "M Sport package, inline-6 turbo, heads-up display, and adaptive M suspension.",
                    List.of("M Sport Package", "Heads-Up Display", "Sunroof", "Harman Kardon", "Adaptive Cruise"),
                    List.of("https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c4 = buildCar(seller1, "Toyota", "RAV4 Hybrid XSE", 2023, "3450000", 11200,
                    "Hybrid", "eCVT", "Magnetic Gray", "Pune, MH",
                    "Fuel-efficient AWD hybrid SUV, single owner, spotless interior and Toyota Safety Sense 2.5.",
                    List.of("All-Wheel Drive", "Lane Assist", "Blind Spot Monitor", "Power Liftgate", "JBL Audio"),
                    List.of("https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c5 = buildCar(seller1, "Audi", "e-tron GT", 2022, "7680000", 9800,
                    "Electric", "Automatic", "Daytona Gray", "Hyderabad, TS",
                    "Flagship electric grand tourer with carbon roof, air suspension, and DC fast-charging.",
                    List.of("Carbon Roof", "Air Suspension", "Bang & Olufsen", "Matrix LED", "Fast Charging"),
                    List.of("https://images.unsplash.com/photo-1614200187524-dc4b892acf16?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c6 = buildCar(seller1, "Ford", "Mustang GT", 2022, "3980000", 16000,
                    "Petrol", "6-Speed Manual", "Shadow Black", "Chennai, TN",
                    "5.0L V8 Coyote engine, active valve performance exhaust, and Brembo brakes.",
                    List.of("5.0L V8", "Brembo Brakes", "Active Exhaust", "Track Apps", "Recaro Seats"),
                    List.of("https://images.unsplash.com/photo-1584345604476-8ec5e12e42dd?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.PENDING_APPROVAL);

            carRepo.saveAll(List.of(c1, c2, c3, c4, c5, c6));

            SavedSearchAlert alert = new SavedSearchAlert();
            alert.setBuyer(buyer1);
            alert.setMake("Tesla");
            alert.setMaxPrice(new BigDecimal("4500000"));
            alert.setMinYear(2021);
            alertRepo.save(alert);
        };
    }

    private CarListing buildCar(
            User seller, String make, String model, int year, String price, int mileage,
            String fuel, String transmission, String color, String location, String desc,
            List<String> features, List<String> photos, ListingStatus status) {
        CarListing c = new CarListing();
        c.setSeller(seller);
        c.setMake(make);
        c.setModel(model);
        c.setManufactureYear(year);
        c.setPrice(new BigDecimal(price));
        c.setMileage(mileage);
        c.setFuelType(fuel);
        c.setTransmission(transmission);
        c.setColor(color);
        c.setLocation(location);
        c.setDescription(desc);
        c.setFeatures(features);
        c.setPhotoUrls(photos);
        c.setStatus(status);
        return c;
    }
}
