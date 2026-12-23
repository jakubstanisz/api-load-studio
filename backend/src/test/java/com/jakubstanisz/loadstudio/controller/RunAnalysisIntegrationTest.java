package com.jakubstanisz.loadstudio.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jakubstanisz.loadstudio.IntegrationTest;
import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.domain.RunSummary;
import com.jakubstanisz.loadstudio.domain.TestRun;
import com.jakubstanisz.loadstudio.engine.MetricsSample;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import com.jakubstanisz.loadstudio.repository.RunSampleRepository;
import com.jakubstanisz.loadstudio.repository.TestRunRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class RunAnalysisIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TestRunRepository testRunRepository;

    @Autowired
    private RunSampleRepository runSampleRepository;

    private UUID baseline;
    private UUID candidate;
    private UUID active;

    @BeforeEach
    void createRuns() {
        baseline = finishedRun(100, 0, 1_000L);
        candidate = finishedRun(150, 5, 800L);
        active = testRunRepository.save(newRun()).getId();
        runSampleRepository.saveAll(baseline,
                List.of(new MetricsSample(1, 1_000, 10, 10, 0, 100, 1_000L, 1_000L, 1_000L, 1_000L)));
    }

    @AfterEach
    void deleteRuns() {
        testRunRepository.deleteAll();
    }

    @Test
    void comparesTwoRuns() throws Exception {
        mockMvc.perform(get("/api/runs/compare")
                        .param("baseline", baseline.toString()).param("candidate", candidate.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.baseline.id").value(baseline.toString()))
                .andExpect(jsonPath("$.metrics.rps.deltaPercent").value(50.0))
                .andExpect(jsonPath("$.metrics.p95Us.delta").value(-200.0))
                .andExpect(jsonPath("$.metrics.p95Us.deltaPercent").value(-20.0))
                .andExpect(jsonPath("$.metrics.errorRate.candidate").value(0.5))
                .andExpect(jsonPath("$.metrics.errorRate.deltaPercent").value(nullValue()));
    }

    @Test
    void rejectsInvalidComparison() throws Exception {
        assertComparisonStatus(baseline, baseline, 400);
        assertComparisonStatus(baseline, active, 409);
        assertComparisonStatus(baseline, UUID.randomUUID(), 404);
        mockMvc.perform(get("/api/runs/compare").param("baseline", baseline.toString()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void exportsRunAsJson() throws Exception {
        mockMvc.perform(get("/api/runs/{id}/export", baseline).param("format", "json"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("run-" + baseline + ".json")))
                .andExpect(jsonPath("$.run.id").value(baseline.toString()))
                .andExpect(jsonPath("$.run.startedAt").value("1970-01-01T00:00:00Z"))
                .andExpect(jsonPath("$.samples", hasSize(1)));
    }

    @Test
    void exportsRunAsCsv() throws Exception {
        mockMvc.perform(get("/api/runs/{id}/export", baseline).param("format", "csv"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andExpect(header().string("Content-Disposition", containsString("attachment")))
                .andExpect(content().string(containsString("\r\n1,1000,10,10,0,100.0,1000,1000,1000,1000\r\n")));
    }

    @Test
    void rejectsInvalidExport() throws Exception {
        mockMvc.perform(get("/api/runs/{id}/export", baseline).param("format", "xml"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/runs/{id}/export", active).accept(MediaType.ALL))
                .andExpect(status().isConflict());
    }

    private void assertComparisonStatus(UUID baselineId, UUID candidateId, int expectedStatus) throws Exception {
        mockMvc.perform(get("/api/runs/compare")
                        .param("baseline", baselineId.toString()).param("candidate", candidateId.toString()))
                .andExpect(status().is(expectedStatus));
    }

    private UUID finishedRun(double rps, int errors, long latencyUs) {
        TestRun run = newRun();
        MetricsTotals totals = new MetricsTotals(1_000, 10, 10 - errors, errors, 0, rps, latencyUs, latencyUs,
                latencyUs, latencyUs, latencyUs, latencyUs, Map.of(), Map.of());
        run.finish(RunStatus.COMPLETED, RunSummary.from(totals), null, Instant.EPOCH.plusSeconds(1));
        return testRunRepository.save(run).getId();
    }

    private static TestRun newRun() {
        LoadProfile profile = new LoadProfile("http://localhost/", HttpMethod.GET, Map.of(), null, 1, 1_000, 10, null);
        return new TestRun(null, "Run", profile, Instant.EPOCH);
    }
}
