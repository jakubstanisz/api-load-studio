package com.jakubstanisz.loadstudio.dto;

public record MetricComparison(Double baseline, Double candidate, Double delta, Double deltaPercent) {

    public static MetricComparison of(Number baseline, Number candidate) {
        Double baselineValue = toDouble(baseline);
        Double candidateValue = toDouble(candidate);
        if (baselineValue == null || candidateValue == null) {
            return new MetricComparison(baselineValue, candidateValue, null, null);
        }
        double delta = candidateValue - baselineValue;
        Double deltaPercent = baselineValue == 0 ? null : delta / baselineValue * 100;
        return new MetricComparison(baselineValue, candidateValue, delta, deltaPercent);
    }

    private static Double toDouble(Number value) {
        return value == null ? null : value.doubleValue();
    }
}
