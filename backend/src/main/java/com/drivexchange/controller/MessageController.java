package com.drivexchange.controller;

import com.drivexchange.model.CarListing;
import com.drivexchange.model.SellerMessage;
import com.drivexchange.model.User;
import com.drivexchange.model.enums.NotificationType;
import com.drivexchange.repository.CarListingRepository;
import com.drivexchange.repository.SellerMessageRepository;
import com.drivexchange.repository.UserRepository;
import com.drivexchange.service.NotificationService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final SellerMessageRepository messageRepository;
    private final CarListingRepository carListingRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public MessageController(
            SellerMessageRepository messageRepository,
            CarListingRepository carListingRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.messageRepository = messageRepository;
        this.carListingRepository = carListingRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<SellerMessage> getMyMessages(Authentication auth) {
        User current = userRepository.findByEmail(auth.getName()).orElseThrow();
        return messageRepository.findUserMessages(current.getId());
    }

    @GetMapping("/car/{carId}")
    public List<SellerMessage> getCarMessages(@PathVariable Long carId, Authentication auth) {
        User current = userRepository.findByEmail(auth.getName()).orElseThrow();
        return messageRepository.findByCarListingIdOrderByCreatedAtAsc(carId).stream()
                .filter(m -> m.getSender().getId().equals(current.getId())
                        || m.getRecipient().getId().equals(current.getId()))
                .toList();
    }

    @PostMapping
    public SellerMessage sendMessage(@RequestBody Map<String, Object> body, Authentication auth) {
        User sender = userRepository.findByEmail(auth.getName()).orElseThrow();
        Long carId = Long.valueOf(body.get("carId").toString());
        String content = body.get("content") != null ? body.get("content").toString().trim() : "";
        if (content.isBlank()) {
            throw new IllegalArgumentException("Message content cannot be blank");
        }

        CarListing car = carListingRepository.findById(carId)
                .orElseThrow(() -> new IllegalArgumentException("Car listing not found"));

        User recipient;
        if (body.get("recipientId") != null) {
            Long recipientId = Long.valueOf(body.get("recipientId").toString());
            recipient = userRepository.findById(recipientId)
                    .orElseThrow(() -> new IllegalArgumentException("Recipient not found"));
        } else {
            recipient = car.getSeller();
        }

        if (recipient.getId().equals(sender.getId())) {
            throw new IllegalArgumentException("Cannot send message to yourself");
        }

        SellerMessage msg = new SellerMessage();
        msg.setCarListing(car);
        msg.setSender(sender);
        msg.setRecipient(recipient);
        msg.setContent(content);
        SellerMessage saved = messageRepository.save(msg);

        notificationService.notifyUser(
                recipient,
                NotificationType.MESSAGE_RECEIVED,
                "New Message on " + car.getDisplayTitle(),
                sender.getFullName() + ": " + (content.length() > 80 ? content.substring(0, 80) + "..." : content),
                car.getId()
        );
        return saved;
    }
}
