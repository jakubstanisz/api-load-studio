package com.jakubstanisz.loadstudio.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.jakubstanisz.loadstudio.IntegrationTest;
import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.LoadTest;
import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.domain.RunSummary;
import com.jakubstanisz.loadstudio.domain.TestRun;
import com.jakubstanisz.loadstudio.engine.MetricsSample;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class TestRunRepositoryIntegrationTest {

    private static final Instant STARTED_AT = Instant.parse("2026-01-01T10:00:00Z");
    private static final LoadProfile PROFILE =
            new LoadProfile("http://localhost/", HttpMethod.GET, Map.of(), null, 1, 1_000, 10, null);

    @Autowired
    private LoadTestRepository loadTestRepository;

    @Autowired
    private TestRunRepository testRunRepository;

    @Autowired
    private RunSampleRepository runSampleRepository;

    @Test
    void storesSummaryAndSamples() {
        MetricsTotals totals = new MetricsTotals(2_000, 30, 29, 1, 2, 15, 1L, 2L, 3L, 4L, 5L, 6L,
                Map.of("200", 29L), Map.of("TIMEOUT", 1L));
        List<MetricsSample> samples = List.of(
                new MetricsSample(1, 1_000, 30, 29, 1, 30, 3L, 4L, 5L, 6L),
                new MetricsSample(2, 2_000, 0, 0, 0, 0, null, null, null, null));
        TestRun run = testRunRepository.save(new TestRun(null, "Run", PROFILE, STARTED_AT));
        run.finish(RunStatus.COMPLETED, RunSummary.from(totals), null, STARTED_AT.plusSeconds(2));

        testRunRepository.save(run);
        runSampleRepository.saveAll(run.getId(), samples);

        TestRun found = testRunRepository.findById(run.getId()).orElseThrow();
        assertThat(found.getStatus()).isEqualTo(RunStatus.COMPLETED);
        assertThat(found.getSummary().toTotals()).isEqualTo(totals);
        assertThat(runSampleRepository.findByRunId(run.getId())).isEqualTo(samples);
    }

    @Test
    void keepsRunWhenLoadTestIsDeleted() {
        LoadTest loadTest = loadTestRepository.save(new LoadTest("Temporary", PROFILE, STARTED_AT));
        TestRun run = testRunRepository.save(new TestRun(loadTest.getId(), "Temporary", PROFILE, STARTED_AT));

        loadTestRepository.delete(loadTest);

        TestRun found = testRunRepository.findById(run.getId()).orElseThrow();
        assertThat(found.getLoadTestId()).isNull();
        assertThat(found.getProfile()).isEqualTo(PROFILE);
    }

    @Test
    void deletesSamplesTogetherWithRun() {
        TestRun run = testRunRepository.save(new TestRun(null, "Run", PROFILE, STARTED_AT));
        runSampleRepository.saveAll(run.getId(),
                List.of(new MetricsSample(1, 1_000, 0, 0, 0, 0, null, null, null, null)));

        testRunRepository.delete(run);

        assertThat(runSampleRepository.findByRunId(run.getId())).isEmpty();
    }
}
