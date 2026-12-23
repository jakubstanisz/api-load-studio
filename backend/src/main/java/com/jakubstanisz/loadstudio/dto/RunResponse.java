package com.jakubstanisz.loadstudio.dto;

import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.domain.TestRun;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import java.time.Instant;
import java.util.UUID;

public record RunResponse(
        UUID id,
        UUID loadTestId,
        String name,
        RunStatus status,
        String failureReason,
        Instant startedAt,
        Instant finishedAt,
        LoadProfile profile,
        MetricsTotals totals) {

    public static RunResponse from(TestRun run) {
        return new RunResponse(
                run.getId(),
                run.getLoadTestId(),
                run.getName(),
                run.getStatus(),
                run.getFailureReason(),
                run.getStartedAt(),
                run.getFinishedAt(),
                run.getProfile(),
                run.getSummary().toTotals());
    }

    public RunResponse withTotals(MetricsTotals liveTotals) {
        return new RunResponse(
                id, loadTestId, name, status, failureReason, startedAt, finishedAt, profile, liveTotals);
    }
}
