package com.drivexchange.controller;

import com.drivexchange.model.Notification;
import com.drivexchange.model.User;
import com.drivexchange.repository.NotificationRepository;
import com.drivexchange.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationController(
            NotificationRepository notificationRepository,
            UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public Map<String, Object> getNotifications(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        long unread = notificationRepository.countByUserIdAndReadFlagFalse(user.getId());
        return Map.of("notifications", list, "unreadCount", unread);
    }

    @PatchMapping("/{id}/read")
    public Notification markRead(@PathVariable Long id, Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        if (!n.getUser().getId().equals(user.getId())) {
            throw new IllegalStateException("Not authorized");
        }
        n.setReadFlag(true);
        return notificationRepository.save(n);
    }

    @PatchMapping("/read-all")
    public Map<String, Object> markAllRead(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        list.forEach(n -> n.setReadFlag(true));
        notificationRepository.saveAll(list);
        return Map.of("updated", list.size());
    }
}
