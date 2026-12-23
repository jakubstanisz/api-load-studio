package com.jakubstanisz.loadstudio.dto;

import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.LoadTest;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record LoadTestResponse(
        UUID id,
        String name,
        String targetUrl,
        HttpMethod httpMethod,
        Map<String, String> headers,
        String body,
        int concurrency,
        int requestTimeoutMs,
        Integer durationSeconds,
        Long totalRequests,
        Instant createdAt,
        Instant updatedAt) {

    public static LoadTestResponse from(LoadTest loadTest) {
        LoadProfile profile = loadTest.getProfile();
        return new LoadTestResponse(
                loadTest.getId(),
                loadTest.getName(),
                profile.targetUrl(),
                profile.httpMethod(),
                profile.headers(),
                profile.body(),
                profile.concurrency(),
                profile.requestTimeoutMs(),
                profile.durationSeconds(),
                profile.totalRequests(),
                loadTest.getCreatedAt(),
                loadTest.getUpdatedAt());
    }
}
