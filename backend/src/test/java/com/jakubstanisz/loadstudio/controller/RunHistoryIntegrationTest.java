package com.jakubstanisz.loadstudio.controller;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jakubstanisz.loadstudio.IntegrationTest;
import com.jakubstanisz.loadstudio.domain.HttpMethod;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.domain.RunSummary;
import com.jakubstanisz.loadstudio.domain.TestRun;
import com.jakubstanisz.loadstudio.engine.MetricsTotals;
import com.jakubstanisz.loadstudio.repository.TestRunRepository;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class RunHistoryIntegrationTest {

    private static final Instant NOON = Instant.parse("2026-03-01T12:00:00Z");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TestRunRepository testRunRepository;

    private TestRun checkout;
    private TestRun active;

    @BeforeEach
    void createRuns() {
        testRunRepository.deleteAll();
        checkout = finishedRun("Checkout 100%", "http://localhost/checkout", RunStatus.COMPLETED, 0, 50, 900L);
        finishedRun("Orders", "http://localhost/orders", RunStatus.CANCELLED, 60, 200, 100L);
        active = testRunRepository.save(run("Search", "http://localhost/search", 120));
    }

    @AfterEach
    void deleteRuns() {
        testRunRepository.deleteAll();
    }

    @Test
    void listsNewestRunsFirstByDefault() throws Exception {
        mockMvc.perform(get("/api/runs").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].name", contains("Search", "Orders")))
                .andExpect(jsonPath("$.totalItems").value(3))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    @ParameterizedTest
    @CsvSource({
        "status, CANCELLED, Orders",
        "search, CHECK, Checkout 100%",
        "search, 100%, Checkout 100%",
        "search, /orders, Orders",
        "from, 2026-03-01T12:02:00Z, Search",
        "to, 2026-03-01T12:01:00Z, Checkout 100%"
    })
    void filtersRuns(String parameter, String value, String expectedName) throws Exception {
        mockMvc.perform(get("/api/runs").param(parameter, value))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].name", contains(expectedName)));
    }

    @Test
    void treatsWildcardsInSearchLiterally() throws Exception {
        mockMvc.perform(get("/api/runs").param("search", "_")).andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void sortsByLatencyWithUnknownValuesLast() throws Exception {
        mockMvc.perform(get("/api/runs").param("sort", "LATENCY_P95").param("direction", "DESC"))
                .andExpect(jsonPath("$.items[*].name", contains("Checkout 100%", "Orders", "Search")));
    }

    @Test
    void rejectsUnknownFilterValues() throws Exception {
        mockMvc.perform(get("/api/runs").param("status", "UNKNOWN")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/runs").param("from", "yesterday")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/runs").param("sort", "body")).andExpect(status().isBadRequest());
    }

    @Test
    void deletesOnlyFinishedRuns() throws Exception {
        mockMvc.perform(delete("/api/runs/" + checkout.getId())).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/runs/" + checkout.getId())).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/runs/" + active.getId())).andExpect(status().isConflict());
    }

    private TestRun finishedRun(
            String name, String url, RunStatus status, int offsetSeconds, double rps, long latencyUs) {
        TestRun run = run(name, url, offsetSeconds);
        MetricsTotals totals = new MetricsTotals(1_000, 10, 10, 0, 0, rps, latencyUs, latencyUs, latencyUs, latencyUs,
                latencyUs, latencyUs, Map.of("200", 10L), Map.of());
        run.finish(status, RunSummary.from(totals), null, NOON.plusSeconds(offsetSeconds + 10L));
        return testRunRepository.save(run);
    }

    private static TestRun run(String name, String url, int offsetSeconds) {
        LoadProfile profile = new LoadProfile(url, HttpMethod.GET, Map.of(), null, 1, 1_000, 10, null);
        return new TestRun(null, name, profile, NOON.plusSeconds(offsetSeconds));
    }
}
