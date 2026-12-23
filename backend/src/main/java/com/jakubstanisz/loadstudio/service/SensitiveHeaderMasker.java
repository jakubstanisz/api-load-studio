package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.domain.LoadProfile;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class SensitiveHeaderMasker {

    private static final String MASK = "***";
    private static final List<String> SENSITIVE_FRAGMENTS =
            List.of("authorization", "cookie", "token", "secret", "password", "api-key", "apikey", "credential");

    public LoadProfile mask(LoadProfile profile) {
        Map<String, String> headers = new LinkedHashMap<>();
        profile.headers().forEach((name, value) -> headers.put(name, isSensitive(name) ? MASK : value));
        return new LoadProfile(
                profile.targetUrl(),
                profile.httpMethod(),
                headers,
                profile.body(),
                profile.concurrency(),
                profile.requestTimeoutMs(),
                profile.durationSeconds(),
                profile.totalRequests());
    }

    private static boolean isSensitive(String headerName) {
        String normalizedName = headerName.toLowerCase(Locale.ROOT);
        return SENSITIVE_FRAGMENTS.stream().anyMatch(normalizedName::contains);
    }
}
