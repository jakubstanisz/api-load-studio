package com.jakubstanisz.loadstudio;

import com.jayway.jsonpath.JsonPath;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.time.Instant;

public class RunApiClient implements AutoCloseable {

    private static final Duration PATIENCE = Duration.ofSeconds(15);

    private final HttpClient client = HttpClient.newHttpClient();
    private final String baseUrl;

    public RunApiClient(int port) {
        this.baseUrl = "http://localhost:" + port;
    }

    public String createLoadTest(String demoQuery, String limit) throws Exception {
        HttpResponse<String> response = post("/api/load-tests", """
                {
                  "name": "Demo",
                  "targetUrl": "%s/api/demo/simulate?%s",
                  "httpMethod": "GET",
                  "headers": {"Authorization": "Bearer top-secret"},
                  "concurrency": 5,
                  "requestTimeoutMs": 5000,
                  %s
                }
                """.formatted(baseUrl, demoQuery, limit));
        return JsonPath.read(response.body(), "$.id");
    }

    public String startRun(String loadTestId) throws Exception {
        return JsonPath.read(post("/api/load-tests/" + loadTestId + "/runs", "").body(), "$.id");
    }

    public String awaitFinishedRun(String runId) throws Exception {
        Instant deadline = Instant.now().plus(PATIENCE);
        while (Instant.now().isBefore(deadline)) {
            String details = get("/api/runs/" + runId).body();
            if (!"RUNNING".equals(JsonPath.read(details, "$.run.status"))) {
                return details;
            }
            Thread.sleep(50);
        }
        throw new AssertionError("Run %s did not finish in time".formatted(runId));
    }

    public HttpResponse<String> get(String path) throws IOException, InterruptedException {
        return client.send(request(path).build(), BodyHandlers.ofString());
    }

    public HttpResponse<String> post(String path, String body) throws IOException, InterruptedException {
        return client.send(request(path)
                .header("Content-Type", "application/json")
                .POST(BodyPublishers.ofString(body))
                .build(), BodyHandlers.ofString());
    }

    public HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create(baseUrl + path)).timeout(PATIENCE);
    }

    public HttpClient httpClient() {
        return client;
    }

    @Override
    public void close() {
        client.shutdownNow();
    }
}
