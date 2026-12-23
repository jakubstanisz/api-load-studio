package com.jakubstanisz.loadstudio.dto;

public record RunComparisonResponse(RunResponse baseline, RunResponse candidate, Metrics metrics) {

    public record Metrics(
            MetricComparison rps,
            MetricComparison p50Us,
            MetricComparison p95Us,
            MetricComparison p99Us,
            MetricComparison errorRate) {
    }
}
