package com.jakubstanisz.loadstudio.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.engine.LoadTestEngine;
import com.jakubstanisz.loadstudio.engine.MetricsSample;
import com.jakubstanisz.loadstudio.engine.MetricsSnapshot;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import com.jakubstanisz.loadstudio.engine.RunHandle;
import com.jakubstanisz.loadstudio.engine.RunListener;
import com.jakubstanisz.loadstudio.engine.RunOutcome;
import com.jakubstanisz.loadstudio.engine.RunSpec;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.TransientDataAccessResourceException;

class RunExecutionServiceTest {

    private static final RunSpec SPEC = mock(RunSpec.class);
    private static final MetricsSample SAMPLE = new MetricsSample(1, 1_000, 5, 5, 0, 5, 1L, 1L, 1L, 1L);

    private final LoadTestEngine engine = mock(LoadTestEngine.class);
    private final RunResultService runResultService = mock(RunResultService.class);
    private final RunHandle handle = mock(RunHandle.class);
    private final RunExecutionService service = new RunExecutionService(
            engine, runResultService, new LoadStudioProperties(List.of("localhost"), 1, null));

    @BeforeEach
    void setUp() {
        when(engine.start(any(), any())).thenReturn(handle);
    }

    @Test
    void rejectsRunAboveTheLimitUntilSlotIsReleased() {
        RunResponse first = service.start(SPEC, RunExecutionServiceTest::newRun);
        assertThatThrownBy(() -> service.start(SPEC, RunExecutionServiceTest::newRun))
                .isInstanceOf(ConflictException.class);

        listener().onFinished(RunOutcome.COMPLETED, MetricsTotals.empty(), null);

        assertThat(service.findLiveDetails(first.id())).isEmpty();
        assertThatCode(() -> service.start(SPEC, RunExecutionServiceTest::newRun)).doesNotThrowAnyException();
    }

    @Test
    void releasesSlotWhenRunCannotBeCreated() {
        assertThatThrownBy(() -> service.start(SPEC, () -> {
            throw new IllegalStateException("database is down");
        })).isInstanceOf(IllegalStateException.class);

        assertThatCode(() -> service.start(SPEC, RunExecutionServiceTest::newRun)).doesNotThrowAnyException();
    }

    @Test
    void exposesLiveMetrics() {
        RunResponse run = service.start(SPEC, RunExecutionServiceTest::newRun);

        listener().onSample(new MetricsSnapshot(SAMPLE, MetricsTotals.empty()));

        assertThat(service.findLiveDetails(run.id()).orElseThrow().samples()).containsExactly(SAMPLE);
    }

    @Test
    void savesCollectedSamples() {
        RunResponse run = service.start(SPEC, RunExecutionServiceTest::newRun);
        listener().onSample(new MetricsSnapshot(SAMPLE, MetricsTotals.empty()));

        listener().onFinished(RunOutcome.CANCELLED, MetricsTotals.empty(), null);

        verify(runResultService).saveResult(
                run.id(), RunOutcome.CANCELLED, MetricsTotals.empty(), List.of(SAMPLE), null);
    }

    @Test
    void retriesSavingAfterTransientFailure() {
        doThrow(new TransientDataAccessResourceException("connection lost")).doReturn(null)
                .when(runResultService).saveResult(any(), any(), any(), any(), any());
        service.start(SPEC, RunExecutionServiceTest::newRun);

        listener().onFinished(RunOutcome.COMPLETED, MetricsTotals.empty(), null);

        verify(runResultService, times(2)).saveResult(any(), any(), any(), any(), any());
    }

    @Test
    void cancelsOnlyActiveRuns() {
        RunResponse run = service.start(SPEC, RunExecutionServiceTest::newRun);

        assertThat(service.cancel(run.id())).isTrue();
        assertThat(service.cancel(UUID.randomUUID())).isFalse();
        verify(handle).cancel();
    }

    @Test
    void cancelsRunsAndRejectsNewOnesDuringShutdown() throws InterruptedException {
        when(handle.awaitTermination(any())).thenReturn(true);
        service.start(SPEC, RunExecutionServiceTest::newRun);

        service.stopAllRuns();

        verify(handle).cancel();
        verify(handle).awaitTermination(any());
        assertThatThrownBy(() -> service.start(SPEC, RunExecutionServiceTest::newRun))
                .hasMessageContaining("shutting down");
    }

    private RunListener listener() {
        ArgumentCaptor<RunListener> captor = ArgumentCaptor.forClass(RunListener.class);
        verify(engine).start(any(), captor.capture());
        return captor.getValue();
    }

    private static RunResponse newRun() {
        return new RunResponse(UUID.randomUUID(), null, "Run", RunStatus.RUNNING, null, Instant.EPOCH, null, null,
                MetricsTotals.empty());
    }
}
