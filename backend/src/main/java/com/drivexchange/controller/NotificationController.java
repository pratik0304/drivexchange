package com.drivexchange.controller;

import com.drivexchange.model.Notification;
import com.drivexchange.model.User;
import com.drivexchange.repository.NotificationRepository;
import com.drivexchange.service.CurrentUserService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final CurrentUserService currentUserService;

    public NotificationController(
            NotificationRepository notificationRepository,
            CurrentUserService currentUserService) {
        this.notificationRepository = notificationRepository;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public Map<String, Object> getNotifications() {
        User user = currentUserService.requireCurrentUser();
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        long unread = notificationRepository.countByUserIdAndReadFlagFalse(user.getId());
        return Map.of("notifications", list, "unreadCount", unread);
    }

    @PatchMapping("/{id}/read")
    public Notification markRead(@PathVariable Long id) {
        User user = currentUserService.requireCurrentUser();
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        if (!n.getUser().getId().equals(user.getId())) {
            throw new IllegalStateException("Not authorized");
        }
        n.setReadFlag(true);
        return notificationRepository.save(n);
    }

    @PatchMapping("/read-all")
    public Map<String, Object> markAllRead() {
        User user = currentUserService.requireCurrentUser();
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        list.forEach(n -> n.setReadFlag(true));
        notificationRepository.saveAll(list);
        return Map.of("updated", list.size());
    }
}
