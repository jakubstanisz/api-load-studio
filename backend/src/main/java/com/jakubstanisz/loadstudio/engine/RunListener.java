package com.jakubstanisz.loadstudio.engine;

public interface RunListener {

    void onSample(MetricsSnapshot snapshot);

    void onFinished(RunOutcome outcome, MetricsTotals totals, String failureReason);
}
