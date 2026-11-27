package com.exceptionpro.service;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:exceptionproexceptionpro@gmail.com}")
    private String fromEmail;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String defaultFrontendUrl;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    private String resolveBaseUrl(String frontendBaseUrl) {
        String base = (frontendBaseUrl != null && !frontendBaseUrl.isBlank())
                ? frontendBaseUrl.trim()
                : (defaultFrontendUrl != null && !defaultFrontendUrl.isBlank() ? defaultFrontendUrl.trim() : "http://localhost:5173");
        while (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }
        return base;
    }

    @Async
    public void sendHtmlEmail(String to, String subject, String htmlContent) {
        if (to == null || to.isBlank()) {
            return;
        }
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, StandardCharsets.UTF_8.name());
            String sender = (fromEmail != null && !fromEmail.isBlank()) ? fromEmail : "exceptionproexceptionpro@gmail.com";
            helper.setFrom(Objects.requireNonNull(sender), "ExceptionPro Platform");
            helper.setTo(Objects.requireNonNull(to.trim()));
            helper.setSubject(Objects.requireNonNull(subject));
            helper.setText(Objects.requireNonNull(htmlContent), true);
            mailSender.send(mimeMessage);
        } catch (Exception e) {
            System.err.println("Failed to send HTML email to " + to + ": " + e.getMessage());
            e.printStackTrace();
        }
    }

    @Async
    public void sendEmail(String to, String subject, String body) {
        sendHtmlEmail(to, subject, body);
    }

    @Async
    public void sendWelcomeEmail(String to) {
        sendWelcomeEmail(to, null, "Buyer", null);
    }

    @Async
    public void sendWelcomeEmail(String to, String displayName, String accountType, String frontendBaseUrl) {
        String baseUrl = resolveBaseUrl(frontendBaseUrl);
        String loginUrl = baseUrl + "/login";
        String safeName = (displayName != null && !displayName.isBlank()) ? escapeHtml(displayName.trim()) : escapeHtml(to);
        String safeAccountType = (accountType != null && !accountType.isBlank()) ? escapeHtml(accountType.trim()) : "Buyer";
        String badgeBg = "Supplier".equalsIgnoreCase(safeAccountType) ? "#0d9488" : "#2563eb";

        String subject = "Welcome to ExceptionPro - Your " + safeAccountType + " Account is Ready!";

        String html = "<!DOCTYPE html>"
                + "<html><head><meta charset=\"UTF-8\"></head>"
                + "<body style=\"margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f1f5f9;padding:32px 16px;\">"
                + "<tr><td align=\"center\">"
                + "<table role=\"presentation\" width=\"600\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 10px 25px rgba(15,23,42,0.08);border:1px solid #e2e8f0;\">"
                // Header
                + "<tr><td style=\"background:linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%);padding:28px 32px;text-align:center;\">"
                + "<h1 style=\"margin:0;color:#ffffff;font-size:24px;font-weight:800;letter-spacing:0.5px;\">ExceptionPro</h1>"
                + "<p style=\"margin:6px 0 0 0;color:#bfdbfe;font-size:13px;font-weight:500;\">Find Buyers. Meet Suppliers. Connect, Collaborate &amp; Grow Business.</p>"
                + "</td></tr>"
                // Body
                + "<tr><td style=\"padding:32px;\">"
                + "<h2 style=\"margin:0 0 12px 0;color:#0f172a;font-size:20px;font-weight:700;\">Welcome aboard, " + safeName + "!</h2>"
                + "<p style=\"margin:0 0 20px 0;color:#475569;font-size:15px;line-height:1.6;\">"
                + "Thank you for registering with <strong>ExceptionPro</strong>. Your account has been successfully created and configured."
                + "</p>"
                // Account Summary Card
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:18px 20px;margin-bottom:24px;\">"
                + "<tr>"
                + "<td style=\"padding:6px 0;color:#64748b;font-size:13px;font-weight:600;text-transform:uppercase;\">Registered Email</td>"
                + "<td style=\"padding:6px 0;color:#0f172a;font-size:14px;font-weight:700;text-align:right;\">" + escapeHtml(to) + "</td>"
                + "</tr>"
                + "<tr>"
                + "<td style=\"padding:6px 0;color:#64748b;font-size:13px;font-weight:600;text-transform:uppercase;\">Account Type</td>"
                + "<td style=\"padding:6px 0;text-align:right;\">"
                + "<span style=\"display:inline-block;background-color:" + badgeBg + ";color:#ffffff;font-size:12px;font-weight:700;padding:4px 12px;border-radius:999px;letter-spacing:0.4px;\">"
                + safeAccountType
                + "</span>"
                + "</td>"
                + "</tr>"
                + "</table>"
                // CTA Button
                + "<div style=\"text-align:center;margin:28px 0;\">"
                + "<a href=\"" + loginUrl + "\" style=\"display:inline-block;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 32px;border-radius:8px;box-shadow:0 4px 12px rgba(37,99,235,0.25);\">"
                + "Sign In to ExceptionPro"
                + "</a>"
                + "</div>"
                + "<p style=\"margin:24px 0 0 0;color:#64748b;font-size:13px;line-height:1.6;\">"
                + "If the button above does not work, copy and paste this URL into your browser:<br>"
                + "<a href=\"" + loginUrl + "\" style=\"color:#2563eb;word-break:break-all;\">" + loginUrl + "</a>"
                + "</p>"
                + "</td></tr>"
                // Footer
                + "<tr><td style=\"background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;text-align:center;color:#94a3b8;font-size:12px;\">"
                + "&copy; " + LocalDateTime.now().getYear() + " ExceptionPro B2B Collaboration &amp; Reconciliation Platform. All rights reserved."
                + "</td></tr>"
                + "</table>"
                + "</td></tr></table>"
                + "</body></html>";

        sendHtmlEmail(to, subject, html);
    }

    @Async
    public void sendPasswordResetLinkEmail(String to, String resetLink, int expiryMinutes) {
        String subject = "ExceptionPro - Password Reset Request";

        String html = "<!DOCTYPE html>"
                + "<html><head><meta charset=\"UTF-8\"></head>"
                + "<body style=\"margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f1f5f9;padding:32px 16px;\">"
                + "<tr><td align=\"center\">"
                + "<table role=\"presentation\" width=\"600\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 10px 25px rgba(15,23,42,0.08);border:1px solid #e2e8f0;\">"
                // Header
                + "<tr><td style=\"background:linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%);padding:28px 32px;text-align:center;\">"
                + "<h1 style=\"margin:0;color:#ffffff;font-size:24px;font-weight:800;letter-spacing:0.5px;\">ExceptionPro</h1>"
                + "<p style=\"margin:6px 0 0 0;color:#bfdbfe;font-size:13px;font-weight:500;\">Account Security &amp; Password Recovery</p>"
                + "</td></tr>"
                // Body
                + "<tr><td style=\"padding:32px;\">"
                + "<h2 style=\"margin:0 0 12px 0;color:#0f172a;font-size:20px;font-weight:700;\">Reset Your Password</h2>"
                + "<p style=\"margin:0 0 16px 0;color:#475569;font-size:15px;line-height:1.6;\">"
                + "We received a request to reset the password for your ExceptionPro account associated with <strong>" + escapeHtml(to) + "</strong>."
                + "</p>"
                + "<p style=\"margin:0 0 24px 0;color:#475569;font-size:15px;line-height:1.6;\">"
                + "Click the button below to securely choose a new password. This password reset link is valid for <strong>" + expiryMinutes + " minutes</strong>."
                + "</p>"
                // CTA Button
                + "<div style=\"text-align:center;margin:28px 0;\">"
                + "<a href=\"" + resetLink + "\" style=\"display:inline-block;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 32px;border-radius:8px;box-shadow:0 4px 12px rgba(37,99,235,0.25);\">"
                + "Reset Password"
                + "</a>"
                + "</div>"
                // Info Notice
                + "<div style=\"background-color:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:14px 16px;margin:20px 0;color:#92400e;font-size:13px;line-height:1.5;\">"
                + "<strong>Didn't request this?</strong> If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged."
                + "</div>"
                + "<p style=\"margin:20px 0 0 0;color:#64748b;font-size:13px;line-height:1.6;\">"
                + "If the button above does not work, copy and paste this link into your browser:<br>"
                + "<a href=\"" + resetLink + "\" style=\"color:#2563eb;word-break:break-all;\">" + resetLink + "</a>"
                + "</p>"
                + "</td></tr>"
                // Footer
                + "<tr><td style=\"background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;text-align:center;color:#94a3b8;font-size:12px;\">"
                + "&copy; " + LocalDateTime.now().getYear() + " ExceptionPro B2B Collaboration &amp; Reconciliation Platform. All rights reserved."
                + "</td></tr>"
                + "</table>"
                + "</td></tr></table>"
                + "</body></html>";

        sendHtmlEmail(to, subject, html);
    }

    @Async
    public void sendPasswordChangedConfirmationEmail(String to) {
        sendPasswordChangedConfirmationEmail(to, null);
    }

    @Async
    public void sendPasswordChangedConfirmationEmail(String to, String frontendBaseUrl) {
        String baseUrl = resolveBaseUrl(frontendBaseUrl);
        String loginUrl = baseUrl + "/login";
        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm:ss a"));
        String subject = "ExceptionPro - Password Change Confirmation";

        String html = "<!DOCTYPE html>"
                + "<html><head><meta charset=\"UTF-8\"></head>"
                + "<body style=\"margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f1f5f9;padding:32px 16px;\">"
                + "<tr><td align=\"center\">"
                + "<table role=\"presentation\" width=\"600\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 10px 25px rgba(15,23,42,0.08);border:1px solid #e2e8f0;\">"
                // Header
                + "<tr><td style=\"background:linear-gradient(135deg,#065f46 0%,#10b981 100%);padding:28px 32px;text-align:center;\">"
                + "<h1 style=\"margin:0;color:#ffffff;font-size:24px;font-weight:800;letter-spacing:0.5px;\">ExceptionPro</h1>"
                + "<p style=\"margin:6px 0 0 0;color:#d1fae5;font-size:13px;font-weight:500;\">Security Notification &amp; Password Confirmation</p>"
                + "</td></tr>"
                // Body
                + "<tr><td style=\"padding:32px;\">"
                + "<h2 style=\"margin:0 0 12px 0;color:#0f172a;font-size:20px;font-weight:700;\">Your Password Has Been Changed</h2>"
                + "<p style=\"margin:0 0 20px 0;color:#475569;font-size:15px;line-height:1.6;\">"
                + "This is a confirmation that the password for your ExceptionPro account (<strong>" + escapeHtml(to) + "</strong>) was recently updated."
                + "</p>"
                // Details Box
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 20px;margin-bottom:20px;\">"
                + "<tr>"
                + "<td style=\"padding:6px 0;color:#64748b;font-size:13px;font-weight:600;text-transform:uppercase;\">Account</td>"
                + "<td style=\"padding:6px 0;color:#0f172a;font-size:14px;font-weight:700;text-align:right;\">" + escapeHtml(to) + "</td>"
                + "</tr>"
                + "<tr>"
                + "<td style=\"padding:6px 0;color:#64748b;font-size:13px;font-weight:600;text-transform:uppercase;\">Changed At</td>"
                + "<td style=\"padding:6px 0;color:#0f172a;font-size:14px;font-weight:700;text-align:right;\">" + escapeHtml(timestamp) + "</td>"
                + "</tr>"
                + "</table>"
                // Security Notice
                + "<div style=\"background-color:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:14px 16px;margin:20px 0;color:#991b1b;font-size:13px;line-height:1.5;\">"
                + "<strong>Security Notice:</strong> If you did not make this change, please contact support immediately and reset your account credentials."
                + "</div>"
                // CTA Button
                + "<div style=\"text-align:center;margin:26px 0 8px 0;\">"
                + "<a href=\"" + loginUrl + "\" style=\"display:inline-block;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:12px 28px;border-radius:8px;\">"
                + "Sign In to ExceptionPro"
                + "</a>"
                + "</div>"
                + "</td></tr>"
                // Footer
                + "<tr><td style=\"background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;text-align:center;color:#94a3b8;font-size:12px;\">"
                + "&copy; " + LocalDateTime.now().getYear() + " ExceptionPro B2B Collaboration &amp; Reconciliation Platform. All rights reserved."
                + "</td></tr>"
                + "</table>"
                + "</td></tr></table>"
                + "</body></html>";

        sendHtmlEmail(to, subject, html);
    }

    private String escapeHtml(String input) {
        if (input == null) {
            return "";
        }
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
