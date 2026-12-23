package com.jakubstanisz.loadstudio.engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.parallel.Execution;
import org.junit.jupiter.api.parallel.ExecutionMode;

@Execution(ExecutionMode.CONCURRENT)
class LoadTestEngineTest {

    private static final Duration PATIENCE = Duration.ofSeconds(15);

    private final LoadTestEngine engine = new LoadTestEngine();
    private final RecordingListener listener = new RecordingListener();
    private final AtomicInteger receivedRequests = new AtomicInteger();
    private ExecutorService serverExecutor;
    private HttpServer server;

    @BeforeEach
    void startServer() throws IOException {
        serverExecutor = Executors.newVirtualThreadPerTaskExecutor();
        server = HttpServer.create(new InetSocketAddress("localhost", 0), 1_000);
        server.setExecutor(serverExecutor);
        server.start();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
        serverExecutor.shutdownNow();
    }

    @Test
    void sendsExactlyTheRequestedNumberOfRequests() throws InterruptedException {
        respondWith(200, 1);

        run(spec("/", 20, Duration.ofSeconds(30), 1_003L, Duration.ofSeconds(5)));

        assertThat(listener.outcome).isEqualTo(RunOutcome.COMPLETED);
        assertThat(receivedRequests).hasValue(1_003);
        assertThat(listener.totals.requestCount()).isEqualTo(1_003);
        assertThat(listener.totals.successCount()).isEqualTo(1_003);
        assertThat(listener.totals.statusCounts()).containsExactly(Map.entry("200", 1_003L));
    }

    @Test
    void emitsSamplesThatAddUpToTotals() throws InterruptedException {
        respondWith(200, 5);

        run(spec("/", 10, Duration.ofMillis(2_500), null, Duration.ofSeconds(5)));

        assertThat(listener.samples).hasSizeBetween(3, 4);
        assertThat(listener.samples).extracting(MetricsSample::sequence).startsWith(1, 2, 3);
        assertThat(listener.samples.stream().mapToLong(MetricsSample::requestCount).sum())
                .isEqualTo(listener.totals.requestCount())
                .isEqualTo(receivedRequests.get());
        assertThat(listener.totals.elapsedMs()).isBetween(2_500L, 3_500L);
        assertThat(listener.totals.p50Us()).isGreaterThanOrEqualTo(5_000);
    }

    @Test
    void sendsConfiguredMethodHeadersAndBody() throws InterruptedException {
        AtomicReference<String> received = new AtomicReference<>();
        handle(exchange -> {
            String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            received.set(String.join("|", exchange.getRequestMethod(), exchange.getRequestURI().toString(),
                    exchange.getRequestHeaders().getFirst("X-Trace"), body));
            exchange.sendResponseHeaders(201, -1);
            exchange.close();
        });
        RunSpec spec = new RunSpec(uri("/orders?dry=true"), "POST", Map.of("X-Trace", "abc"), "{\"id\":1}", 1,
                Duration.ofSeconds(10), 1L, Duration.ofSeconds(5));

        run(spec);

        assertThat(received).hasValue("POST|/orders?dry=true|abc|{\"id\":1}");
        assertThat(listener.totals.statusCounts()).containsExactly(Map.entry("201", 1L));
    }

    @Test
    void countsServerErrorsAsErrors() throws InterruptedException {
        respondWith(500, 0);

        run(spec("/", 2, Duration.ofSeconds(10), 10L, Duration.ofSeconds(5)));

        assertThat(listener.outcome).isEqualTo(RunOutcome.COMPLETED);
        assertThat(listener.totals.errorCount()).isEqualTo(10);
        assertThat(listener.totals.errorCounts()).isEmpty();
    }

    @Test
    void doesNotFollowRedirects() throws InterruptedException {
        handle(exchange -> {
            receivedRequests.incrementAndGet();
            exchange.getResponseHeaders().add("Location", "http://169.254.169.254/");
            exchange.sendResponseHeaders(302, -1);
            exchange.close();
        });

        run(spec("/", 1, Duration.ofSeconds(10), 3L, Duration.ofSeconds(5)));

        assertThat(listener.totals.statusCounts()).containsExactly(Map.entry("302", 3L));
    }

