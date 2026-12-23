package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import com.jakubstanisz.loadstudio.config.LoadStudioProperties.Limits;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class LoadProfileValidator {

    private static final Set<String> RESTRICTED_HEADERS =
            Set.of("connection", "content-length", "expect", "host", "transfer-encoding", "upgrade");
    private static final Pattern HEADER_NAME = Pattern.compile("[!#$%&'*+.^_`|~0-9A-Za-z-]+");
    private static final Pattern HEADER_VALUE = Pattern.compile("[\\t\\x20-\\x7E\\x80-\\xFF]*");

    private final Limits limits;
    private final TargetUrlGuard targetUrlGuard;

    public LoadProfileValidator(LoadStudioProperties properties, TargetUrlGuard targetUrlGuard) {
        this.limits = properties.limits();
        this.targetUrlGuard = targetUrlGuard;
    }

    public void validate(LoadProfile profile) {
        targetUrlGuard.requireAllowed(profile.targetUrl());
        profile.headers().forEach(LoadProfileValidator::validateHeader);
        validateLimits(profile);
    }

    private void validateLimits(LoadProfile profile) {
        if ((profile.durationSeconds() == null) == (profile.totalRequests() == null)) {
            throw new InvalidFieldException("durationSeconds", "exactly one of durationSeconds and totalRequests is required");
        }
        requireAtMost("concurrency", profile.concurrency(), limits.maxConcurrency());
        requireAtMost("durationSeconds", profile.durationSeconds(), limits.maxDurationSeconds());
        requireAtMost("totalRequests", profile.totalRequests(), limits.maxTotalRequests());
        requireAtMost("requestTimeoutMs", profile.requestTimeoutMs(), limits.maxRequestTimeoutMs());
        if (profile.requestTimeoutMs() < limits.minRequestTimeoutMs()) {
            throw new InvalidFieldException("requestTimeoutMs",
                    "must be greater than or equal to " + limits.minRequestTimeoutMs());
        }
        if (profile.body() != null
                && profile.body().getBytes(StandardCharsets.UTF_8).length > limits.maxBodyBytes()) {
            throw new InvalidFieldException("body", "must not exceed %d bytes".formatted(limits.maxBodyBytes()));
        }
    }

    private static void requireAtMost(String field, Number value, long maximum) {
        if (value != null && value.longValue() > maximum) {
            throw new InvalidFieldException(field, "must be less than or equal to " + maximum);
        }
    }

    private static void validateHeader(String name, String value) {
        if (!HEADER_NAME.matcher(name).matches()) {
            throw new InvalidFieldException("headers", "header name '%s' is not valid".formatted(name));
        }
        if (RESTRICTED_HEADERS.contains(name.toLowerCase(Locale.ROOT))) {
            throw new InvalidFieldException("headers", "header %s cannot be overridden".formatted(name));
        }
        if (value == null || !HEADER_VALUE.matcher(value).matches()) {
            throw new InvalidFieldException("headers", "value of header %s is not valid".formatted(name));
        }
    }
}
