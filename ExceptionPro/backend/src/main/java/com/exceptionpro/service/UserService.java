package com.exceptionpro.service;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Properties;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.exceptionpro.dto.LoginRequest;
import com.exceptionpro.dto.LoginResponse;
import com.exceptionpro.dto.ProfileUpdateRequest;
import com.exceptionpro.dto.UserProfileResponse;
import com.exceptionpro.dto.UserRegistrationRequest;
import com.exceptionpro.entity.CorporateProfile;
import com.exceptionpro.entity.IndividualProfile;
import com.exceptionpro.entity.User;
import com.exceptionpro.repository.UserRepository;
import com.exceptionpro.security.JwtUtil;

import jakarta.mail.AuthenticationFailedException;
import jakarta.mail.MessagingException;
import jakarta.mail.Session;
import jakarta.mail.Transport;

@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String defaultFrontendUrl;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil, EmailService emailService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.emailService = emailService;
    }

    public void registerUser(UserRegistrationRequest request) {
        if (!request.getPassword().equals(request.getRetypePassword())) {
            throw new IllegalArgumentException("Passwords do not match");
        }

        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("An account with this email address already exists");
        }

        if (!List.of("Buyer", "Supplier").contains(request.getAccountType())) {
            throw new IllegalArgumentException("Account Type must be either Buyer or Supplier");
        }

        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setAccountType(request.getAccountType());
        user.setRole("ROLE_USER");

        CorporateProfile cp = new CorporateProfile();
        cp.setId(UUID.randomUUID());
        cp.setUser(user);
        cp.setOrganizationName(request.getOrganizationName() != null ? request.getOrganizationName().trim() : "");
        cp.setLegalName(request.getLegalName() != null ? request.getLegalName().trim() : "");
        cp.setStreetAddress(request.getStreetAddress() != null ? request.getStreetAddress().trim() : "");
        cp.setCity(request.getCity() != null ? request.getCity().trim() : "");
        cp.setPincode(request.getPincode() != null ? request.getPincode().trim() : "");
        cp.setState(request.getState() != null ? request.getState().trim() : "");
        cp.setCountry(request.getCountry() != null && !request.getCountry().isBlank() ? request.getCountry().trim() : "India");
        cp.setContactNumber(request.getContactNumber() != null ? request.getContactNumber().trim() : "");
        user.setCorporateProfile(cp);

        userRepository.save(user);
        emailService.sendWelcomeEmail(
                user.getEmail(),
                !cp.getOrganizationName().isEmpty() ? cp.getOrganizationName() : user.getEmail(),
                user.getAccountType(),
                null
        );
    }

    public LoginResponse loginUser(LoginRequest request) {
        User user = userRepository.findByEmailFetchProfiles(request.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email/username or password"));

        if (user.getPassword() == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Invalid email/username or password");
        }

        // Ensure admin@exceptionpro.com / ROLE_ADMIN always has accountType 'Admin'
        if ("ROLE_ADMIN".equalsIgnoreCase(user.getRole()) || "admin@exceptionpro.com".equalsIgnoreCase(user.getEmail())) {
            if (!"Admin".equalsIgnoreCase(user.getAccountType())) {
                user.setAccountType("Admin");
                userRepository.save(user);
            }
        } else if ("Individual".equalsIgnoreCase(user.getAccountType())) {
            user.setAccountType("Buyer");
            userRepository.save(user);
        }

        org.springframework.security.core.userdetails.User userDetails =
                new org.springframework.security.core.userdetails.User(
                        user.getEmail(),
                        user.getPassword(),
                        Collections.singletonList(new SimpleGrantedAuthority(user.getRole()))
                );

        String token = jwtUtil.generateToken(userDetails);
        boolean complete = user.getAccountType() != null;

        return new LoginResponse(token, user.getEmail(), user.getRole(), user.getAccountType(), complete);
    }

    private static final Pattern GMAIL_PATTERN = Pattern.compile("^[a-zA-Z0-9._%+-]+@(gmail|googlemail)\\.com$", Pattern.CASE_INSENSITIVE);

    public LoginResponse handleSocialLogin(String email, String password) {
        String normalizedEmail = email != null ? email.trim().toLowerCase() : "";
        if (normalizedEmail.isEmpty() || !GMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            throw new IllegalArgumentException("Gmail Authentication Failed: Please enter a valid Gmail ID (e.g., username@gmail.com).");
        }

        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Gmail Authentication Failed: Gmail password is required.");
        }

        // Authenticate Gmail ID and Gmail Password against Google's authentication server
        boolean isValidGmailCredentials = authenticateWithGmailServer(normalizedEmail, password);
        if (!isValidGmailCredentials) {
            throw new IllegalArgumentException("Gmail Authentication Failed: Invalid Gmail ID or Password.");
        }

        User user = userRepository.findByEmailFetchProfiles(normalizedEmail)
                .or(() -> userRepository.findByEmailIgnoreCase(normalizedEmail))
                .orElseGet(() -> {
                    User newUser = new User();
                    newUser.setId(UUID.randomUUID());
                    newUser.setEmail(normalizedEmail);
                    newUser.setPassword(passwordEncoder.encode(password));
                    newUser.setAccountType(null); // Force first-time profile completion
                    newUser.setRole("ROLE_USER");
                    return userRepository.save(newUser);
                });

        if ("Individual".equalsIgnoreCase(user.getAccountType())) {
            user.setAccountType(null);
            userRepository.save(user);
        }

        org.springframework.security.core.userdetails.User userDetails =
                new org.springframework.security.core.userdetails.User(
                        user.getEmail(),
                        "",
                        Collections.singletonList(new SimpleGrantedAuthority(user.getRole()))
                );

        String token = jwtUtil.generateToken(userDetails);
        boolean hasProfile = user.getIndividualProfile() != null || user.getCorporateProfile() != null;
        boolean complete = user.getAccountType() != null && !user.getAccountType().isBlank() && hasProfile;

        return new LoginResponse(token, user.getEmail(), user.getRole(), user.getAccountType(), complete);
    }

    /**
     * Verifies that the provided Gmail ID exists and the Gmail Password is valid
     * by authenticating with Google's official SMTP server (smtp.gmail.com:587).
     */
    private boolean authenticateWithGmailServer(String gmail, String password) {
        Properties props = new Properties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.starttls.required", "true");
        props.put("mail.smtp.host", "smtp.gmail.com");
        props.put("mail.smtp.port", "587");
        props.put("mail.smtp.connectiontimeout", "8000");
        props.put("mail.smtp.timeout", "8000");

        Session session = Session.getInstance(props);
        try (Transport transport = session.getTransport("smtp")) {
            transport.connect("smtp.gmail.com", 587, gmail, password);
            return true;
        } catch (AuthenticationFailedException authEx) {
            String msg = authEx.getMessage() != null ? authEx.getMessage() : "";
            // Google returns 534 (5.7.9 Application-specific password required / 5.7.14 Web login required)
            // ONLY when the Gmail address exists AND the account password is valid.
            // Google returns 535 (5.7.8 Username and Password not accepted) when the Gmail ID does not exist or the password is invalid.
            if (msg.contains("534") || msg.contains("5.7.9") || msg.contains("5.7.14")
                    || msg.toLowerCase().contains("application-specific password")
                    || msg.toLowerCase().contains("log in via your web browser")) {
                return true;
            }
            return false;
        } catch (MessagingException e) {
            return false;
        }
    }

    public void completeSocialProfile(String email, ProfileUpdateRequest request, String accountType) {
        User user = userRepository.findByEmailFetchProfiles(email)
                .orElseGet(() -> userRepository.findByEmail(email)
                        .orElseThrow(() -> new IllegalArgumentException("User not found")));

        if (!List.of("Buyer", "Supplier").contains(accountType)) {
            throw new IllegalArgumentException("Account Type must be either Buyer or Supplier");
        }

        boolean isFirstTimeCompletion = (user.getAccountType() == null || user.getAccountType().isBlank());
        user.setAccountType(accountType);

        // Save optional corporate profile details (Organization Name, Legal Name, Street Address, City, Pincode, State, Country)
        CorporateProfile cp = user.getCorporateProfile();
        if (cp == null) {
            cp = new CorporateProfile();
            cp.setId(UUID.randomUUID());
            cp.setUser(user);
        }
        cp.setOrganizationName(request != null && request.getOrganizationName() != null ? request.getOrganizationName().trim() : (cp.getOrganizationName() != null ? cp.getOrganizationName() : ""));
        cp.setLegalName(request != null && request.getLegalName() != null ? request.getLegalName().trim() : (cp.getLegalName() != null ? cp.getLegalName() : ""));
        cp.setStreetAddress(request != null && request.getStreetAddress() != null ? request.getStreetAddress().trim() : (cp.getStreetAddress() != null ? cp.getStreetAddress() : ""));
        cp.setCity(request != null && request.getCity() != null ? request.getCity().trim() : (cp.getCity() != null ? cp.getCity() : ""));
        cp.setPincode(request != null && request.getPincode() != null ? request.getPincode().trim() : (cp.getPincode() != null ? cp.getPincode() : ""));
        cp.setState(request != null && request.getState() != null ? request.getState().trim() : (cp.getState() != null ? cp.getState() : ""));
        cp.setCountry(request != null && request.getCountry() != null && !request.getCountry().isBlank() ? request.getCountry().trim() : (cp.getCountry() != null && !cp.getCountry().isBlank() ? cp.getCountry() : "India"));
        cp.setContactNumber(request != null && request.getContactNumber() != null ? request.getContactNumber().trim() : (cp.getContactNumber() != null ? cp.getContactNumber() : ""));
        user.setCorporateProfile(cp);

        String displayName = !cp.getOrganizationName().isBlank() ? cp.getOrganizationName() : user.getEmail();

        userRepository.save(user);

        if (isFirstTimeCompletion) {
            emailService.sendWelcomeEmail(user.getEmail(), displayName, accountType, null);
        }
    }

    public UserProfileResponse getUserProfile(String email) {
        User user = userRepository.findByEmailFetchProfiles(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if ("ROLE_ADMIN".equalsIgnoreCase(user.getRole()) || "admin@exceptionpro.com".equalsIgnoreCase(user.getEmail())) {
            if (!"Admin".equalsIgnoreCase(user.getAccountType())) {
                user.setAccountType("Admin");
                userRepository.save(user);
            }
        } else if ("Individual".equalsIgnoreCase(user.getAccountType())) {
            user.setAccountType("Buyer");
            userRepository.save(user);
        }

        return mapToProfileResponse(user);
    }

    public void updateUserProfile(String email, ProfileUpdateRequest request) {
        User user = userRepository.findByEmailFetchProfiles(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        boolean isAdmin = "ROLE_ADMIN".equalsIgnoreCase(user.getRole()) || "admin@exceptionpro.com".equalsIgnoreCase(user.getEmail());

        if (isAdmin && user.getIndividualProfile() != null && request.getFirstName() != null) {
            IndividualProfile ip = user.getIndividualProfile();
            if (request.getFirstName() != null) ip.setFirstName(request.getFirstName());
            if (request.getLastName() != null) ip.setLastName(request.getLastName());
            if (request.getDob() != null) ip.setDob(request.getDob());
            if (request.getGender() != null) ip.setGender(request.getGender());
            ip.setCoverPhoto(request.getCoverPhoto());
            ip.setProfilePicture(request.getProfilePicture());
            ip.setAbout(request.getAbout());
        } else {
            CorporateProfile cp = user.getCorporateProfile();
            if (cp == null) {
                cp = new CorporateProfile();
                cp.setId(UUID.randomUUID());
                cp.setUser(user);
                user.setCorporateProfile(cp);
            }
            cp.setOrganizationName(request.getOrganizationName() != null ? request.getOrganizationName().trim() : (cp.getOrganizationName() != null ? cp.getOrganizationName() : ""));
            cp.setLegalName(request.getLegalName() != null ? request.getLegalName().trim() : (cp.getLegalName() != null ? cp.getLegalName() : ""));
            cp.setStreetAddress(request.getStreetAddress() != null ? request.getStreetAddress().trim() : (cp.getStreetAddress() != null ? cp.getStreetAddress() : ""));
            cp.setCity(request.getCity() != null ? request.getCity().trim() : (cp.getCity() != null ? cp.getCity() : ""));
            cp.setPincode(request.getPincode() != null ? request.getPincode().trim() : (cp.getPincode() != null ? cp.getPincode() : ""));
            cp.setState(request.getState() != null ? request.getState().trim() : (cp.getState() != null ? cp.getState() : ""));
            cp.setCountry(request.getCountry() != null && !request.getCountry().isBlank() ? request.getCountry().trim() : (cp.getCountry() != null && !cp.getCountry().isBlank() ? cp.getCountry() : "India"));
            cp.setContactNumber(request.getContactNumber() != null ? request.getContactNumber().trim() : (cp.getContactNumber() != null ? cp.getContactNumber() : ""));
            cp.setCoverPhoto(request.getCoverPhoto());
            cp.setProfilePicture(request.getProfilePicture());
            cp.setAbout(request.getAbout());
        }
        userRepository.save(user);
    }

    public List<UserProfileResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToProfileResponse)
                .collect(Collectors.toList());
    }

    public UserProfileResponse mapToProfileResponse(User user) {
        UserProfileResponse res = new UserProfileResponse();
        res.setId(user.getId());
        res.setEmail(user.getEmail());

        String normalizedAccountType = user.getAccountType();
        if ("ROLE_ADMIN".equalsIgnoreCase(user.getRole()) || "admin@exceptionpro.com".equalsIgnoreCase(user.getEmail())) {
            normalizedAccountType = "Admin";
        } else if ("Individual".equalsIgnoreCase(normalizedAccountType)) {
            normalizedAccountType = "Buyer";
        }
        res.setAccountType(normalizedAccountType);
        res.setRole(user.getRole());

        if (user.getIndividualProfile() != null) {
            IndividualProfile ip = user.getIndividualProfile();
            res.setFirstName(ip.getFirstName());
            res.setLastName(ip.getLastName());
            res.setDob(ip.getDob());
            res.setGender(ip.getGender());
            res.setCoverPhoto(ip.getCoverPhoto());
            res.setProfilePicture(ip.getProfilePicture());
            res.setAbout(ip.getAbout());
        }

        if (user.getCorporateProfile() != null) {
            CorporateProfile cp = user.getCorporateProfile();
            res.setOrganizationName(cp.getOrganizationName());
            res.setLegalName(cp.getLegalName());
            res.setStreetAddress(cp.getStreetAddress());
            res.setCity(cp.getCity());
            res.setPincode(cp.getPincode());
            res.setState(cp.getState());
            res.setCountry(cp.getCountry());
            res.setContactNumber(cp.getContactNumber());
            res.setCoverPhoto(cp.getCoverPhoto());
            res.setProfilePicture(cp.getProfilePicture());
            res.setAbout(cp.getAbout());
        }

        return res;
    }

    public void handleForgotPassword(String email) {
        handleForgotPassword(email, null);
    }

    public void handleForgotPassword(String email, String frontendBaseUrl) {
        User user = userRepository.findByEmailIgnoreCase(email != null ? email.trim() : "")
                .orElseGet(() -> userRepository.findByEmail(email)
                        .orElseThrow(() -> new IllegalArgumentException("No account registered with this email address.")));

        String resetToken = UUID.randomUUID().toString();
        int expiryMinutes = 30;
        user.setResetToken(resetToken);
        user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(expiryMinutes));
        userRepository.save(user);

        String baseUrl = (frontendBaseUrl != null && !frontendBaseUrl.isBlank())
                ? frontendBaseUrl.trim()
                : (defaultFrontendUrl != null && !defaultFrontendUrl.isBlank() ? defaultFrontendUrl.trim() : "http://localhost:5173");
        while (baseUrl.endsWith("/")) {
            baseUrl = baseUrl.substring(0, baseUrl.length() - 1);
        }

        String resetLink = baseUrl + "/reset-password?token=" + resetToken;
        emailService.sendPasswordResetLinkEmail(user.getEmail(), resetLink, expiryMinutes);
    }

    public void resetPassword(String token, String newPassword, String confirmPassword) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Invalid or missing password reset token");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new IllegalArgumentException("New password must be at least 6 characters long");
        }
        if (confirmPassword != null && !newPassword.equals(confirmPassword)) {
            throw new IllegalArgumentException("New password and confirm password do not match");
        }

        User user = userRepository.findByResetToken(token.trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired password reset link"));

        if (user.getResetTokenExpiry() == null || user.getResetTokenExpiry().isBefore(LocalDateTime.now())) {
            user.setResetToken(null);
            user.setResetTokenExpiry(null);
            userRepository.save(user);
            throw new IllegalArgumentException("This password reset link has expired. Please request a new password reset link.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);

        emailService.sendPasswordChangedConfirmationEmail(user.getEmail(), null);
    }

    public void changePassword(String email, String currentPassword, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getPassword() == null || !passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }

        if (newPassword.length() < 6) {
            throw new IllegalArgumentException("New password must be at least 6 characters long");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        emailService.sendPasswordChangedConfirmationEmail(user.getEmail(), null);
    }
}