    @Test
    void backsOffWhenConnectionIsRefused() throws Exception {
        int unusedPort;
        try (ServerSocket socket = new ServerSocket(0)) {
            unusedPort = socket.getLocalPort();
        }
        RunSpec spec = new RunSpec(URI.create("http://localhost:" + unusedPort), "GET", Map.of(), null, 2,
                Duration.ofSeconds(1), null, Duration.ofSeconds(5));

        run(spec);

        assertThat(listener.outcome).isEqualTo(RunOutcome.COMPLETED);
        assertThat(listener.totals.errorCounts()).containsOnlyKeys("CONNECTION");
        assertThat(listener.totals.errorCount()).isBetween(2L, 24L);
    }

    @Test
    void timesOutWhenBodyIsNeverCompleted() throws InterruptedException {
        handle(exchange -> {
            exchange.sendResponseHeaders(200, 100);
            exchange.getResponseBody().write(1);
            exchange.getResponseBody().flush();
            pause(10_000);
        });

        run(spec("/", 1, Duration.ofSeconds(10), 2L, Duration.ofMillis(200)));

        assertThat(listener.totals.errorCounts()).containsExactly(Map.entry("TIMEOUT", 2L));
        assertThat(listener.totals.p50Us()).isGreaterThanOrEqualTo(200_000);
    }

    @Test
    void abortsRequestsThatOutliveTheDrainPeriod() throws InterruptedException {
        respondWith(200, 30_000);

        run(spec("/", 3, Duration.ofMillis(500), null, Duration.ofSeconds(20)));

        assertThat(listener.outcome).isEqualTo(RunOutcome.COMPLETED);
        assertThat(listener.totals.requestCount()).isZero();
        assertThat(listener.totals.abortedCount()).isEqualTo(3);
        assertThat(listener.totals.elapsedMs()).isBetween(5_500L, 8_000L);
    }

    @Test
    void cancelsManyBlockedUsersQuickly() throws InterruptedException {
        respondWith(200, 30_000);
        RunHandle handle = engine.start(spec("/", 500, Duration.ofSeconds(60), null, Duration.ofSeconds(30)), listener);
        while (receivedRequests.get() < 500) {
            Thread.sleep(10);
        }

        handle.cancel();

        assertThat(handle.awaitTermination(Duration.ofSeconds(2))).isTrue();
        assertThat(listener.outcome).isEqualTo(RunOutcome.CANCELLED);
        assertThat(listener.totals.abortedCount()).isEqualTo(500);
    }

    @Test
    void supportsCancellationRightAfterStart() throws InterruptedException {
        respondWith(200, 30_000);
        RunHandle handle = engine.start(spec("/", 50, Duration.ofSeconds(60), null, Duration.ofSeconds(30)), listener);

        handle.cancel();

        assertThat(handle.awaitTermination(Duration.ofSeconds(2))).isTrue();
        assertThat(listener.outcome).isEqualTo(RunOutcome.CANCELLED);
    }

    @Test
    void reportsFailureWhenRequestCannotBeBuilt() throws InterruptedException {
        RunSpec spec = new RunSpec(uri("/"), "GET", Map.of("Host", "other"), null, 1, Duration.ofSeconds(1), null,
                Duration.ofSeconds(1));

        run(spec);

        assertThat(listener.outcome).isEqualTo(RunOutcome.FAILED);
        assertThat(listener.failureReason).contains("restricted header");
    }

    private void run(RunSpec spec) throws InterruptedException {
        assertThat(engine.start(spec, listener).awaitTermination(PATIENCE)).isTrue();
    }

    private RunSpec spec(String path, int concurrency, Duration timeLimit, Long requestLimit, Duration timeout) {
        return new RunSpec(uri(path), "GET", Map.of(), null, concurrency, timeLimit, requestLimit, timeout);
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + server.getAddress().getPort() + path);
    }

    private void handle(HttpHandler handler) {
        server.createContext("/", handler);
    }

    private void respondWith(int status, long delayMs) {
        handle(exchange -> {
            receivedRequests.incrementAndGet();
            pause(delayMs);
            exchange.sendResponseHeaders(status, 2);
            exchange.getResponseBody().write("ok".getBytes(StandardCharsets.UTF_8));
            exchange.close();
        });
    }

    private static void pause(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        }
    }

    private static class RecordingListener implements RunListener {

        private final List<MetricsSample> samples = new CopyOnWriteArrayList<>();
        private volatile RunOutcome outcome;
        private volatile MetricsTotals totals;
        private volatile String failureReason;

        @Override
        public void onSample(MetricsSnapshot snapshot) {
            samples.add(snapshot.sample());
        }

        @Override
        public void onFinished(RunOutcome outcome, MetricsTotals totals, String failureReason) {
            this.totals = totals;
            this.failureReason = failureReason;
            this.outcome = outcome;
        }
    }
}
