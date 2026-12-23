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
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

class LiveRun implements RunListener {

    private final RunResponse run;
    private final RunCompletionHandler completionHandler;
    private final List<MetricsSample> samples = new ArrayList<>();
    private final Set<RunSubscription> subscriptions = new HashSet<>();
    private boolean closed;
    private MetricsTotals totals = MetricsTotals.empty();
    private RunHandle handle;

    LiveRun(RunResponse run, RunCompletionHandler completionHandler) {
        this.run = run;
        this.completionHandler = completionHandler;
    }

    UUID id() {
        return run.id();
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

    synchronized boolean subscribe(RunSubscription subscription) {
        if (closed) {
            return false;
        }
        subscription.publish(RunEvent.snapshot(details()));
        subscriptions.add(subscription);
        return true;
    }

    synchronized void unsubscribe(RunSubscription subscription) {
        subscriptions.remove(subscription);
    }

    synchronized int subscriberCount() {
        return subscriptions.size();
    }

    synchronized void close(RunResponse finishedRun) {
        closed = true;
        subscriptions.forEach(subscription -> subscription.publish(RunEvent.completed(finishedRun)));
        subscriptions.clear();
    }

    synchronized void closeWithoutResult() {
        closed = true;
        subscriptions.forEach(RunSubscription::close);
        subscriptions.clear();
    }

    @Override
    public synchronized void onSample(MetricsSnapshot snapshot) {
        samples.add(snapshot.sample());
        totals = snapshot.totals();
        subscriptions.forEach(subscription -> subscription.publish(RunEvent.metrics(snapshot)));
    }

    @Override
    public void onFinished(RunOutcome outcome, MetricsTotals finalTotals, String failureReason) {
        completionHandler.onCompleted(this, outcome, finalTotals, failureReason);
    }

    @FunctionalInterface
    interface RunCompletionHandler {

        void onCompleted(LiveRun liveRun, RunOutcome outcome, MetricsTotals totals, String failureReason);
    }
}
