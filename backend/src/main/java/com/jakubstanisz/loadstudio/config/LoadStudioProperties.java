package com.jakubstanisz.loadstudio.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("load-studio")
public record LoadStudioProperties(
        @NotEmpty List<String> allowedTargetHosts,
        @Min(1) int maxActiveRuns,
        @NotNull @Valid Limits limits) {

    public record Limits(
            @Min(1) int maxConcurrency,
            @Min(1) int maxDurationSeconds,
            @Min(1) long maxTotalRequests,
            @Min(1) int minRequestTimeoutMs,
            @Min(1) int maxRequestTimeoutMs,
            @Min(0) int maxBodyBytes) {
    }
}
