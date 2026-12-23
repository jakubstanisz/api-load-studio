package com.jakubstanisz.loadstudio.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.jakubstanisz.loadstudio.IntegrationTest;
import com.jakubstanisz.loadstudio.RunApiClient;
import com.jakubstanisz.loadstudio.service.RunShutdownHandler;
import com.jayway.jsonpath.JsonPath;
import java.io.InputStream;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;

@IntegrationTest
class RunStreamIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private RunShutdownHandler shutdownHandler;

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
    void streamsRunAndRestoresStateAfterReconnection() throws Exception {
        String runId = api.startRun(api.createLoadTest("delayMs=10", "\"durationSeconds\": 3"));

        List<Event> firstConnection = readEvents(runId, 2);
        List<Event> secondConnection = readEvents(runId, Integer.MAX_VALUE);

        assertThat(firstConnection).extracting(Event::name).containsExactly("snapshot", "metrics");
        assertThat(secondConnection.getFirst().name()).isEqualTo("snapshot");
        assertThat(secondConnection.getLast().name()).isEqualTo("completed");

        List<Integer> sequences = new ArrayList<>(
                JsonPath.<List<Integer>>read(secondConnection.getFirst().data(), "$.samples[*].sequence"));
        assertThat(sequences).isNotEmpty();
        secondConnection.stream()
                .filter(event -> event.name().equals("metrics"))
                .map(event -> JsonPath.<Integer>read(event.data(), "$.sample.sequence"))
                .forEach(sequences::add);
        assertThat(sequences).isEqualTo(IntStream.rangeClosed(1, sequences.size()).boxed().toList());

        String completed = secondConnection.getLast().data();
        assertThat(JsonPath.<String>read(completed, "$.status")).isEqualTo("COMPLETED");
        assertThat(JsonPath.<Integer>read(completed, "$.totals.requestCount")).isPositive();
    }

    @Test
    void stopsRunAndCompletesStreamOnShutdown() throws Exception {
        String runId = api.startRun(api.createLoadTest("delayMs=10", "\"durationSeconds\": 60"));
        try (InputStream stream = connect(runId).body()) {
            shutdownHandler.stop();

            assertThat(new String(stream.readAllBytes(), StandardCharsets.UTF_8))
                    .contains("event:completed", "\"status\":\"CANCELLED\"");
        } finally {
            shutdownHandler.start();
        }
    }

    @Test
    void replaysFinishedRun() throws Exception {
        String runId = api.startRun(api.createLoadTest("delayMs=0", "\"totalRequests\": 10"));
        api.awaitFinishedRun(runId);

        List<Event> events = readEvents(runId, Integer.MAX_VALUE);

        assertThat(events).extracting(Event::name).containsExactly("snapshot", "completed");
    }

    @Test
    void reportsUnknownRunAsProblem() throws Exception {
        HttpResponse<InputStream> response = connect(UUID.randomUUID().toString());

        assertThat(response.statusCode()).isEqualTo(404);
        assertThat(response.headers().firstValue("Content-Type")).hasValue("application/problem+json");
    }

    private HttpResponse<InputStream> connect(String runId) throws Exception {
        return api.httpClient().send(
                api.request("/api/runs/" + runId + "/stream").header("Accept", "text/event-stream").build(),
                BodyHandlers.ofInputStream());
    }

    private List<Event> readEvents(String runId, int limit) throws Exception {
        List<Event> events = new ArrayList<>();
        try (InputStream body = connect(runId).body();
                Scanner scanner = new Scanner(body, StandardCharsets.UTF_8).useDelimiter("\n\n")) {
            while (events.size() < limit && scanner.hasNext()) {
                events.add(Event.parse(scanner.next()));
            }
        }
        return events;
    }

    private record Event(String name, String data) {

        static Event parse(String block) {
            return new Event(field(block, "event:"), field(block, "data:"));
        }

        private static String field(String block, String prefix) {
            return block.lines()
                    .filter(line -> line.startsWith(prefix))
                    .map(line -> line.substring(prefix.length()))
                    .findFirst()
                    .orElse("");
        }
    }
}
