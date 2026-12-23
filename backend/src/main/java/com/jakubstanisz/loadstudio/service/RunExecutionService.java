package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.engine.LoadTestEngine;
import com.jakubstanisz.loadstudio.engine.MetricsSample;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import com.jakubstanisz.loadstudio.engine.RunOutcome;
import com.jakubstanisz.loadstudio.engine.RunSpec;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Semaphore;
import java.util.function.Supplier;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.retry.RetryException;
import org.springframework.core.retry.RetryPolicy;
import org.springframework.core.retry.RetryTemplate;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class RunExecutionService {

    private static final Duration SHUTDOWN_PATIENCE = Duration.ofSeconds(10);
    private static final RetryPolicy SAVE_RETRY_POLICY = RetryPolicy.builder()
            .maxRetries(5)
            .delay(Duration.ofSeconds(1))
            .build();

    private final LoadTestEngine engine;
    private final RunResultService runResultService;
    private final int maxActiveRuns;
    private final Semaphore availableSlots;
    private final Map<UUID, LiveRun> liveRuns = new ConcurrentHashMap<>();
    private final RetryTemplate saveRetryTemplate = new RetryTemplate(SAVE_RETRY_POLICY);
    private volatile boolean acceptingRuns = true;

    public RunExecutionService(
            LoadTestEngine engine, RunResultService runResultService, LoadStudioProperties properties) {
        this.engine = engine;
        this.runResultService = runResultService;
        this.maxActiveRuns = properties.maxActiveRuns();
        this.availableSlots = new Semaphore(maxActiveRuns);
    }

    public RunResponse start(RunSpec spec, Supplier<RunResponse> runFactory) {
        if (!acceptingRuns) {
            throw new ConflictException("The application is shutting down");
        }
        if (!availableSlots.tryAcquire()) {
            throw new ConflictException("The limit of %d active run(s) has been reached".formatted(maxActiveRuns));
        }
        RunResponse run;
        try {
            run = runFactory.get();
        } catch (RuntimeException exception) {
            availableSlots.release();
            throw exception;
        }
        LiveRun liveRun = new LiveRun(run, this::completeRun);
        liveRuns.put(run.id(), liveRun);
        liveRun.start(engine, spec);
        return run;
    }

    public boolean cancel(UUID runId) {
        LiveRun liveRun = liveRuns.get(runId);
        if (liveRun == null) {
            return false;
        }
        liveRun.cancel();
        return true;
    }

    public void acceptRuns() {
        acceptingRuns = true;
    }

    public void stopAllRuns() {
        acceptingRuns = false;
        List<LiveRun> activeRuns = List.copyOf(liveRuns.values());
        activeRuns.forEach(LiveRun::cancel);
        activeRuns.forEach(RunExecutionService::awaitTermination);
    }

    public Optional<RunDetailsResponse> findLiveDetails(UUID runId) {
        return findLiveRun(runId).map(LiveRun::details);
    }

    public RunResponse withLiveTotals(RunResponse run) {
        return findLiveDetails(run.id())
                .map(details -> run.withTotals(details.run().totals()))
                .orElse(run);
    }

    Optional<LiveRun> findLiveRun(UUID runId) {
        return Optional.ofNullable(liveRuns.get(runId));
    }

    private void completeRun(LiveRun liveRun, RunOutcome outcome, MetricsTotals totals, String failureReason) {
        UUID runId = liveRun.id();
        List<MetricsSample> samples = liveRun.details().samples();
        RunResponse finishedRun = null;
        try {
            finishedRun = saveRetryTemplate.execute(
                    () -> runResultService.saveResult(runId, outcome, totals, samples, failureReason));
        } catch (RetryException exception) {
            log.error("Result of run {} could not be saved", runId, exception);
        } finally {
            liveRuns.remove(runId);
            availableSlots.release();
            notifySubscribers(liveRun, finishedRun);
        }
    }

    private static void awaitTermination(LiveRun liveRun) {
        try {
            if (!liveRun.awaitTermination(SHUTDOWN_PATIENCE)) {
                log.warn("Run {} did not stop within {}", liveRun.id(), SHUTDOWN_PATIENCE);
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        }
    }

    private static void notifySubscribers(LiveRun liveRun, RunResponse finishedRun) {
        if (finishedRun == null) {
            liveRun.closeWithoutResult();
        } else {
            liveRun.close(finishedRun);
        }
    }
}
