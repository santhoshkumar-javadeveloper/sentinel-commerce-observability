package com.example.observability.service;

import com.example.observability.config.BusinessMetrics;
import com.example.observability.config.JwtService;
import com.example.observability.dto.AuthDtos;
import com.example.observability.entity.UserAccount;
import com.example.observability.exception.ApiException;
import com.example.observability.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import static net.logstash.logback.argument.StructuredArguments.keyValue;

@Service
public class AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TraceSupport trace;
    private final BusinessMetrics metrics;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService,
                       TraceSupport trace, BusinessMetrics metrics) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.trace = trace;
        this.metrics = metrics;
    }

    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        trace.span("auth.validation", () -> {
            if (users.existsByEmail(request.email())) {
                throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
            }
        });
        UserAccount user = new UserAccount();
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));
        trace.span("auth.database.save-user", () -> users.save(user));
        log.info("user_registered email={}", request.email());
        return new AuthDtos.AuthResponse(jwtService.createToken(request.email()));
    }

    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        UserAccount user = trace.span("auth.database.find-user", () -> users.findByEmail(request.email())
                .orElse(null));
        if (user == null) {
            recordLoginFailure(request.email(), "user_not_found");
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        trace.span("auth.business.password-check", () -> {
            if (!passwordEncoder.matches(request.password(), user.getPassword())) {
                recordLoginFailure(request.email(), "invalid_credentials");
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
            }
        });
        metrics.recordLoginSuccess();
        log.info("user_logged_in email={}", request.email());
        return new AuthDtos.AuthResponse(jwtService.createToken(request.email()));
    }

    private void recordLoginFailure(String email, String reason) {
        metrics.recordLoginFailure();
        log.warn("login_failed",
                keyValue("email", email),
                keyValue("reason", reason));
    }
}
