package com.jakubstanisz.loadstudio.engine;

public record MetricsSample(
        int sequence,
        long elapsedMs,
        long requestCount,
        long successCount,
        long errorCount,
        double rps,
        Long p50Us,
        Long p95Us,
        Long p99Us,
        Long maxUs) {
}
