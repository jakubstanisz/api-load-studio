package com.jakubstanisz.loadstudio.engine;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class RunControlTest {

    @Test
    void grantsExactlyTheRequestLimit() {
        RunControl control = new RunControl(2L);

        assertThat(control.acquireRequest()).isTrue();
        assertThat(control.acquireRequest()).isTrue();
        assertThat(control.acquireRequest()).isFalse();
    }

    @Test
    void grantsRequestsUntilStoppedWithoutLimit() {
        RunControl control = new RunControl(null);
        assertThat(control.acquireRequest()).isTrue();

        control.stopIssuingRequests();

        assertThat(control.acquireRequest()).isFalse();
        assertThat(control.isAborting()).isFalse();
    }

    @Test
    void abortingAlsoStopsNewRequests() {
        RunControl control = new RunControl(null);

        control.abortInFlightRequests();

        assertThat(control.isAborting()).isTrue();
        assertThat(control.acquireRequest()).isFalse();
    }
}
