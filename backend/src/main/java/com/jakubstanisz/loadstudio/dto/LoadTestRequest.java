package com.jakubstanisz.loadstudio.dto;

import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Map;

public record LoadTestRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Size(max = 2048) String targetUrl,
        @NotNull HttpMethod httpMethod,
        @Size(max = 50) Map<String, String> headers,
        String body,
        @NotNull @Min(1) Integer concurrency,
        @NotNull @Min(1) Integer requestTimeoutMs,
        @Min(1) Integer durationSeconds,
        @Min(1) Long totalRequests) {

    public LoadTestRequest {
        headers = headers == null ? Map.of() : headers;
    }

    public LoadProfile toProfile() {
        return new LoadProfile(targetUrl, httpMethod, headers, body, concurrency, requestTimeoutMs, durationSeconds,
                totalRequests);
    }
}
