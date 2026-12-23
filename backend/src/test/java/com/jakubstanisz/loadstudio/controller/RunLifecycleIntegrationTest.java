package com.jakubstanisz.loadstudio.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.jakubstanisz.loadstudio.IntegrationTest;
import com.jakubstanisz.loadstudio.RunApiClient;
import com.jayway.jsonpath.JsonPath;
import com.jayway.jsonpath.ReadContext;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;

@IntegrationTest
class RunLifecycleIntegrationTest {

    @LocalServerPort
    private int port;

    private RunApiClient api;

    @BeforeEach
    void openClient() {
        api = new RunApiClient(port);
    }

    @AfterEach
    void closeClient() {
        api.close();
    }

    @Test
    void completesRunAndStoresResult() throws Exception {
        String loadTestId = api.createLoadTest("delayMs=5", "\"totalRequests\": 200");

        String details = api.awaitFinishedRun(api.startRun(loadTestId));

        ReadContext json = JsonPath.parse(details);
        assertThat(json.<String>read("$.run.status")).isEqualTo("COMPLETED");
        assertThat(json.<Integer>read("$.run.totals.requestCount")).isEqualTo(200);
        assertThat(json.<Integer>read("$.run.totals.statusCounts['200']")).isEqualTo(200);
        assertThat(json.<Integer>read("$.run.totals.p50Us")).isGreaterThanOrEqualTo(5_000);
        List<Integer> sampledRequests = json.read("$.samples[*].requestCount");
        assertThat(sampledRequests.stream().mapToInt(Integer::intValue).sum()).isEqualTo(200);
        assertThat(details).contains("***").doesNotContain("top-secret");
    }

    @Test
    void cancelsActiveRunAndKeepsPartialResult() throws Exception {
        String loadTestId = api.createLoadTest("delayMs=20", "\"durationSeconds\": 60");
        String runId = api.startRun(loadTestId);
        while (api.get("/api/runs/" + runId).body().contains("\"samples\":[]")) {
            Thread.sleep(50);
        }

        assertThat(api.post("/api/load-tests/" + loadTestId + "/runs", "").statusCode()).isEqualTo(409);
        assertThat(api.post("/api/runs/" + runId + "/cancel", "").statusCode()).isEqualTo(202);

        ReadContext json = JsonPath.parse(api.awaitFinishedRun(runId));
        assertThat(json.<String>read("$.run.status")).isEqualTo("CANCELLED");
        assertThat(json.<Integer>read("$.run.totals.requestCount")).isPositive();
        assertThat(json.<Integer>read("$.run.totals.errorCount")).isZero();
        assertThat(api.post("/api/runs/" + runId + "/cancel", "").statusCode()).isEqualTo(409);
    }

    @Test
    void reportsUnknownResources() throws Exception {
        assertThat(api.post("/api/load-tests/" + UUID.randomUUID() + "/runs", "").statusCode()).isEqualTo(404);
        assertThat(api.post("/api/runs/" + UUID.randomUUID() + "/cancel", "").statusCode()).isEqualTo(404);
        assertThat(api.get("/api/runs/" + UUID.randomUUID()).statusCode()).isEqualTo(404);
    }
}
