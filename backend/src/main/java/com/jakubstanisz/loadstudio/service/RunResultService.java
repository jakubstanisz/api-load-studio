package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.domain.RunSummary;
import com.jakubstanisz.loadstudio.domain.TestRun;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.engine.MetricsSample;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import com.jakubstanisz.loadstudio.engine.RunOutcome;
import com.jakubstanisz.loadstudio.repository.RunSampleRepository;
import com.jakubstanisz.loadstudio.repository.TestRunRepository;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RunResultService {

    private static final String INTERRUPTED_REASON = "The application stopped before the run finished";

    private final TestRunRepository testRunRepository;
    private final RunSampleRepository runSampleRepository;
    private final Clock clock;

    @Transactional
    public RunResponse saveResult(
            UUID runId, RunOutcome outcome, MetricsTotals totals, List<MetricsSample> samples, String failureReason) {
        TestRun run = testRunRepository.findById(runId)
                .orElseThrow(() -> new ResourceNotFoundException("Run", runId));
        run.finish(toStatus(outcome), RunSummary.from(totals), failureReason, clock.instant());
        runSampleRepository.saveAll(runId, samples);
        return RunResponse.from(run);
    }

    @Transactional
    public int failInterruptedRuns() {
        List<TestRun> interruptedRuns = testRunRepository.findByStatus(RunStatus.RUNNING);
        interruptedRuns.forEach(run -> run.fail(INTERRUPTED_REASON, clock.instant()));
        return interruptedRuns.size();
    }

    private static RunStatus toStatus(RunOutcome outcome) {
        return switch (outcome) {
            case COMPLETED -> RunStatus.COMPLETED;
            case CANCELLED -> RunStatus.CANCELLED;
            case FAILED -> RunStatus.FAILED;
        };
    }
}
