package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.engine.LoadTestEngine;
import com.jakubstanisz.loadstudio.engine.MetricsSample;
import com.jakubstanisz.loadstudio.engine.MetricsSnapshot;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import com.jakubstanisz.loadstudio.engine.RunHandle;
import com.jakubstanisz.loadstudio.engine.RunListener;
import com.jakubstanisz.loadstudio.engine.RunOutcome;
import com.jakubstanisz.loadstudio.engine.RunSpec;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

class LiveRun implements RunListener {

    private final RunResponse run;
    private final RunCompletionHandler completionHandler;
    private final List<MetricsSample> samples = new ArrayList<>();
    private MetricsTotals totals = MetricsTotals.empty();
    private RunHandle handle;

    LiveRun(RunResponse run, RunCompletionHandler completionHandler) {
        this.run = run;
        this.completionHandler = completionHandler;
    }

    synchronized void start(LoadTestEngine engine, RunSpec spec) {
        handle = engine.start(spec, this);
    }

    synchronized void cancel() {
        handle.cancel();
    }

    boolean awaitTermination(Duration timeout) throws InterruptedException {
        return handle.awaitTermination(timeout);
    }

    synchronized RunDetailsResponse details() {
        return new RunDetailsResponse(run.withTotals(totals), List.copyOf(samples));
    }

    @Override
    public synchronized void onSample(MetricsSnapshot snapshot) {
        samples.add(snapshot.sample());
        totals = snapshot.totals();
    }

    @Override
    public void onFinished(RunOutcome outcome, MetricsTotals finalTotals, String failureReason) {
        completionHandler.onCompleted(run.id(), outcome, finalTotals, details().samples(), failureReason);
    }

    @FunctionalInterface
    interface RunCompletionHandler {

        void onCompleted(UUID runId, RunOutcome outcome, MetricsTotals totals, List<MetricsSample> samples,
                String failureReason);
    }
}
