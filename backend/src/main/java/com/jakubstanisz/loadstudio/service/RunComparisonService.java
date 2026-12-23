package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.dto.MetricComparison;
import com.jakubstanisz.loadstudio.dto.RunComparisonResponse;
import com.jakubstanisz.loadstudio.dto.RunComparisonResponse.Metrics;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RunComparisonService {

    private final RunService runService;

    public RunComparisonResponse compare(UUID baselineId, UUID candidateId) {
        if (baselineId.equals(candidateId)) {
            throw new InvalidFieldException("candidate", "must be different from the baseline run");
        }
        RunResponse baseline = runService.getFinished(baselineId);
        RunResponse candidate = runService.getFinished(candidateId);
        return new RunComparisonResponse(baseline, candidate, compare(baseline.totals(), candidate.totals()));
    }

    private static Metrics compare(MetricsTotals baseline, MetricsTotals candidate) {
        return new Metrics(
                MetricComparison.of(baseline.rps(), candidate.rps()),
                MetricComparison.of(baseline.p50Us(), candidate.p50Us()),
                MetricComparison.of(baseline.p95Us(), candidate.p95Us()),
                MetricComparison.of(baseline.p99Us(), candidate.p99Us()),
                MetricComparison.of(errorRate(baseline), errorRate(candidate)));
    }

    private static Double errorRate(MetricsTotals totals) {
        return totals.requestCount() == 0 ? null : (double) totals.errorCount() / totals.requestCount();
    }
}
