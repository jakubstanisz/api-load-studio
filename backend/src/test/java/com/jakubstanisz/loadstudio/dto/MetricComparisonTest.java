package com.jakubstanisz.loadstudio.dto;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class MetricComparisonTest {

    @Test
    void calculatesAbsoluteAndRelativeChange() {
        assertThat(MetricComparison.of(200, 150L)).isEqualTo(new MetricComparison(200.0, 150.0, -50.0, -25.0));
    }

    @Test
    void omitsRelativeChangeForZeroBaseline() {
        assertThat(MetricComparison.of(0, 5)).isEqualTo(new MetricComparison(0.0, 5.0, 5.0, null));
    }

    @Test
    void omitsChangeForMissingValues() {
        assertThat(MetricComparison.of(null, 5)).isEqualTo(new MetricComparison(null, 5.0, null, null));
    }
}
