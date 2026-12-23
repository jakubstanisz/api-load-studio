package com.jakubstanisz.loadstudio.domain;

import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@Table(name = "test_runs")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TestRun {

    private static final int MAX_FAILURE_REASON_LENGTH = 500;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID loadTestId;

    @Column(nullable = false)
    private String name;

    @Embedded
    private LoadProfile profile;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RunStatus status;

    private String failureReason;

    @Column(nullable = false, updatable = false)
    private Instant startedAt;

    private Instant finishedAt;

    @Embedded
    private RunSummary summary;

    public TestRun(UUID loadTestId, String name, LoadProfile profile, Instant startedAt) {
        this.loadTestId = loadTestId;
        this.name = name;
        this.profile = profile;
        this.status = RunStatus.RUNNING;
        this.startedAt = startedAt;
        this.summary = RunSummary.from(MetricsTotals.empty());
    }

    public void finish(RunStatus status, RunSummary summary, String failureReason, Instant finishedAt) {
        this.status = status;
        this.summary = summary;
        this.failureReason = truncate(failureReason);
        this.finishedAt = finishedAt;
    }

    public void fail(String failureReason, Instant finishedAt) {
        finish(RunStatus.FAILED, summary, failureReason, finishedAt);
    }

    private static String truncate(String reason) {
        return reason == null || reason.length() <= MAX_FAILURE_REASON_LENGTH
                ? reason
                : reason.substring(0, MAX_FAILURE_REASON_LENGTH);
    }
}
