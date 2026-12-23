package com.jakubstanisz.loadstudio.engine;

import java.util.Map;

public record MetricsTotals(
        long elapsedMs,
        long requestCount,
        long successCount,
        long errorCount,
        long abortedCount,
        double rps,
        Long minUs,
        Long meanUs,
        Long p50Us,
        Long p95Us,
        Long p99Us,
        Long maxUs,
        Map<String, Long> statusCounts,
        Map<String, Long> errorCounts) {

    public static MetricsTotals empty() {
        return new MetricsTotals(0, 0, 0, 0, 0, 0, null, null, null, null, null, null, Map.of(), Map.of());
    }
}
