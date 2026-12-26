package com.drivexchange.service;

import com.drivexchange.model.CarListing;
import com.drivexchange.model.Notification;
import com.drivexchange.model.SavedSearchAlert;
import com.drivexchange.model.User;
import com.drivexchange.model.enums.NotificationType;
import com.drivexchange.repository.NotificationRepository;
import com.drivexchange.repository.SavedSearchAlertRepository;
import com.sendgrid.Method;
import com.sendgrid.Request;
import com.sendgrid.SendGrid;
import com.sendgrid.helpers.mail.Mail;
import com.sendgrid.helpers.mail.objects.Content;
import com.sendgrid.helpers.mail.objects.Email;
import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final SavedSearchAlertRepository alertRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final boolean twilioEnabled;
    private final String twilioAccountSid;
    private final String twilioAuthToken;
    private final String twilioFromNumber;
    private final boolean sendgridEnabled;
    private final String sendgridApiKey;
    private final String sendgridFromEmail;

    public NotificationService(
            NotificationRepository notificationRepository,
            SavedSearchAlertRepository alertRepository,
            SimpMessagingTemplate messagingTemplate,
            @Value("${drivexchange.notifications.twilio.enabled:false}") boolean twilioEnabled,
            @Value("${drivexchange.notifications.twilio.account-sid:}") String twilioAccountSid,
            @Value("${drivexchange.notifications.twilio.auth-token:}") String twilioAuthToken,
            @Value("${drivexchange.notifications.twilio.from-number:}") String twilioFromNumber,
            @Value("${drivexchange.notifications.sendgrid.enabled:false}") boolean sendgridEnabled,
            @Value("${drivexchange.notifications.sendgrid.api-key:}") String sendgridApiKey,
            @Value("${drivexchange.notifications.sendgrid.from-email:no-reply@drivexchange.com}") String sendgridFromEmail) {
        this.notificationRepository = notificationRepository;
        this.alertRepository = alertRepository;
        this.messagingTemplate = messagingTemplate;
        this.twilioEnabled = twilioEnabled;
        this.twilioAccountSid = twilioAccountSid;
        this.twilioAuthToken = twilioAuthToken;
        this.twilioFromNumber = twilioFromNumber;
        this.sendgridEnabled = sendgridEnabled;
        this.sendgridApiKey = sendgridApiKey;
        this.sendgridFromEmail = sendgridFromEmail;
    }

    public Notification notifyUser(User user, NotificationType type, String title, String message, Long referenceId) {
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setReferenceId(referenceId);
        Notification saved = notificationRepository.save(notification);

        // Real-time WebSocket push
        messagingTemplate.convertAndSend("/topic/notifications/" + user.getId(), saved);

        if (sendgridEnabled && !sendgridApiKey.isBlank()) {
            sendEmailViaSendGrid(user.getEmail(), title, message);
        }
        if (twilioEnabled && !twilioAccountSid.isBlank() && !twilioAuthToken.isBlank()
                && user.getPhone() != null && !user.getPhone().isBlank()) {
            sendSmsViaTwilio(user.getPhone(), title + ": " + message);
        }

        return saved;
    }

    public void checkAndNotifyMatchingBuyers(CarListing listing) {
        List<SavedSearchAlert> activeAlerts = alertRepository.findByActiveTrue();
        for (SavedSearchAlert alert : activeAlerts) {
            if (alert.getBuyer().getId().equals(listing.getSeller().getId())) {
                continue;
            }
            if (matchesAlert(alert, listing)) {
                notifyUser(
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

    private boolean matchesAlert(SavedSearchAlert alert, CarListing car) {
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

    private void sendEmailViaSendGrid(String toEmail, String subject, String body) {
        try {
            Mail mail = new Mail(new Email(sendgridFromEmail), subject, new Email(toEmail), new Content("text/plain", body));
            SendGrid sg = new SendGrid(sendgridApiKey);
            Request request = new Request();
            request.setMethod(Method.POST);
            request.setEndpoint("mail/send");
            request.setBody(mail.build());
            sg.api(request);
        } catch (Exception ex) {
            log.warn("SendGrid email dispatch failed for {}: {}", toEmail, ex.getMessage());
        }
    }

    private void sendSmsViaTwilio(String toPhone, String text) {
        try {
            Twilio.init(twilioAccountSid, twilioAuthToken);
            Message.creator(new PhoneNumber(toPhone), new PhoneNumber(twilioFromNumber), text).create();
        } catch (Exception ex) {
            log.warn("Twilio SMS dispatch failed for {}: {}", toPhone, ex.getMessage());
        }
    }
}
