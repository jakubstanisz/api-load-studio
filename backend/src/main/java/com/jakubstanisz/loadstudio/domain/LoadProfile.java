package com.jakubstanisz.loadstudio.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Embeddable
public record LoadProfile(
        @Column(nullable = false) String targetUrl,
        @Enumerated(EnumType.STRING) @Column(nullable = false) HttpMethod httpMethod,
        @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) Map<String, String> headers,
        @Column(columnDefinition = "text") String body,
        @Column(nullable = false) int concurrency,
        @Column(nullable = false) int requestTimeoutMs,
        Integer durationSeconds,
        Long totalRequests) {
}
