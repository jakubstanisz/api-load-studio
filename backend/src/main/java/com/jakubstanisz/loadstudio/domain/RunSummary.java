package com.jakubstanisz.loadstudio.domain;

import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Embeddable
public record RunSummary(
        @Column(nullable = false) long elapsedMs,
        @Column(nullable = false) long requestCount,
        @Column(nullable = false) long successCount,
        @Column(nullable = false) long errorCount,
        @Column(nullable = false) long abortedCount,
        @Column(nullable = false) double averageRps,
        Long latencyMinUs,
        Long latencyMeanUs,
        @Column(name = "latency_p50_us") Long latencyP50Us,
        @Column(name = "latency_p95_us") Long latencyP95Us,
        @Column(name = "latency_p99_us") Long latencyP99Us,
        Long latencyMaxUs,
        @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) Map<String, Long> statusCounts,
        @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) Map<String, Long> errorCounts) {

    public static RunSummary from(MetricsTotals totals) {
        return new RunSummary(
                totals.elapsedMs(),
                totals.requestCount(),
                totals.successCount(),
                totals.errorCount(),
                totals.abortedCount(),
                totals.rps(),
                totals.minUs(),
                totals.meanUs(),
                totals.p50Us(),
                totals.p95Us(),
                totals.p99Us(),
                totals.maxUs(),
                totals.statusCounts(),
                totals.errorCounts());
    }

    public MetricsTotals toTotals() {
        return new MetricsTotals(
                elapsedMs,
                requestCount,
                successCount,
                errorCount,
                abortedCount,
                averageRps,
                latencyMinUs,
                latencyMeanUs,
                latencyP50Us,
                latencyP95Us,
                latencyP99Us,
                latencyMaxUs,
                statusCounts,
                errorCounts);
    }
}
